// 内存智能清理主应用类
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type { QApp } from '../../qapp';
import type {
  MemoryInfo,
  ProcessInfo,
  ProcessGroup,
  ButtonActionDetail
} from './types';

export class MemoryCleanerApp implements QApp {
  private ctx!: AppContext;
  private processes: ProcessInfo[] = [];
  private groupedProcesses: ProcessGroup[] = [];
  private selectedGroups: Set<string> = new Set();
  private memoryInfo: MemoryInfo | null = null;
  private refreshInterval: ReturnType<typeof setInterval> | null = null;
  private pendingKillPids: number[] | null = null;
  private pendingKillGroups: ProcessGroup[] | null = null;
  private isCollapsed: boolean = false;
  private platform: string = '';
  private buttonActionHandler: ((e: CustomEvent<ButtonActionDetail>) => void) | null = null;

  async onLoad(ctx: AppContext): Promise<void> {
    this.ctx = ctx;
    this.platform = await window.electronAPI.getPlatform();
  }

  async onShow(): Promise<void> {
    await this.renderMainUI();
    this.startAutoRefresh();
  }

  async onHide(): Promise<void> {
    this.stopAutoRefresh();
    if (this.buttonActionHandler) {
      window.removeEventListener('button-action', this.buttonActionHandler as EventListener);
      this.buttonActionHandler = null;
    }
  }

  async onUnload(): Promise<void> {
    this.stopAutoRefresh();
    this.ctx.ai.clearHistory();
    if (this.buttonActionHandler) {
      window.removeEventListener('button-action', this.buttonActionHandler as EventListener);
    }
  }

  async onReset(): Promise<void> {
    this.processes = [];
    this.groupedProcesses = [];
    this.selectedGroups.clear();
    this.pendingKillPids = null;
    this.pendingKillGroups = null;
    this.isCollapsed = false;
    this.ctx.ai.clearHistory();
    await this.onShow();
  }

  private startAutoRefresh(): void {
    this.refreshInterval = setInterval(() => this.refreshMemoryInfo(), 5000);
  }

  private stopAutoRefresh(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  private groupProcesses(processes: ProcessInfo[]): ProcessGroup[] {
    const groups = new Map<string, ProcessGroup>();

    for (const proc of processes) {
      let baseName = proc.name.replace(/\.exe$/i, '').toLowerCase();
      baseName = baseName.replace(/\s*\(\d+\s*bit\)/i, '').trim();

      if (!groups.has(baseName)) {
        groups.set(baseName, {
          name: proc.name.replace(/\.exe$/i, ''),
          baseName: baseName,
          processes: [],
          totalMemoryMB: 0,
          mainPid: null,
          icon: this.getProcessIcon(proc.name)
        });
      }

      const group = groups.get(baseName)!;
      group.processes.push(proc);
      group.totalMemoryMB += proc.memoryMB;

      const mainProc = group.processes.find(p => p.pid === group.mainPid);
      if (!group.mainPid || proc.memoryMB > (mainProc?.memoryMB || 0)) {
        group.mainPid = proc.pid;
      }
    }

    return Array.from(groups.values()).sort((a, b) => b.totalMemoryMB - a.totalMemoryMB);
  }

  private async renderMainUI(): Promise<void> {
    const container = this.ctx.container;
    container.innerHTML = '';
    container.classList.add('memory-active');

    const wrapper = document.createElement('div');
    wrapper.className = 'memory-cleaner-wrapper';
    wrapper.id = 'memory-wrapper';
    wrapper.innerHTML = `
      <div class="memory-header-compact">
        <div class="memory-stats-row">
          <div class="mem-stat-compact">
            <span class="mem-label">${t('memory_total')}</span>
            <span class="mem-value" id="mem-total">--</span>
          </div>
          <div class="mem-stat-compact">
            <span class="mem-label">${t('memory_used')}</span>
            <span class="mem-value" id="mem-used">--</span>
          </div>
          <div class="mem-stat-compact">
            <span class="mem-label">${t('memory_free')}</span>
            <span class="mem-value" id="mem-free">--</span>
          </div>
          <div class="mem-stat-compact highlight">
            <span class="mem-label">${t('memory_percent')}</span>
            <span class="mem-value" id="mem-percent">--</span>
          </div>
          <button class="mem-collapse-btn" id="btn-collapse" title="收起/展开">▼</button>
        </div>
        <div class="memory-progress-compact">
          <div class="mem-progress-fill" id="mem-progress" style="width: 0%"></div>
        </div>
      </div>
      <div class="memory-collapsible" id="memory-collapsible">
        <div class="memory-toolbar">
          <button class="mem-btn" id="btn-refresh">🔄 ${t('memory_refresh')}</button>
          <button class="mem-btn smart" id="btn-smart-analyze" title="${t('memory_smart_analyze_desc')}">🧠 ${t('memory_smart_analyze')}</button>
          <button class="mem-btn primary" id="btn-analyze" disabled>🤖 ${t('memory_ai_analyze')}</button>
          <div class="mem-search">
            <input type="text" id="process-search" placeholder="${t('memory_search_placeholder')}">
          </div>
        </div>
        <div class="process-container" id="process-container">
          <div class="process-list-header">
            <div class="proc-col proc-check"><input type="checkbox" id="select-all"></div>
            <div class="proc-col proc-name">${t('memory_process_name')}</div>
            <div class="proc-col proc-count">${t('memory_process_count')}</div>
            <div class="proc-col proc-mem">${t('memory_usage')} ▼</div>
          </div>
          <div class="process-list" id="process-list">
            <div class="process-loading"><span class="loading-spinner"></span>${t('memory_loading')}</div>
          </div>
        </div>
      </div>
    `;

    container.appendChild(wrapper);

    this.bindEvents();
    await this.refreshData();

    this.ctx.ui.message(
      `## ${t('memory_cleaner_title')}\n\n${t('memory_cleaner_intro')}`,
      false, { noActions: true }
    );
  }

  private bindEvents(): void {
    document.getElementById('btn-refresh')?.addEventListener('click', () => this.refreshData());
    document.getElementById('btn-analyze')?.addEventListener('click', () => this.aiAnalyze());
    document.getElementById('btn-smart-analyze')?.addEventListener('click', () => this.smartAnalyze());

    const selectAllEl = document.getElementById('select-all') as HTMLInputElement | null;
    selectAllEl?.addEventListener('change', () => this.selectAll(selectAllEl.checked));

    const searchEl = document.getElementById('process-search') as HTMLInputElement | null;
    searchEl?.addEventListener('input', () => this.filterProcesses(searchEl.value));

    document.getElementById('btn-collapse')?.addEventListener('click', () => this.toggleCollapse());

    this.buttonActionHandler = (e: CustomEvent<ButtonActionDetail>) => this.handleButtonAction(e.detail);
    window.addEventListener('button-action', this.buttonActionHandler as EventListener);
  }

  private toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
    const collapsible = document.getElementById('memory-collapsible');
    const btn = document.getElementById('btn-collapse');
    if (collapsible) {
      collapsible.style.display = this.isCollapsed ? 'none' : 'block';
    }
    if (btn) {
      btn.textContent = this.isCollapsed ? '▶' : '▼';
      btn.title = this.isCollapsed ? '展开进程列表' : '收起进程列表';
    }
  }

  private async handleButtonAction(detail: ButtonActionDetail): Promise<void> {
    if (!detail || !detail.value) return;

    // 取消操作保持原样
    if (detail.value === 'cancel-kill') {
      this.pendingKillPids = null;
      this.pendingKillGroups = null;
      this.ctx.ui.message(t('memory_operation_cancelled'), false, { noActions: true });
      return;
    }

    // 其他所有操作都发给AI处理，让AI有最大自由度
    const actionText = (detail as any).label || detail.value;
    const prompt = `用户点击了操作按钮: "${actionText}"

请根据用户的选择执行相应操作。你可以调用任何需要的工具来完成用户的请求。`;

    await this.runAgentLoop(prompt, this.pendingKillGroups || []);
  }

  private async executeKillAndReport(): Promise<void> {
    if (!this.pendingKillPids || this.pendingKillPids.length === 0) return;

    const pids = this.pendingKillPids;
    this.pendingKillPids = null;
    this.pendingKillGroups = null;

    let successCount = 0;
    let failCount = 0;

    for (const pid of pids) {
      try {
        const result = await window.electronAPI.killProcess(pid);
        if (result.success) {
          successCount++;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    const resultMsg = t('memory_kill_complete', { success: successCount, fail: failCount });
    this.ctx.ui.message(resultMsg, false, { noActions: true });

    this.selectedGroups.clear();
    await this.refreshData();
  }

  private async refreshData(): Promise<void> {
    await Promise.all([this.refreshMemoryInfo(), this.refreshProcesses()]);
  }

  private async refreshMemoryInfo(): Promise<void> {
    try {
      const result = await window.electronAPI.getMemoryDetails();
      if (result.success) {
        this.memoryInfo = result.memory;
        this.updateMemoryDisplay();
      }
    } catch (e) {
      console.error('Failed to get memory info:', e);
    }
  }

  private updateMemoryDisplay(): void {
    if (!this.memoryInfo) return;
    const { total, used, free, percent } = this.memoryInfo;

    const totalEl = document.getElementById('mem-total');
    const usedEl = document.getElementById('mem-used');
    const freeEl = document.getElementById('mem-free');
    const percentEl = document.getElementById('mem-percent');

    if (totalEl) totalEl.textContent = this.formatSize(total);
    if (usedEl) usedEl.textContent = this.formatSize(used);
    if (freeEl) freeEl.textContent = this.formatSize(free);
    if (percentEl) percentEl.textContent = percent + '%';

    const progressEl = document.getElementById('mem-progress');
    if (progressEl) {
      progressEl.style.width = percent + '%';
      progressEl.className = 'mem-progress-fill';
      if (percent > 90) progressEl.classList.add('critical');
      else if (percent > 70) progressEl.classList.add('warning');
    }
  }

  private async refreshProcesses(): Promise<void> {
    const listEl = document.getElementById('process-list');
    if (listEl) listEl.innerHTML = `<div class="process-loading"><span class="loading-spinner"></span>${t('memory_loading')}</div>`;

    try {
      const result = await window.electronAPI.getProcesses();
      if (result.success) {
        this.processes = result.processes;
        this.groupedProcesses = this.groupProcesses(this.processes);
        this.renderProcessList();
      } else {
        if (listEl) listEl.innerHTML = `<div class="process-error">❌ ${result.error}</div>`;
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      if (listEl) listEl.innerHTML = `<div class="process-error">❌ ${errorMessage}</div>`;
    }
  }

  private renderProcessList(filter: string = ''): void {
    const listEl = document.getElementById('process-list');
    if (!listEl) return;

    let filtered = this.groupedProcesses;
    if (filter) {
      const lowerFilter = filter.toLowerCase();
      filtered = this.groupedProcesses.filter(g =>
        g.name.toLowerCase().includes(lowerFilter) ||
        g.baseName.includes(lowerFilter)
      );
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="process-empty">${t('memory_no_processes')}</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(group => {
      const memDisplay = group.totalMemoryMB >= 1024
        ? (group.totalMemoryMB / 1024).toFixed(1) + ' GB'
        : group.totalMemoryMB.toFixed(1) + ' MB';

      const processCount = group.processes.length;
      const isSelected = this.selectedGroups.has(group.baseName);

      return `
        <div class="process-group${isSelected ? ' selected' : ''}" data-group="${group.baseName}">
          <div class="proc-col proc-check">
            <input type="checkbox" class="proc-group-checkbox" ${isSelected ? 'checked' : ''}>
          </div>
          <div class="proc-col proc-name">
            <span class="proc-icon">${group.icon}</span>
            <span class="proc-group-name">${group.name}</span>
          </div>
          <div class="proc-col proc-count">
            <span class="proc-count-badge${processCount > 1 ? ' multiple' : ''}">${processCount}</span>
          </div>
          <div class="proc-col proc-mem">${memDisplay}</div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.proc-group-checkbox').forEach(el => {
      el.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        const groupEl = target.closest('.process-group') as HTMLElement;
        const groupName = groupEl?.dataset.group;
        if (!groupName) return;

        if (target.checked) {
          this.selectedGroups.add(groupName);
        } else {
          this.selectedGroups.delete(groupName);
        }
        groupEl?.classList.toggle('selected', target.checked);
        this.updateAnalyzeButton();
      });
    });

    this.updateAnalyzeButton();
  }

  private getProcessIcon(name: string): string {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('chrome')) return '🌐';
    if (lowerName.includes('edge')) return '🌐';
    if (lowerName.includes('firefox')) return '🦊';
    if (lowerName.includes('safari')) return '🧭';
    if (lowerName.includes('code') || lowerName.includes('vscode')) return '💻';
    if (lowerName.includes('studio') || lowerName.includes('idea') || lowerName.includes('webstorm')) return '💻';
    if (lowerName.includes('spotify') || lowerName.includes('music') || lowerName.includes('itunes')) return '🎵';
    if (lowerName.includes('slack') || lowerName.includes('teams') || lowerName.includes('discord')) return '💬';
    if (lowerName.includes('wechat') || lowerName.includes('qq') || lowerName.includes('telegram')) return '💬';
    if (lowerName.includes('finder') || lowerName.includes('explorer')) return '📁';
    if (lowerName.includes('terminal') || lowerName.includes('cmd') || lowerName.includes('powershell')) return '⌨️';
    if (lowerName.includes('node')) return '🟢';
    if (lowerName.includes('python')) return '🐍';
    if (lowerName.includes('java')) return '☕';
    if (lowerName.includes('electron') || lowerName.includes('kiro')) return '🔷';
    if (lowerName.includes('system') || lowerName.includes('svchost') || lowerName.includes('csrss')) return '⚙️';
    if (lowerName.includes('antimalware') || lowerName.includes('defender')) return '🛡️';
    return '📦';
  }

  private filterProcesses(filter: string): void {
    this.renderProcessList(filter);
  }

  private selectAll(checked: boolean): void {
    this.selectedGroups.clear();
    if (checked) {
      this.groupedProcesses.forEach(g => this.selectedGroups.add(g.baseName));
    }
    const checkboxes = document.querySelectorAll('.proc-group-checkbox') as NodeListOf<HTMLInputElement>;
    checkboxes.forEach(el => el.checked = checked);
    document.querySelectorAll('.process-group').forEach(el => el.classList.toggle('selected', checked));
    this.updateAnalyzeButton();
  }

  private updateAnalyzeButton(): void {
    const btn = document.getElementById('btn-analyze') as HTMLButtonElement | null;
    if (btn) {
      btn.disabled = this.selectedGroups.size === 0;
      btn.textContent = this.selectedGroups.size > 0
        ? `🤖 ${t('memory_ai_analyze')} (${this.selectedGroups.size})`
        : `🤖 ${t('memory_ai_analyze')}`;
    }
  }

  private getSelectedProcessGroups(): ProcessGroup[] {
    return this.groupedProcesses.filter(g => this.selectedGroups.has(g.baseName));
  }

  private async aiAnalyze(): Promise<void> {
    const selectedGroups = this.getSelectedProcessGroups();
    if (selectedGroups.length === 0) return;

    const memInfo = this.memoryInfo;

    const groupsInfo = selectedGroups.map(g => {
      return `- ${g.name}: ${g.processes.length} 个进程, 共 ${g.totalMemoryMB.toFixed(1)} MB`;
    }).join('\n');

    const prompt = `你是一个智能内存优化助手。你可以使用以下工具：

## 可用工具
1. **execute_node** - 执行Node.js代码（强大功能）
===TOOL===
{"tool":"execute_node","code":"const os = require('os');\\n// 你的代码","timeout":30000}

可用模块: fs, path, os, child_process, crypto 等

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

常用命令示例：
- 获取进程详情: wmic process where "ProcessId=PID" get Name,CommandLine,WorkingSetSize
- 终止进程: taskkill /PID 进程ID /F
- 获取内存信息: wmic OS get FreePhysicalMemory,TotalVisibleMemorySize

---

用户选择了以下 ${selectedGroups.length} 个应用进行内存分析：

${groupsInfo}

当前系统内存状态：
- 总内存: ${this.formatSize(memInfo?.total || 0)}
- 已使用: ${this.formatSize(memInfo?.used || 0)} (${memInfo?.percent || 0}%)
- 可用: ${this.formatSize(memInfo?.free || 0)}

请分析这些应用：
1. 判断每个应用的用途和重要性
2. 哪些应用可以安全关闭（包括其所有子进程）
3. 哪些是系统关键应用不建议关闭

给出简洁的建议。注意：关闭应用会同时关闭其所有子进程。`;

    await this.runAgentLoop(prompt, selectedGroups);
  }

  private async smartAnalyze(): Promise<void> {
    // 获取内存占用前40的进程组
    const top40Groups = this.groupedProcesses.slice(0, 40);
    if (top40Groups.length === 0) {
      this.ctx.ui.message('暂无进程数据，请先等待进程列表加载完成。', false, { noActions: true });
      return;
    }

    // 预先设置待处理的进程组，供后续操作使用
    const allPids: number[] = [];
    for (const group of top40Groups) {
      for (const proc of group.processes) {
        allPids.push(proc.pid);
      }
    }
    this.pendingKillPids = allPids;
    this.pendingKillGroups = top40Groups;

    const memInfo = this.memoryInfo;

    const groupsInfo = top40Groups.map((g, i) => {
      return `${i + 1}. ${g.name}: ${g.processes.length} 个进程, 共 ${g.totalMemoryMB.toFixed(1)} MB`;
    }).join('\n');

    const prompt = `你是一个智能内存优化助手。你可以使用以下工具：

## 可用工具
1. **execute_node** - 执行Node.js代码（强大功能）
===TOOL===
{"tool":"execute_node","code":"const { execSync } = require('child_process');\\n// 你的代码","timeout":30000}

可用模块: fs, path, os, child_process, crypto 等

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

常用命令示例：
- 终止进程: taskkill /PID 进程ID /F
- 批量终止: taskkill /IM 进程名.exe /F

---

请直接分析以下内存占用前 ${top40Groups.length} 的应用进程，找出可以安全关闭的应用。
进程列表：
${groupsInfo}

当前系统内存状态：
- 总内存: ${this.formatSize(memInfo?.total || 0)}
- 已使用: ${this.formatSize(memInfo?.used || 0)} (${memInfo?.percent || 0}%)
- 可用: ${this.formatSize(memInfo?.free || 0)}

请分析并给出建议：
1. 哪些是系统关键进程（如 System, csrss, svchost, explorer 等）不能关闭
2. 哪些是用户正在使用的应用（如浏览器、IDE、聊天软件等）需要用户确认
3. 哪些是后台服务或不常用的应用，可以安全关闭以释放内存

请给出清晰的分类和建议，帮助用户做出选择。

分析完成后，请在回复末尾使用 ===ACTION=== 格式提供多选控件，让用户选择要关闭的进程。格式示例：
===ACTION===
{"type":"form","controls":[{"type":"checkbox","label":"选择要关闭的进程","action":"kill-selected","confirmText":"关闭选中的进程","options":[{"value":"进程名1","text":"进程名1","desc":"占用 XXX MB，可安全关闭","checked":true},{"value":"进程名2","text":"进程名2","desc":"占用 XXX MB，建议关闭"}]},{"type":"button","options":[{"value":"cancel-kill","text":"✕ 取消","style":"secondary"}]}]}`;

    // 传空数组，不显示默认控件，让AI提供具体建议
    await this.runAgentLoop(prompt, []);
  }

  private async runAgentLoop(initialPrompt: string, selectedGroups: ProcessGroup[] = []): Promise<void> {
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
    let currentPrompt = initialPrompt;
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
            console.log('[MemoryCleaner] 检测到 ===ACTION=== 标记，等待解析...');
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
        console.log('[MemoryCleaner] AI响应解析结果:', {
          hasAction: !!result.action,
          hasToolCall: !!result.toolCall,
          actionControls: result.action?.controls,
          toolCall: result.toolCall,
          message: result.message?.substring(0, 100)
        });

        // 如果AI返回了工具调用，执行工具并继续循环
        if (result.toolCall) {
          console.log('[MemoryCleaner] 执行工具调用:', result.toolCall);

          // 显示工具执行状态
          const toolHint = document.createElement('div');
          toolHint.className = 'tool-execution-hint';
          toolHint.innerHTML = `<span class="loading-spinner"></span> 正在执行: ${result.toolCall.tool}...`;
          toolHint.style.cssText = 'margin-top: 8px; color: #64748B; font-size: 12px; display: flex; align-items: center; gap: 8px;';
          wrapperDiv.appendChild(toolHint);
          this.ctx.ui.scrollToBottom();

          try {
            const toolResult = await this.ctx.tools.execute(result.toolCall);
            console.log('[MemoryCleaner] 工具执行结果:', toolResult);

            // 移除工具执行提示
            toolHint.remove();

            // 将工具结果发送给AI继续处理
            currentPrompt = `工具 ${result.toolCall.tool} 执行结果:\n${toolResult.success ? toolResult.result : toolResult.error}\n\n请根据结果继续分析并给出建议。`;
            maxToolCalls--;
            continue;
          } catch (toolError) {
            console.error('[MemoryCleaner] 工具执行失败:', toolError);
            toolHint.remove();

            // 工具执行失败，告知AI
            currentPrompt = `工具 ${result.toolCall.tool} 执行失败: ${toolError instanceof Error ? toolError.message : String(toolError)}\n\n请直接基于已有信息给出建议。`;
            maxToolCalls--;
            continue;
          }
        }

        // 没有工具调用，处理最终结果
        // 如果有选中的进程组，设置待处理数据
        if (selectedGroups.length > 0) {
          const allPids: number[] = [];
          for (const group of selectedGroups) {
            for (const proc of group.processes) {
              allPids.push(proc.pid);
            }
          }
          this.pendingKillPids = allPids;
          this.pendingKillGroups = selectedGroups;
        }

        // 渲染ACTION控件到消息中
        if (result.uiTree) {
          console.log('[MemoryCleaner] 渲染AI返回的UITree');
          this.ctx.ui.renderUITreeInMessage(messageDiv, result.uiTree);
        } else if (result.action && result.action.controls) {
          console.log('[MemoryCleaner] 渲染AI返回的控件:', result.action.controls);
          this.renderControlsInMessage(messageDiv, result.action.controls);
        } else if (selectedGroups.length > 0) {
          // 只有在有选中进程组且AI没有返回控件时，才显示默认控件
          const totalProcesses = this.pendingKillPids?.length || 0;
          const totalMemory = selectedGroups.reduce((sum, g) => sum + g.totalMemoryMB, 0);
          console.log('[MemoryCleaner] AI未返回控件，使用默认控件');
          this.renderControlsInMessage(messageDiv, [{
            type: 'button',
            label: t('memory_select_action'),
            options: [
              {
                value: 'confirm-kill',
                text: `🗑️ ${t('memory_kill_all_selected')} (${selectedGroups.length} ${t('memory_apps')}, ${totalProcesses} ${t('memory_processes')}, ${totalMemory.toFixed(0)} MB)`,
                style: 'danger'
              },
              { value: 'cancel-kill', text: `✕ ${t('cancel')}`, style: 'secondary' }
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
        contentDiv.innerHTML = `❌ ${t('memory_analyze_failed')}: ${errorMessage}`;
        console.error('[MemoryCleaner] 错误:', error);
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

            // 根据选中的进程名找到对应的进程组并设置待处理数据
            const selectedGroups = this.pendingKillGroups?.filter(g =>
              selected.some(name => g.name.toLowerCase() === name.toLowerCase() || g.baseName === name.toLowerCase())
            ) || [];

            if (selectedGroups.length > 0) {
              const pids: number[] = [];
              for (const group of selectedGroups) {
                for (const proc of group.processes) {
                  pids.push(proc.pid);
                }
              }
              this.pendingKillPids = pids;
              this.pendingKillGroups = selectedGroups;
            }

            // 触发事件，传递详细的选中信息
            window.dispatchEvent(new CustomEvent('button-action', {
              detail: {
                type: 'checkbox',
                value: control.action || 'kill-selected',
                selected: selected,
                label: `关闭选中的 ${selected.length} 个进程: ${selected.join(', ')}`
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

    if (userMessage.includes('刷新') || userMessage.toLowerCase().includes('refresh')) {
      await this.refreshData();
      this.ctx.ui.message(t('memory_refreshed'), false, { noActions: true });
      return { message: '', action: null };
    }

    const selectedInfo = this.selectedGroups.size > 0
      ? `用户当前选中了 ${this.selectedGroups.size} 个应用组`
      : '用户没有选中任何应用';

    const prompt = `用户在内存清理应用中说: "${userMessage}"

${selectedInfo}
当前内存使用: ${this.memoryInfo?.percent || 0}%
应用组数量: ${this.groupedProcesses.length}
占用最多的应用: ${this.groupedProcesses.slice(0, 5).map(g => `${g.name}(${g.totalMemoryMB.toFixed(0)}MB, ${g.processes.length}进程)`).join(', ')}

请根据用户请求给出帮助。如果用户想要关闭某个应用，请告诉他在列表中勾选该应用，然后点击"AI分析"按钮。`;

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
