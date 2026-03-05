// 磁盘清理主应用类
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type { QApp } from '../../qapp';
import type {
  DiskCleanerState,
  SelectedItem,
  BatchDeleteResult
} from './types';
import { FileTreeComponent } from './FileTreeComponent';

declare global {
  interface Window {
    app?: {
      setGenerating: (generating: boolean) => void;
      abortController?: AbortController;
    };
    uiRenderer?: {
      simpleMarkdown: (text: string) => string;
    };
    toolExecutor?: {
      pendingDeletePaths?: string[];
    };
    logger?: {
      userAction: (action: string, data?: Record<string, unknown>) => void;
    };
  }
}

export class DiskCleanerApp implements QApp {
  private ctx!: AppContext;
  private state: DiskCleanerState = 'init';
  private fileTree: FileTreeComponent | null = null;
  private selectedItems: SelectedItem[] = [];
  private isCollapsed: boolean = false;
  private minFolderSizeMB: number = 100;
  private buttonActionHandler: ((e: Event) => void) | null = null;

  async onLoad(ctx: AppContext): Promise<void> {
    this.ctx = ctx;
    const savedMinSize = this.ctx.storage.get('minFolderSizeMB');
    this.minFolderSizeMB = savedMinSize ?? this.ctx.manifest.config?.defaultMinFolderSizeMB ?? 100;
  }

  async onShow(): Promise<void> {
    this.state = 'browse';
    await this.renderMainUI();
    this.bindButtonActionEvents();
  }

  async onHide(): Promise<void> {
    this.ctx.storage.set('minFolderSizeMB', this.minFolderSizeMB);
    this.unbindButtonActionEvents();
  }

  async onUnload(): Promise<void> {
    this.ctx.ai.clearHistory();
    this.unbindButtonActionEvents();
  }

  private bindButtonActionEvents(): void {
    this.buttonActionHandler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      this.handleButtonAction(detail);
    };
    window.addEventListener('button-action', this.buttonActionHandler);
  }

  private unbindButtonActionEvents(): void {
    if (this.buttonActionHandler) {
      window.removeEventListener('button-action', this.buttonActionHandler);
      this.buttonActionHandler = null;
    }
  }

  private async handleButtonAction(detail: { type: string; value: string; label?: string }): Promise<void> {
    console.log('[DiskCleaner] handleButtonAction 收到事件:', detail);
    if (!detail || !detail.value) return;

    // 取消操作保持原样
    if (detail.value === 'cancel' || detail.value === 'cancel-delete') {
      this.ctx.tools.clearPendingDelete();
      this.ctx.ui.message(t('disk_operation_cancelled') || '操作已取消', false, { noActions: true });
      return;
    }

    // 其他所有操作都发给AI处理，让AI有最大自由度
    const actionText = detail.label || detail.value;
    const prompt = `用户点击了操作按钮: "${actionText}"

请根据用户的选择执行相应操作。你可以调用任何需要的工具来完成用户的请求。`;

    await this.runAgentLoop(prompt);
  }

  async onReset(): Promise<void> {
    this.state = 'init';
    this.selectedItems = [];
    this.ctx.ai.clearHistory();
    this.ctx.tools.clearPendingDelete();
    await this.onShow();
  }

  private async renderMainUI(): Promise<void> {
    const container = this.ctx.container;
    container.classList.add('disk-cleaner-active');

    const filterBar = document.createElement('div');
    filterBar.className = 'tree-filter-bar';
    filterBar.innerHTML = `
      <label>
        ${t('disk_filter_label')}
        <input type="number" id="min-folder-size" value="${this.minFolderSizeMB}" min="0" max="10000" style="width: 60px;">
        ${t('disk_filter_unit')}
      </label>
      <button class="filter-apply-btn" id="btn-apply-filter">${t('disk_filter_apply')}</button>
    `;

    const treeContainer = document.createElement('div');
    treeContainer.className = 'file-tree-container';
    treeContainer.id = 'disk-tree';

    const actionBar = document.createElement('div');
    actionBar.className = 'tree-action-bar';
    actionBar.innerHTML = `
      <div class="selected-info">
        <span id="selected-count">${t('disk_selected_count', { count: 0 })}</span>
        <span id="selected-size">${t('disk_selected_size', { size: '0 B' })}</span>
      </div>
      <div class="action-buttons">
        <button class="action-btn secondary" id="btn-refresh">${t('disk_btn_refresh')}</button>
        <button class="disk-collapse-btn" id="btn-collapse" title="收起/展开">▼</button>
      </div>
    `;

    // 创建磁盘查看区容器
    const diskViewContainer = document.createElement('div');
    diskViewContainer.className = 'disk-view-container';
    diskViewContainer.id = 'disk-view-container';

    // 创建可折叠内容区
    const collapsibleContent = document.createElement('div');
    collapsibleContent.className = 'disk-collapsible';
    collapsibleContent.id = 'disk-collapsible';
    collapsibleContent.appendChild(filterBar);
    collapsibleContent.appendChild(treeContainer);

    diskViewContainer.appendChild(collapsibleContent);
    diskViewContainer.appendChild(actionBar);

    container.innerHTML = '';
    container.appendChild(diskViewContainer);

    this.fileTree = new FileTreeComponent(treeContainer, this.ctx);
    this.fileTree.setMinFolderSize(this.minFolderSizeMB);
    this.fileTree.onSelectionChange = () => this.updateSelectionInfo();
    await this.fileTree.init();

    this.bindActionEvents();

    this.ctx.ui.message(
      `## ${t('disk_cleaner_title')}\n\n${t('disk_cleaner_intro')}`,
      false,
      { noActions: true }
    );
  }

  private bindActionEvents(): void {
    document.getElementById('btn-refresh')?.addEventListener('click', () => {
      this.fileTree?.init();
    });

    document.getElementById('btn-analyze')?.addEventListener('click', () => {
      this.analyzeSelected();
    });

    document.getElementById('btn-delete')?.addEventListener('click', () => {
      this.deleteSelected();
    });

    document.getElementById('btn-apply-filter')?.addEventListener('click', () => {
      const input = document.getElementById('min-folder-size') as HTMLInputElement | null;
      const minSize = parseInt(input?.value || '0') || 0;
      this.minFolderSizeMB = minSize;
      this.fileTree?.setMinFolderSize(minSize);
      this.fileTree?.init();
      this.ctx.storage.set('minFolderSizeMB', minSize);
    });

    document.getElementById('btn-collapse')?.addEventListener('click', () => this.toggleCollapse());
  }

  private toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
    const collapsible = document.getElementById('disk-collapsible');
    const btn = document.getElementById('btn-collapse');
    if (collapsible) {
      collapsible.style.display = this.isCollapsed ? 'none' : 'block';
    }
    if (btn) {
      btn.textContent = this.isCollapsed ? '▶' : '▼';
      btn.title = this.isCollapsed ? '展开文件列表' : '收起文件列表';
    }
  }

  private updateSelectionInfo(): void {
    const items = this.fileTree?.getSelectedItems() || [];
    const count = items.length;
    const totalSize = items.reduce((sum, item) => sum + item.size, 0);
    const hasTruncated = items.some(item => item.truncated);

    const countEl = document.getElementById('selected-count');
    const sizeEl = document.getElementById('selected-size');

    if (countEl) countEl.textContent = t('disk_selected_count', { count });
    if (sizeEl) {
      const sizeStr = hasTruncated ? `>${this.formatSize(totalSize)}` : this.formatSize(totalSize);
      sizeEl.textContent = t('disk_selected_size', { size: sizeStr });
      sizeEl.title = hasTruncated ? (t('disk_size_truncated') || 'Some folders have estimated sizes due to large file counts') : '';
    }

    const analyzeBtn = document.getElementById('btn-analyze') as HTMLButtonElement | null;
    const deleteBtn = document.getElementById('btn-delete') as HTMLButtonElement | null;

    if (analyzeBtn) analyzeBtn.disabled = count === 0;
    if (deleteBtn) deleteBtn.disabled = count === 0;
  }

  private async analyzeSelected(): Promise<void> {
    const items = this.fileTree?.getSelectedItems() || [];
    if (items.length === 0) return;

    this.selectedItems = items;
    this.state = 'analyzing';

    let prompt = `你是一个智能磁盘清理助手。你可以使用以下工具：

## 可用工具
1. **list_directory** - 列出目录内容
===TOOL===
{"tool":"list_directory","path":"路径"}

2. **get_folder_info** - 获取文件夹详细信息
===TOOL===
{"tool":"get_folder_info","path":"路径"}

3. **delete_path** - 删除文件或文件夹
===TOOL===
{"tool":"delete_path","paths":["路径1","路径2"]}

4. **execute_node** - 执行Node.js代码（强大功能，可执行任意系统操作）
===TOOL===
{"tool":"execute_node","code":"const fs = require('fs');\\n// 你的代码","timeout":30000}

可用模块: fs, path, os, child_process, crypto, http/https 等

5. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

---

用户选择了以下文件/文件夹进行清理分析：

`;
    items.forEach(item => {
      prompt += `- ${item.path} (${this.formatSize(item.size)})\n`;
    });
    prompt += '\n请分析这些项目，如果需要更多信息可以调用工具。最后给出清理建议，并使用 ===ACTION=== 格式提供可点击的操作选项按钮。';

    await this.runAgentLoop(prompt);
  }

  private async runAgentLoop(initialPrompt: string, maxIterations: number = 5): Promise<void> {
    let currentPrompt = initialPrompt;
    let iteration = 0;

    window.app?.setGenerating(true);

    const actionMarker = '===ACTION===';
    const toolMarker = '===TOOL===';

    while (iteration < maxIterations) {
      if (window.app?.abortController?.signal?.aborted) {
        window.app?.setGenerating(false);
        return;
      }

      iteration++;

      const messageDiv = document.createElement('div');
      messageDiv.className = 'message ai';
      const wrapperDiv = document.createElement('div');
      wrapperDiv.className = 'message-content-wrapper';
      const contentDiv = document.createElement('div');
      contentDiv.className = 'message-content';
      contentDiv.innerHTML = `<span class="typing-indicator">${t('disk_thinking')}</span>`;
      wrapperDiv.appendChild(contentDiv);
      messageDiv.appendChild(wrapperDiv);
      this.ctx.ui.chatMessages.appendChild(messageDiv);
      this.ctx.ui.scrollToBottom();

      let displayedText = '';
      let actionDetected = false;

      try {
        const signal = window.app?.abortController?.signal;
        const result = await this.ctx.ai.stream(currentPrompt, (_: string, fullText: string) => {
          const toolIndex = fullText.indexOf(toolMarker);
          const actionIndex = fullText.indexOf(actionMarker);

          let endIndex = fullText.length;
          if (toolIndex !== -1) endIndex = Math.min(endIndex, toolIndex);
          if (actionIndex !== -1) endIndex = Math.min(endIndex, actionIndex);

          let textToShow = fullText.substring(0, endIndex);

          // 移除末尾可能的不完整标记
          textToShow = textToShow.replace(/={1,3}(T(O(O(L)?)?)?|A(C(T(I(O(N)?)?)?)?)?)?={0,3}$/g, '');

          // 移除任何JSON块
          textToShow = textToShow.replace(/\{"type"[\s\S]*$/g, '');

          displayedText = textToShow.trim();
          if (displayedText) {
            contentDiv.innerHTML = window.uiRenderer?.simpleMarkdown(displayedText) || displayedText;
          } else {
            contentDiv.innerHTML = `<span class="typing-indicator">${t('disk_analyzing')}</span>`;
          }

          // 检测到 ===ACTION=== 标记时显示 loading
          if (actionIndex !== -1 && !actionDetected) {
            actionDetected = true;
            console.log('[DiskCleaner] 检测到 ===ACTION=== 标记，等待解析...');
            // 在内容后面添加 loading 提示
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

        if (!displayedText.trim()) {
          messageDiv.remove();
        }

        // 调试日志
        console.log('[DiskCleaner] AI响应解析结果:', {
          hasToolCall: !!result.toolCall,
          hasAction: !!result.action,
          actionControls: result.action?.controls,
          message: result.message?.substring(0, 100)
        });

        if (result.toolCall) {
          const toolStatusDiv = document.createElement('div');
          toolStatusDiv.className = 'tool-status';
          toolStatusDiv.innerHTML = `🔧 正在执行: ${result.toolCall.tool}...`;
          this.ctx.ui.chatMessages.appendChild(toolStatusDiv);
          this.ctx.ui.scrollToBottom();

          const toolResult = await this.ctx.tools.execute(result.toolCall);

          toolStatusDiv.innerHTML = `✅ ${result.toolCall.tool} 执行完成`;

          currentPrompt = `工具 ${result.toolCall.tool} 的执行结果:\n\n${toolResult.result}\n\n请根据这个结果给出分析和清理建议，然后使用 ===ACTION=== 格式提供操作选项按钮。`;

          continue;
        }

        // 设置待删除路径（无论使用哪种UI渲染方式）
        if (this.selectedItems.length > 0) {
          const paths = this.selectedItems.map(item => item.path);
          this.ctx.tools.setPendingDelete(paths);
          console.log('[DiskCleaner] 设置待删除路径:', paths);
        }

        // 渲染ACTION控件到消息中
        if (result.uiTree) {
          // AI 返回了 UITree 格式
          console.log('[DiskCleaner] 渲染AI返回的UITree');
          this.ctx.ui.renderUITreeInMessage(messageDiv, result.uiTree);
        } else if (result.action && result.action.controls) {
          console.log('[DiskCleaner] 渲染AI返回的控件:', result.action.controls);
          this.renderControlsInMessage(messageDiv, result.action.controls);
        } else if (this.selectedItems.length > 0) {
          // 如果AI没有返回控件，使用默认控件
          console.log('[DiskCleaner] AI未返回控件，使用默认控件');
          const totalSize = this.selectedItems.reduce((sum, item) => sum + item.size, 0);
          this.renderControlsInMessage(messageDiv, [{
            type: 'button',
            label: '请选择操作',
            options: [
              { value: 'delete_files', text: `🗑️ 确认删除 (${this.selectedItems.length} 项, ${this.formatSize(totalSize)})`, style: 'danger' },
              { value: 'cancel', text: '✕ 取消', style: 'secondary' }
            ]
          }]);
        }

        window.app?.setGenerating(false);
        return;

      } catch (error) {
        // 移除 loading 提示
        const loadingHint = wrapperDiv.querySelector('.action-loading-hint');
        if (loadingHint) loadingHint.remove();

        if (error instanceof Error && error.name === 'AbortError') {
          contentDiv.innerHTML += '<br><em style="color:#999">（已停止生成）</em>';
          window.app?.setGenerating(false);
          return;
        }
        const errorMessage = error instanceof Error ? error.message : String(error);
        contentDiv.innerHTML = `❌ 分析失败: ${errorMessage}`;
        console.error('[DiskCleaner] 错误:', error);
        window.app?.setGenerating(false);
        return;
      }
    }

    window.app?.setGenerating(false);
  }

  /**
   * 在消息中渲染控件（ACTION格式）
   */
  private renderControlsInMessage(messageDiv: HTMLElement, controls: any[]): void {
    const wrapper = messageDiv.querySelector('.message-content-wrapper');
    if (!wrapper) return;

    const controlsContainer = document.createElement('div');
    controlsContainer.className = 'message-controls-container';

    controls.forEach(control => {
      if (control.type === 'button' && control.options) {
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
            // 触发 button-action 事件，带上 label 让 AI 知道用户点击了什么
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

  private async deleteSelected(): Promise<void> {
    const items = this.fileTree?.getSelectedItems() || [];
    if (items.length === 0) return;

    const totalSize = items.reduce((sum, item) => sum + item.size, 0);
    const confirmMsg = t('disk_confirm_delete', { count: items.length, size: this.formatSize(totalSize) });
    const confirm = window.confirm(confirmMsg);

    if (!confirm) return;

    let successCount = 0;
    let failCount = 0;
    let freedSize = 0;

    for (const item of items) {
      try {
        const result = await this.ctx.fs.delete(item.path);
        if (result.success) {
          successCount++;
          freedSize += item.size;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    const failText = failCount > 0 ? t('disk_delete_failed', { count: failCount }) : '';
    const message = t('disk_delete_complete', { success: successCount, failText, size: this.formatSize(freedSize) });

    this.ctx.ui.message(message, false, { noActions: true });

    this.fileTree?.clearSelection();
    this.fileTree?.init();
    this.updateSelectionInfo();
  }

  async onUserInput(userMessage: string, _selections?: unknown): Promise<{ message: string; action: unknown | null }> {
    if (!userMessage.trim()) {
      return { message: '', action: null };
    }

    window.logger?.userAction('用户输入', { message: userMessage });

    if (userMessage.includes('取消') || userMessage.includes('cancel')) {
      window.logger?.userAction('取消操作');
      this.ctx.tools.clearPendingDelete();
      await this.onReset();
      return { message: '', action: null };
    }

    if ((userMessage.includes('确认') && userMessage.includes('删除')) ||
        userMessage.includes('立即') ||
        userMessage.includes('永久删除')) {
      window.logger?.userAction('确认删除');
      await this.handleConfirmDelete();
      return { message: '', action: null };
    }

    this.ctx.ui.message(userMessage, true);

    if (userMessage.includes('打开') && (userMessage.includes('卸载') || userMessage.includes('Installer'))) {
      await this.handleUninstallAction();
      return { message: '', action: null };
    }

    if (userMessage.includes('打开文件夹') || userMessage.includes('查看')) {
      await this.handleOpenFolderAction();
      return { message: '', action: null };
    }

    await this.runAgentLoop(userMessage);
    return { message: '', action: null };
  }

  private async handleConfirmDelete(): Promise<void> {
    this.ctx.ui.message(t('confirm'), true);

    // 获取待删除路径
    const paths = this.selectedItems.map(item => item.path);
    if (paths.length === 0) {
      this.ctx.ui.message(t('disk_no_pending'), false, { noActions: true });
      return;
    }

    // 构建提示词，让 AI 调用 delete_path 工具执行删除
    const totalSize = this.selectedItems.reduce((sum, item) => sum + item.size, 0);
    const prompt = `用户已确认删除以下文件/文件夹：

${paths.map(p => `- ${p}`).join('\n')}

总大小: ${this.formatSize(totalSize)}

请立即调用 delete_path 工具执行删除操作，然后报告删除结果。`;

    // 让 AI 执行删除
    await this.runAgentLoop(prompt);

    // 刷新文件树
    if (this.fileTree) {
      this.fileTree.clearSelection();
      this.fileTree.init();
      this.updateSelectionInfo();
    }
  }

  private async handleUninstallAction(): Promise<void> {
    const isMac = navigator.platform.toLowerCase().includes('mac');

    if (isMac) {
      await this.ctx.system.openFolder('/Applications');
      this.ctx.ui.message(t('disk_opened_apps'), false, { noActions: true });
    } else {
      const possiblePaths = [
        'C:\\Program Files (x86)\\Microsoft Visual Studio\\Installer\\vs_installer.exe',
        'C:\\Program Files\\Microsoft Visual Studio\\Installer\\vs_installer.exe'
      ];

      for (const path of possiblePaths) {
        const result = await this.ctx.system.openProgram(path);
        if (result.success) {
          this.ctx.ui.message(t('disk_opened_vs_installer'), false, { noActions: true });
          return;
        }
      }

      await this.ctx.system.openProgram('control appwiz.cpl');
      this.ctx.ui.message(t('disk_opened_control_panel'), false, { noActions: true });
    }
  }

  private async handleOpenFolderAction(): Promise<void> {
    if (this.selectedItems.length > 0) {
      const firstItem = this.selectedItems[0];
      await this.ctx.system.openFolder(firstItem.path);
      const isMac = navigator.platform.toLowerCase().includes('mac');
      const explorerName = isMac ? 'Finder' : (t('explorer') || 'Explorer');
      this.ctx.ui.message(t('disk_opened_folder', { explorer: explorerName, path: firstItem.path }), false, { noActions: true });
    }
  }

  private formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    if (bytes < 0) return '...';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
  }
}
