// 注册表分析清理主应用类 (仅 Windows)
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type { QApp } from '../../qapp';
import type {
  RegistryState,
  ScanResult,
  SelectedItem,
  ButtonActionDetail
} from './types';

export class RegistryCleanerApp implements QApp {
  private ctx!: AppContext;
  private state: RegistryState = 'init';
  private scanResults: ScanResult[] = [];
  private selectedItems: Set<string> = new Set();
  private isScanning: boolean = false;
  private pendingCleanItems: SelectedItem[] | null = null;
  private isCollapsed: boolean = false;
  private platform: string = '';
  private buttonActionHandler: ((e: CustomEvent<ButtonActionDetail>) => void) | null = null;

  async onLoad(ctx: AppContext): Promise<void> {
    this.ctx = ctx;
    this.platform = await window.electronAPI.getPlatform();
  }

  async onShow(): Promise<void> {
    if (this.platform !== 'win32') {
      this.showPlatformWarning();
      return;
    }
    this.state = 'ready';
    await this.renderMainUI();
  }

  async onHide(): Promise<void> {
    if (this.buttonActionHandler) {
      window.removeEventListener('button-action', this.buttonActionHandler as EventListener);
      this.buttonActionHandler = null;
    }
  }

  async onUnload(): Promise<void> {
    this.ctx.ai.clearHistory();
    if (this.buttonActionHandler) {
      window.removeEventListener('button-action', this.buttonActionHandler as EventListener);
    }
  }

  async onReset(): Promise<void> {
    this.state = 'init';
    this.scanResults = [];
    this.selectedItems.clear();
    this.pendingCleanItems = null;
    this.ctx.ai.clearHistory();
    await this.onShow();
  }

  private showPlatformWarning(): void {
    this.ctx.ui.message(
      `## ⚠️ ${t('registry_not_supported')}\n\n${t('registry_windows_only')}`,
      false, { noActions: true }
    );
  }

  private async renderMainUI(): Promise<void> {
    const container = this.ctx.container;
    container.innerHTML = '';
    container.classList.add('registry-active');

    const wrapper = document.createElement('div');
    wrapper.className = 'registry-cleaner-wrapper';
    wrapper.id = 'registry-wrapper';
    wrapper.innerHTML = `
      <div class="registry-header">
        <div class="registry-title">
          <span class="registry-icon">🗃️</span>
          <span>${t('registry_cleaner_title')}</span>
        </div>
        <div class="registry-actions">
          <button class="reg-btn primary" id="btn-scan">${t('registry_scan')}</button>
          <button class="reg-btn smart" id="btn-smart-analyze" title="${t('registry_smart_analyze_desc')}">🧠 ${t('registry_smart_analyze')}</button>
          <button class="reg-btn ai" id="btn-ai-analyze" disabled>🤖 ${t('registry_ai_analyze')}</button>
          <button class="reg-collapse-btn" id="btn-collapse" title="收起/展开">▼</button>
        </div>
      </div>
      <div class="registry-collapsible" id="registry-collapsible">
        <div class="registry-info">
          <p>${t('registry_intro')}</p>
        </div>
        <div class="registry-categories" id="registry-categories"></div>
        <div class="registry-results" id="registry-results">
          <div class="registry-empty">${t('registry_click_scan')}</div>
        </div>
        <div class="registry-status" id="registry-status"></div>
      </div>
    `;

    container.appendChild(wrapper);

    this.bindEvents();
    this.renderCategories();

    this.ctx.ui.message(
      `## ${t('registry_cleaner_title')}\n\n${t('registry_cleaner_intro')}`,
      false, { noActions: true }
    );
  }

  private renderCategories(): void {
    const categoriesEl = document.getElementById('registry-categories');
    if (!categoriesEl) return;

    const categories = [
      { id: 'uninstall', icon: '🗑️', name: t('registry_cat_uninstall'), desc: t('registry_cat_uninstall_desc') },
      { id: 'startup', icon: '🚀', name: t('registry_cat_startup'), desc: t('registry_cat_startup_desc') },
      { id: 'recent', icon: '📋', name: t('registry_cat_recent'), desc: t('registry_cat_recent_desc') },
      { id: 'context', icon: '📁', name: t('registry_cat_context'), desc: t('registry_cat_context_desc') }
    ];

    categoriesEl.innerHTML = categories.map(cat => `
      <div class="registry-category" data-id="${cat.id}">
        <input type="checkbox" class="reg-cat-check" id="cat-${cat.id}" checked>
        <label for="cat-${cat.id}">
          <span class="cat-icon">${cat.icon}</span>
          <span class="cat-name">${cat.name}</span>
          <span class="cat-desc">${cat.desc}</span>
        </label>
      </div>
    `).join('');
  }

  private bindEvents(): void {
    document.getElementById('btn-scan')?.addEventListener('click', () => this.startScan());
    document.getElementById('btn-ai-analyze')?.addEventListener('click', () => this.aiAnalyze());
    document.getElementById('btn-smart-analyze')?.addEventListener('click', () => this.smartAnalyze());
    document.getElementById('btn-collapse')?.addEventListener('click', () => this.toggleCollapse());

    this.buttonActionHandler = (e: CustomEvent<ButtonActionDetail>) => this.handleButtonAction(e.detail);
    window.addEventListener('button-action', this.buttonActionHandler as EventListener);
  }

  private toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
    const collapsible = document.getElementById('registry-collapsible');
    const btn = document.getElementById('btn-collapse');
    if (collapsible) {
      collapsible.style.display = this.isCollapsed ? 'none' : 'block';
    }
    if (btn) {
      btn.textContent = this.isCollapsed ? '▶' : '▼';
      btn.title = this.isCollapsed ? '展开' : '收起';
    }
  }

  private async handleButtonAction(detail: ButtonActionDetail): Promise<void> {
    if (!detail || !detail.value) return;

    // 取消操作保持原样
    if (detail.value === 'cancel-clean') {
      this.pendingCleanItems = null;
      this.ctx.ui.message(t('registry_operation_cancelled'), false, { noActions: true });
      return;
    }

    // 其他所有操作都发给AI处理，让AI有最大自由度
    const actionText = (detail as any).label || detail.value;
    const prompt = `用户点击了操作按钮: "${actionText}"

请根据用户的选择执行相应操作。你可以调用任何需要的工具来完成用户的请求。`;

    await this.runAgentLoop(prompt, this.pendingCleanItems || []);
  }

  private async executeCleanAndReport(): Promise<void> {
    if (!this.pendingCleanItems || this.pendingCleanItems.length === 0) return;

    const items = this.pendingCleanItems;
    this.pendingCleanItems = null;

    const statusEl = document.getElementById('registry-status');
    let successCount = 0;
    let failCount = 0;

    for (const item of items) {
      if (statusEl) statusEl.textContent = `${t('registry_cleaning')}: ${item.name}`;

      try {
        const result = await window.electronAPI.deleteRegistryKey(item.path);
        if (result.success) {
          successCount++;
          const itemEl = document.querySelector(`.reg-item-check[data-path="${item.path}"]`);
          itemEl?.closest('.reg-item')?.remove();
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    const message = t('registry_clean_complete', { success: successCount, fail: failCount });
    if (statusEl) statusEl.textContent = message;
    this.ctx.ui.message(message, false, { noActions: true });
    this.updateAnalyzeButton();
  }

  private async startScan(): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    this.scanResults = [];
    this.selectedItems.clear();

    const scanBtn = document.getElementById('btn-scan') as HTMLButtonElement | null;
    const analyzeBtn = document.getElementById('btn-ai-analyze') as HTMLButtonElement | null;
    const resultsEl = document.getElementById('registry-results');
    const statusEl = document.getElementById('registry-status');

    if (scanBtn) scanBtn.disabled = true;
    if (analyzeBtn) analyzeBtn.disabled = true;
    if (resultsEl) resultsEl.innerHTML = `<div class="registry-scanning"><span class="loading-spinner"></span>${t('registry_scanning')}</div>`;

    try {
      const locations = await window.electronAPI.getCleanableRegistryLocations();
      if (!locations.success) {
        throw new Error(locations.error);
      }

      let totalFound = 0;
      const selectedCats = this.getSelectedCategories();

      for (const loc of locations.locations) {
        const catId = this.getCategoryForLocation(loc.path);
        if (!selectedCats.includes(catId)) continue;

        if (statusEl) statusEl.textContent = `${t('registry_scanning')}: ${loc.name}`;

        try {
          const result = await window.electronAPI.getRegistryKeys(
            loc.path.split('\\')[0],
            loc.path.split('\\').slice(1).join('\\')
          );

          if (result.success && result.items.length > 0) {
            this.scanResults.push({
              location: loc,
              items: result.items,
              category: catId
            });
            totalFound += result.items.length;
          }
        } catch (e) {
          console.error('Scan error:', e);
        }
      }

      this.renderResults();
      if (statusEl) statusEl.textContent = t('registry_scan_complete', { count: totalFound });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (resultsEl) resultsEl.innerHTML = `<div class="registry-error">❌ ${errorMessage}</div>`;
    } finally {
      this.isScanning = false;
      if (scanBtn) scanBtn.disabled = false;
      this.updateAnalyzeButton();
    }
  }

  private getSelectedCategories(): string[] {
    const cats: string[] = [];
    document.querySelectorAll('.reg-cat-check:checked').forEach(el => {
      cats.push(el.id.replace('cat-', ''));
    });
    return cats.length > 0 ? cats : ['uninstall', 'startup', 'recent', 'context'];
  }

  private getCategoryForLocation(path: string): string {
    if (path.includes('Uninstall')) return 'uninstall';
    if (path.includes('Run')) return 'startup';
    if (path.includes('Recent') || path.includes('MRU') || path.includes('TypedPaths')) return 'recent';
    if (path.includes('ContextMenu') || path.includes('shellex')) return 'context';
    return 'other';
  }

  private renderResults(): void {
    const resultsEl = document.getElementById('registry-results');
    if (!resultsEl) return;

    if (this.scanResults.length === 0) {
      resultsEl.innerHTML = `<div class="registry-empty">${t('registry_no_issues')}</div>`;
      return;
    }

    let html = '';
    for (const result of this.scanResults) {
      const keyItems = result.items.filter(i => i.type === 'key');
      html += `
        <div class="registry-group">
          <div class="reg-group-header">
            <input type="checkbox" class="reg-group-check" data-location="${result.location.path}" checked>
            <span class="reg-group-icon">${this.getCategoryIcon(result.category)}</span>
            <span class="reg-group-name">${result.location.name}</span>
            <span class="reg-group-count">${keyItems.length} ${t('registry_items')}</span>
          </div>
          <div class="reg-group-items">
            ${keyItems.slice(0, 20).map(item => `
              <div class="reg-item">
                <input type="checkbox" class="reg-item-check" data-path="${item.path}" data-name="${item.name}" checked>
                <span class="reg-item-name" title="${item.path}">${item.name}</span>
              </div>
            `).join('')}
            ${keyItems.length > 20 ? `<div class="reg-item-more">... ${t('registry_and_more', { count: keyItems.length - 20 })}</div>` : ''}
          </div>
        </div>
      `;
    }

    resultsEl.innerHTML = html;

    resultsEl.querySelectorAll('.reg-group-check').forEach(el => {
      el.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        const group = target.closest('.registry-group');
        const checkboxes = group?.querySelectorAll('.reg-item-check') as NodeListOf<HTMLInputElement>;
        checkboxes?.forEach(cb => cb.checked = target.checked);
        this.updateAnalyzeButton();
      });
    });

    resultsEl.querySelectorAll('.reg-item-check').forEach(el => {
      el.addEventListener('change', () => this.updateAnalyzeButton());
    });

    this.updateAnalyzeButton();
  }

  private getCategoryIcon(cat: string): string {
    const icons: Record<string, string> = { uninstall: '🗑️', startup: '🚀', recent: '📋', context: '📁', other: '📦' };
    return icons[cat] || '📦';
  }

  private updateAnalyzeButton(): void {
    const analyzeBtn = document.getElementById('btn-ai-analyze') as HTMLButtonElement | null;
    const checkedCount = document.querySelectorAll('.reg-item-check:checked').length;
    if (analyzeBtn) {
      analyzeBtn.disabled = checkedCount === 0;
      analyzeBtn.textContent = checkedCount > 0
        ? `🤖 ${t('registry_ai_analyze')} (${checkedCount})`
        : `🤖 ${t('registry_ai_analyze')}`;
    }
  }

  private getSelectedItems(): SelectedItem[] {
    const items: SelectedItem[] = [];
    document.querySelectorAll('.reg-item-check:checked').forEach(el => {
      const element = el as HTMLInputElement;
      items.push({
        path: element.dataset.path || '',
        name: element.dataset.name || ''
      });
    });
    return items;
  }

  private async aiAnalyze(): Promise<void> {
    const selectedItems = this.getSelectedItems();
    if (selectedItems.length === 0) return;

    const byCategory: Record<string, typeof selectedItems> = {};
    for (const result of this.scanResults) {
      const catName = this.getCategoryName(result.category);
      if (!byCategory[catName]) byCategory[catName] = [];
      const selectedInCat = result.items.filter(i =>
        selectedItems.some(s => s.path === i.path)
      );
      byCategory[catName].push(...selectedInCat.map(i => ({ path: i.path, name: i.name })));
    }

    let itemsSummary = '';
    for (const [cat, items] of Object.entries(byCategory)) {
      if (items.length > 0) {
        itemsSummary += `\n${cat} (${items.length}项):\n`;
        itemsSummary += items.slice(0, 5).map(i => `- ${i.name}`).join('\n');
        if (items.length > 5) {
          itemsSummary += `\n... 还有 ${items.length - 5} 项`;
        }
      }
    }

    const prompt = `你是一个智能注册表清理助手。你可以使用以下工具：

## 可用工具
1. **execute_node** - 执行Node.js代码（强大功能）
===TOOL===
{"tool":"execute_node","code":"const { execSync } = require('child_process');\\n// 你的代码","timeout":30000}

可用模块: fs, path, os, child_process, crypto 等

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

常用注册表命令：
- 查询注册表: reg query "HKEY_LOCAL_MACHINE\\SOFTWARE\\..." /s
- 删除注册表键: reg delete "HKEY_LOCAL_MACHINE\\SOFTWARE\\..." /f
- 导出注册表: reg export "HKEY_LOCAL_MACHINE\\SOFTWARE\\..." backup.reg

---

用户选择了 ${selectedItems.length} 个注册表项进行清理分析：
${itemsSummary}

请分析这些注册表项：
1. 判断每个类别的项目是否可以安全清理
2. 哪些可能是重要的系统配置不建议删除
3. 清理这些项目的风险和好处
4. 给出简洁的建议

⚠️ 注意：修改注册表有风险，请谨慎建议。`;

    await this.runAgentLoop(prompt, selectedItems);
  }

  private async smartAnalyze(): Promise<void> {
    // 如果还没有扫描结果，先执行扫描
    if (this.scanResults.length === 0) {
      this.ctx.ui.message('正在扫描注册表，请稍候...', false, { noActions: true });
      await this.startScan();
    }

    // 获取所有扫描到的项目
    const allItems: SelectedItem[] = [];
    for (const result of this.scanResults) {
      const keyItems = result.items.filter(i => i.type === 'key');
      allItems.push(...keyItems.map(i => ({ path: i.path, name: i.name })));
    }

    if (allItems.length === 0) {
      this.ctx.ui.message('未发现需要清理的注册表项。', false, { noActions: true });
      return;
    }

    // 预先设置待处理的项目，供后续操作使用
    this.pendingCleanItems = allItems;

    // 按类别整理信息
    const byCategory: Record<string, SelectedItem[]> = {};
    for (const result of this.scanResults) {
      const catName = this.getCategoryName(result.category);
      if (!byCategory[catName]) byCategory[catName] = [];
      const keyItems = result.items.filter(i => i.type === 'key');
      byCategory[catName].push(...keyItems.map(i => ({ path: i.path, name: i.name })));
    }

    let itemsSummary = '';
    for (const [cat, items] of Object.entries(byCategory)) {
      if (items.length > 0) {
        itemsSummary += `\n${cat} (${items.length}项):\n`;
        itemsSummary += items.slice(0, 10).map(i => `- ${i.name}`).join('\n');
        if (items.length > 10) {
          itemsSummary += `\n... 还有 ${items.length - 10} 项`;
        }
      }
    }

    const prompt = `你是一个智能注册表清理助手。你可以使用以下工具：

## 可用工具
1. **execute_node** - 执行Node.js代码（强大功能）
===TOOL===
{"tool":"execute_node","code":"const { execSync } = require('child_process');\\n// 你的代码","timeout":30000}

可用模块: fs, path, os, child_process, crypto 等

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

常用注册表命令：
- 查询注册表: reg query "HKEY_LOCAL_MACHINE\\SOFTWARE\\..." /s
- 删除注册表键: reg delete "HKEY_LOCAL_MACHINE\\SOFTWARE\\..." /f

---

请直接分析以下扫描到的 ${allItems.length} 个注册表项，找出可以安全清理的项目。
注册表项列表：
${itemsSummary}

请分析并给出建议：
1. 哪些是可以安全清理的残留项（如已卸载软件的注册表残留）
2. 哪些是需要谨慎处理的项目（如启动项、右键菜单等）
3. 哪些是不建议清理的重要配置

请给出清晰的分类和建议，帮助用户做出选择。

⚠️ 注意：修改注册表有风险，请谨慎建议。

分析完成后，请在回复末尾使用 ===ACTION=== 格式提供多选控件，让用户选择要清理的项目。格式示例：
===ACTION===
{"type":"form","controls":[{"type":"checkbox","label":"选择要清理的注册表项","action":"clean-selected","confirmText":"清理选中的项目","options":[{"value":"项目名1","text":"项目名1","desc":"卸载残留，可安全清理","checked":true},{"value":"项目名2","text":"项目名2","desc":"启动项，建议保留"}]},{"type":"button","options":[{"value":"cancel-clean","text":"✕ 取消","style":"secondary"}]}]}`;

    // 传空数组，不显示默认控件，让AI提供具体建议
    await this.runAgentLoop(prompt, []);
  }

  private getCategoryName(cat: string): string {
    const names: Record<string, string> = {
      uninstall: t('registry_cat_uninstall'),
      startup: t('registry_cat_startup'),
      recent: t('registry_cat_recent'),
      context: t('registry_cat_context'),
      other: '其他'
    };
    return names[cat] || '其他';
  }

  private async runAgentLoop(prompt: string, selectedItems: SelectedItem[]): Promise<void> {
    window.app?.setGenerating(true);

    const actionMarker = '===ACTION===';
    const toolMarker = '===TOOL===';

    const messageDiv = document.createElement('div');
    messageDiv.className = 'message ai';
    const wrapperDiv = document.createElement('div');
    wrapperDiv.className = 'message-content-wrapper';
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = `<span class="typing-indicator">${t('thinking')}</span>`;
    wrapperDiv.appendChild(contentDiv);
    messageDiv.appendChild(wrapperDiv);
    this.ctx.ui.chatMessages.appendChild(messageDiv);
    this.ctx.ui.scrollToBottom();

    let displayedText = '';
    let actionDetected = false;
    let currentPrompt = prompt;
    let maxToolCalls = 5; // 防止无限循环

    try {
      const signal = window.app?.abortController?.signal;

      // 工具调用循环
      while (maxToolCalls > 0) {
        const result = await this.ctx.ai.stream(currentPrompt, (_: string, fullText: string) => {
          const actionIndex = fullText.indexOf(actionMarker);
          const toolIndex = fullText.indexOf(toolMarker);

          let endIndex = fullText.length;
          if (actionIndex !== -1) endIndex = Math.min(endIndex, actionIndex);
          if (toolIndex !== -1) endIndex = Math.min(endIndex, toolIndex);

          let textToShow = fullText.substring(0, endIndex);

          // 移除末尾可能的不完整标记
          textToShow = textToShow.replace(/={1,3}(A(C(T(I(O(N)?)?)?)?)?|T(O(O(L)?)?)?)?={0,3}$/g, '');

          // 移除任何JSON块
          textToShow = textToShow.replace(/\{"type"[\s\S]*$/g, '');

          displayedText = textToShow.trim();
          if (displayedText) {
            contentDiv.innerHTML = window.uiRenderer?.simpleMarkdown(displayedText) || displayedText;
          }

          // 检测到 ===ACTION=== 标记时显示 loading
          if (actionIndex !== -1 && !actionDetected) {
            actionDetected = true;
            console.log('[RegistryCleaner] 检测到 ===ACTION=== 标记，等待解析...');
            const loadingHint = document.createElement('div');
            loadingHint.className = 'action-loading-hint';
            loadingHint.innerHTML = '<span class="loading-spinner"></span> 正在加载操作选项...';
            loadingHint.style.cssText = 'margin-top: 12px; color: #64748B; font-size: 13px; display: flex; align-items: center; gap: 8px;';
            wrapperDiv.appendChild(loadingHint);
          }

          this.ctx.ui.scrollToBottom();
        }, signal);

        // 移除 loading 提示
        const loadingHint = wrapperDiv.querySelector('.action-loading-hint');
        if (loadingHint) loadingHint.remove();

        // 调试日志
        console.log('[RegistryCleaner] AI响应解析结果:', {
          hasAction: !!result.action,
          hasToolCall: !!result.toolCall,
          actionControls: result.action?.controls,
          toolCall: result.toolCall,
          message: result.message?.substring(0, 100)
        });

        // 如果AI返回了工具调用，执行工具并继续循环
        if (result.toolCall) {
          console.log('[RegistryCleaner] 执行工具调用:', result.toolCall);

          // 显示工具执行状态
          const toolHint = document.createElement('div');
          toolHint.className = 'tool-execution-hint';
          toolHint.innerHTML = `<span class="loading-spinner"></span> 正在执行: ${result.toolCall.tool}...`;
          toolHint.style.cssText = 'margin-top: 8px; color: #64748B; font-size: 12px; display: flex; align-items: center; gap: 8px;';
          wrapperDiv.appendChild(toolHint);
          this.ctx.ui.scrollToBottom();

          try {
            const toolResult = await this.ctx.tools.execute(result.toolCall);
            console.log('[RegistryCleaner] 工具执行结果:', toolResult);

            // 移除工具执行提示
            toolHint.remove();

            // 将工具结果发送给AI继续处理
            currentPrompt = `工具 ${result.toolCall.tool} 执行结果:\n${toolResult.success ? toolResult.result : toolResult.error}\n\n请根据结果继续分析并给出建议。`;
            maxToolCalls--;
            continue;
          } catch (toolError) {
            console.error('[RegistryCleaner] 工具执行失败:', toolError);
            toolHint.remove();

            // 工具执行失败，告知AI
            currentPrompt = `工具 ${result.toolCall.tool} 执行失败: ${toolError instanceof Error ? toolError.message : String(toolError)}\n\n请直接基于已有信息给出建议。`;
            maxToolCalls--;
            continue;
          }
        }

        // 没有工具调用，处理最终结果
        // 如果有选中的项目，设置待处理数据
        if (selectedItems.length > 0) {
          this.pendingCleanItems = selectedItems;
        }

        // 渲染ACTION控件到消息中
        if (result.uiTree) {
          console.log('[RegistryCleaner] 渲染AI返回的UITree');
          this.ctx.ui.renderUITreeInMessage(messageDiv, result.uiTree);
        } else if (result.action && result.action.controls) {
          console.log('[RegistryCleaner] 渲染AI返回的控件:', result.action.controls);
          this.renderControlsInMessage(messageDiv, result.action.controls);
        } else if (selectedItems.length > 0) {
          // 只有在有选中项目且AI没有返回控件时，才显示默认控件
          console.log('[RegistryCleaner] AI未返回控件，使用默认控件');
          this.renderControlsInMessage(messageDiv, [{
            type: 'button',
            label: t('registry_select_action'),
            options: [
              { value: 'confirm-clean', text: `🗑️ ${t('registry_confirm_clean_btn')} (${selectedItems.length})`, style: 'danger' },
              { value: 'cancel-clean', text: `✕ ${t('cancel')}`, style: 'secondary' }
            ]
          }]);
        }

        // 正常结束循环
        break;
      }

      window.app?.setGenerating(false);
    } catch (error) {
      // 移除 loading 提示
      const loadingHint = wrapperDiv.querySelector('.action-loading-hint');
      if (loadingHint) loadingHint.remove();

      if (error instanceof Error && error.name === 'AbortError') {
        contentDiv.innerHTML += '<br><em style="color:#999">（已停止生成）</em>';
      } else {
        const errorMessage = error instanceof Error ? error.message : String(error);
        contentDiv.innerHTML = `❌ ${errorMessage}`;
        console.error('[RegistryCleaner] 错误:', error);
      }
      window.app?.setGenerating(false);
    }
  }

  /**
   * 在消息中渲染控件（ACTION格式）
   * 支持 button 和 checkbox 类型
   */
  private renderControlsInMessage(messageDiv: HTMLElement, controls: any[]): void {
    const wrapper = messageDiv.querySelector('.message-content-wrapper');
    if (!wrapper) return;

    const controlsContainer = document.createElement('div');
    controlsContainer.className = 'message-controls-container';

    // 存储 checkbox 选中状态
    const checkboxSelections: Map<string, Set<string>> = new Map();

    controls.forEach(control => {
      if (control.type === 'checkbox' && control.options) {
        // 多选 checkbox 控件
        const checkboxGroup = document.createElement('div');
        checkboxGroup.className = 'control-checkbox-group';

        if (control.label) {
          const labelEl = document.createElement('div');
          labelEl.className = 'control-checkbox-label';
          labelEl.textContent = control.label;
          checkboxGroup.appendChild(labelEl);
        }

        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'control-checkbox-options';

        const groupId = control.id || `checkbox-${Date.now()}`;
        checkboxSelections.set(groupId, new Set());

        control.options.forEach((opt: any) => {
          const optionEl = document.createElement('label');
          optionEl.className = 'control-checkbox-option';

          const checkbox = document.createElement('input');
          checkbox.type = 'checkbox';
          checkbox.value = opt.value;
          checkbox.checked = opt.checked || false;
          if (checkbox.checked) {
            checkboxSelections.get(groupId)?.add(opt.value);
            optionEl.classList.add('checked');
          }

          checkbox.onchange = () => {
            if (checkbox.checked) {
              checkboxSelections.get(groupId)?.add(opt.value);
              optionEl.classList.add('checked');
            } else {
              checkboxSelections.get(groupId)?.delete(opt.value);
              optionEl.classList.remove('checked');
            }
          };

          const textSpan = document.createElement('span');
          textSpan.className = 'checkbox-text';
          textSpan.textContent = opt.text || opt.label;

          if (opt.desc) {
            const descSpan = document.createElement('span');
            descSpan.className = 'checkbox-desc';
            descSpan.textContent = opt.desc;
            textSpan.appendChild(descSpan);
          }

          optionEl.appendChild(checkbox);
          optionEl.appendChild(textSpan);
          optionsContainer.appendChild(optionEl);
        });

        checkboxGroup.appendChild(optionsContainer);

        // 添加确认按钮
        if (control.confirmButton !== false) {
          const confirmBtn = document.createElement('button');
          confirmBtn.className = 'control-btn primary';
          confirmBtn.textContent = control.confirmText || '确认选择';
          confirmBtn.onclick = () => {
            const selected = Array.from(checkboxSelections.get(groupId) || []);
            // 禁用所有控件
            checkboxGroup.querySelectorAll('input').forEach(inp => {
              (inp as HTMLInputElement).disabled = true;
            });
            confirmBtn.disabled = true;
            confirmBtn.classList.add('disabled');
            controlsContainer.classList.add('ui-handled');

            // 根据选中的项目名找到对应的注册表项并设置待处理数据
            const selectedItems = this.pendingCleanItems?.filter(item =>
              selected.some(name => item.name.toLowerCase() === name.toLowerCase() || item.name.includes(name))
            ) || [];

            if (selectedItems.length > 0) {
              this.pendingCleanItems = selectedItems;
            }

            // 触发事件，传递详细的选中信息
            window.dispatchEvent(new CustomEvent('button-action', {
              detail: {
                type: 'checkbox',
                value: control.action || 'clean-selected',
                selected: selected,
                label: `清理选中的 ${selected.length} 个注册表项: ${selected.join(', ')}`
              }
            }));
          };
          checkboxGroup.appendChild(confirmBtn);
        }

        controlsContainer.appendChild(checkboxGroup);

      } else if (control.type === 'button' && control.options) {
        // 按钮控件
        const btnGroup = document.createElement('div');
        btnGroup.className = 'control-buttons';

        control.options.forEach((opt: any) => {
          const btn = document.createElement('button');
          btn.className = `control-btn ${opt.style || ''}`;
          btn.textContent = opt.text || opt.label;
          btn.dataset.value = opt.value;
          btn.onclick = () => {
            // 禁用所有按钮
            btnGroup.querySelectorAll('button').forEach(b => {
              (b as HTMLButtonElement).disabled = true;
              b.classList.add('disabled');
            });
            controlsContainer.classList.add('ui-handled');
            // 触发事件，带上 label 让 AI 知道用户点击了什么
            window.dispatchEvent(new CustomEvent('button-action', {
              detail: { type: 'button', value: opt.value, label: opt.text || opt.label }
            }));
          };
          btnGroup.appendChild(btn);
        });

        controlsContainer.appendChild(btnGroup);
      }
    });

    wrapper.appendChild(controlsContainer);
    this.ctx.ui.scrollToBottom();
  }

  async onUserInput(userMessage: string): Promise<{ message: string; action: unknown | null }> {
    if (!userMessage.trim()) return { message: '', action: null };

    this.ctx.ui.message(userMessage, true);

    const selectedCount = document.querySelectorAll('.reg-item-check:checked').length;
    const prompt = `用户在注册表清理应用中说: "${userMessage}"

当前扫描结果: ${this.scanResults.length} 个位置
已选中: ${selectedCount} 个项目

请根据用户的请求给出建议。如果用户想要清理，请告诉他先扫描，然后选中要清理的项目，点击"AI分析"按钮。`;

    const msgDiv = this.ctx.ui.message(`<span class="typing-indicator">${t('thinking')}</span>`, false);

    try {
      await this.ctx.ai.stream(prompt, (_: string, fullText: string) => {
        let displayText = fullText;
        const actionIndex = displayText.indexOf('===ACTION===');
        if (actionIndex !== -1) displayText = displayText.substring(0, actionIndex);
        displayText = displayText.replace(/={1,3}(A(C(T(I(O(N)?)?)?)?)?)?={0,3}$/g, '').trim();
        displayText = displayText.replace(/\{"type"[\s\S]*$/g, '').trim();

        const content = msgDiv.querySelector('.message-content');
        if (content && displayText) content.innerHTML = window.uiRenderer?.simpleMarkdown(displayText) || displayText;
        this.ctx.ui.scrollToBottom();
      });
    } catch (error) {
      const content = msgDiv.querySelector('.message-content');
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (content) content.innerHTML = `❌ ${errorMessage}`;
    }

    return { message: '', action: null };
  }
}
