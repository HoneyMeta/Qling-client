// 桌面整理主应用类
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type { QApp } from '../../qapp';
import type { OrganizeOption, ButtonActionDetail } from './types';

export class DesktopOrganizerApp implements QApp {
  private ctx!: AppContext;
  private platform: string = '';
  private selectedOptions: Set<string> = new Set();
  private buttonActionHandler: ((e: CustomEvent<ButtonActionDetail>) => void) | null = null;

  private defaultOptions: OrganizeOption[] = [
    {
      id: 'by-type',
      label: '按文件类型分类',
      description: '将图片、文档、视频、音乐等文件分别归类到对应文件夹',
      checked: true
    },
    {
      id: 'by-date',
      label: '按日期整理',
      description: '将文件按创建/修改日期分类到年月文件夹',
      checked: false
    },
    {
      id: 'clean-shortcuts',
      label: '清理无效快捷方式',
      description: '删除指向不存在目标的快捷方式',
      checked: true
    },
    {
      id: 'clean-empty',
      label: '清理空文件夹',
      description: '删除桌面上的空文件夹',
      checked: false
    },
    {
      id: 'custom',
      label: '自定义整理规则',
      description: '让AI根据你的描述来整理桌面',
      checked: false
    }
  ];

  async onLoad(ctx: AppContext): Promise<void> {
    this.ctx = ctx;
    this.platform = await window.electronAPI.getPlatform();
    // 默认选中第一个和第三个选项
    this.selectedOptions.add('by-type');
    this.selectedOptions.add('clean-shortcuts');
  }

  async onShow(): Promise<void> {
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
    this.selectedOptions.clear();
    this.selectedOptions.add('by-type');
    this.selectedOptions.add('clean-shortcuts');
    this.ctx.ai.clearHistory();
    await this.onShow();
  }

  private async renderMainUI(): Promise<void> {
    const container = this.ctx.container;
    container.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'desktop-organizer-wrapper';
    wrapper.innerHTML = `
      <div class="organizer-header-compact">
        <div class="organizer-title-row">
          <span class="icon">🗂️</span>
          <h2>桌面整理助手</h2>
        </div>
        <p class="organizer-subtitle">选择整理方式，让AI帮你整理桌面文件</p>
      </div>
      <div class="organizer-collapsible">
        <div class="organizer-options">
          <h3>选择整理方式</h3>
          <div class="option-list" id="option-list"></div>
        </div>
        <div class="organizer-toolbar">
          <button class="organizer-btn" id="btn-preview">👁️ 预览</button>
          <button class="organizer-btn primary" id="btn-organize">🤖 AI整理</button>
        </div>
      </div>
    `;

    container.appendChild(wrapper);
    this.renderOptions();
    this.bindEvents();

    this.ctx.ui.message(
      `## 🗂️ 桌面整理助手\n\n请选择你想要的整理方式，然后点击"AI整理"按钮。\n\nAI会分析你的桌面文件，并给出整理建议。`,
      false, { noActions: true }
    );
  }

  private renderOptions(): void {
    const listEl = document.getElementById('option-list');
    if (!listEl) return;

    listEl.innerHTML = this.defaultOptions.map(opt => {
      const isSelected = this.selectedOptions.has(opt.id);
      return `
        <label class="option-item${isSelected ? ' selected' : ''}" data-id="${opt.id}">
          <input type="checkbox" ${isSelected ? 'checked' : ''}>
          <div class="option-content">
            <div class="option-label">${opt.label}</div>
            <div class="option-desc">${opt.description}</div>
          </div>
        </label>
      `;
    }).join('');

    // 绑定选项点击事件
    listEl.querySelectorAll('.option-item').forEach(el => {
      const checkbox = el.querySelector('input[type="checkbox"]') as HTMLInputElement;
      const optId = (el as HTMLElement).dataset.id;

      checkbox?.addEventListener('change', () => {
        if (!optId) return;
        if (checkbox.checked) {
          this.selectedOptions.add(optId);
          el.classList.add('selected');
        } else {
          this.selectedOptions.delete(optId);
          el.classList.remove('selected');
        }
        this.updateOrganizeButton();
      });
    });
  }

  private bindEvents(): void {
    document.getElementById('btn-preview')?.addEventListener('click', () => this.previewDesktop());
    document.getElementById('btn-organize')?.addEventListener('click', () => this.startOrganize());

    this.buttonActionHandler = (e: CustomEvent<ButtonActionDetail>) => this.handleButtonAction(e.detail);
    window.addEventListener('button-action', this.buttonActionHandler as EventListener);
  }

  private updateOrganizeButton(): void {
    const btn = document.getElementById('btn-organize') as HTMLButtonElement;
    if (btn) {
      btn.disabled = this.selectedOptions.size === 0;
    }
  }

  private async handleButtonAction(detail: ButtonActionDetail): Promise<void> {
    if (!detail || !detail.value) return;

    if (detail.value === 'cancel') {
      this.ctx.ui.message('操作已取消', false, { noActions: true });
      return;
    }

    if (detail.value === 'confirm-organize') {
      await this.executeOrganize();
      return;
    }

    // 其他操作发给AI处理
    const actionText = detail.label || detail.value;
    const prompt = `用户点击了操作按钮: "${actionText}"\n\n请根据用户的选择执行相应操作。`;
    await this.runAIAnalysis(prompt);
  }

  private async previewDesktop(): Promise<void> {
    this.ctx.ui.message(`<span class="loading-spinner"></span> 正在扫描桌面文件...`, false, { noActions: true });

    try {
      const desktopPath = await this.getDesktopPath();
      const prompt = `请扫描用户桌面目录并列出文件概况。

桌面路径: ${desktopPath}

## 可用工具
使用 execute_node 工具扫描桌面:
===TOOL===
{"tool":"execute_node","code":"const fs = require('fs');\\nconst path = require('path');\\nconst desktopPath = '${desktopPath.replace(/\\/g, '\\\\')}';\\ntry {\\n  const files = fs.readdirSync(desktopPath);\\n  const result = files.map(f => {\\n    const fullPath = path.join(desktopPath, f);\\n    try {\\n      const stat = fs.statSync(fullPath);\\n      return { name: f, isDir: stat.isDirectory(), size: stat.size, ext: path.extname(f) };\\n    } catch(e) { return { name: f, error: e.message }; }\\n  });\\n  console.log(JSON.stringify(result, null, 2));\\n} catch(e) { console.log('Error:', e.message); }"}

请执行扫描并汇总：
1. 文件总数和文件夹数量
2. 按类型分类的文件数量（图片、文档、视频、音乐、压缩包、快捷方式等）
3. 占用空间较大的文件`;

      await this.runAIAnalysis(prompt);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.ctx.ui.message(`❌ 扫描失败: ${errorMsg}`, false, { noActions: true });
    }
  }

  private async startOrganize(): Promise<void> {
    if (this.selectedOptions.size === 0) {
      this.ctx.ui.message('请至少选择一种整理方式', false, { noActions: true });
      return;
    }

    const selectedLabels = this.defaultOptions
      .filter(opt => this.selectedOptions.has(opt.id))
      .map(opt => opt.label);

    const hasCustom = this.selectedOptions.has('custom');

    if (hasCustom) {
      this.ctx.ui.message(
        `你选择了"自定义整理规则"，请描述你想要的整理方式：\n\n例如：\n- "把所有截图放到一个文件夹"\n- "按项目名称整理文件"\n- "把一周前的文件归档"`,
        false, { noActions: true }
      );
      return;
    }

    const desktopPath = await this.getDesktopPath();

    const prompt = `用户想要整理桌面，选择了以下整理方式：
${selectedLabels.map(l => `- ${l}`).join('\n')}

桌面路径: ${desktopPath}

## 可用工具
1. **execute_node** - 执行Node.js代码
===TOOL===
{"tool":"execute_node","code":"你的代码","timeout":30000}

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

## 任务
1. 首先扫描桌面文件，了解当前状态
2. 根据用户选择的整理方式，制定整理计划
3. 列出将要执行的操作（移动哪些文件到哪里）
4. 询问用户确认后再执行

注意：
- 不要直接执行文件移动操作，先给用户展示计划
- 整理时创建的文件夹应该在桌面上
- 保留用户的重要文件，不要删除任何文件（除非是清理无效快捷方式）

请开始分析桌面文件。`;

    await this.runAIAnalysis(prompt);
  }

  private async executeOrganize(): Promise<void> {
    this.ctx.ui.message(`<span class="loading-spinner"></span> 正在执行整理...`, false, { noActions: true });
    // AI会在之前的对话中已经知道要执行什么操作
    const prompt = `用户确认执行整理操作。请执行之前计划的文件整理操作，并报告结果。`;
    await this.runAIAnalysis(prompt);
  }

  private async getDesktopPath(): Promise<string> {
    // 使用 nodeExecute 获取桌面路径
    try {
      const code = this.platform === 'win32'
        ? `const os = require('os'); console.log(require('path').join(os.homedir(), 'Desktop'));`
        : `const os = require('os'); console.log(require('path').join(os.homedir(), 'Desktop'));`;

      const result = await window.electronAPI.nodeExecute({
        appId: 'desktop-organizer',
        appName: '桌面整理',
        code,
        timeout: 5000
      });

      if (result.success && result.logs && result.logs.length > 0) {
        return result.logs[0].trim();
      }
    } catch (e) {
      console.error('Failed to get desktop path:', e);
    }

    // 备用方案：使用默认路径
    if (this.platform === 'win32') {
      return 'C:\\Users\\Default\\Desktop';
    } else {
      return '/Users/default/Desktop';
    }
  }

  private async runAIAnalysis(prompt: string): Promise<void> {
    window.app?.setGenerating(true);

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

    let currentPrompt = prompt;
    let maxToolCalls = 8;

    try {
      const signal = window.app?.abortController?.signal;

      while (maxToolCalls > 0) {
        const result = await this.ctx.ai.stream(currentPrompt, (_: string, fullText: string) => {
          let displayText = this.cleanDisplayText(fullText);
          if (displayText) {
            contentDiv.innerHTML = window.uiRenderer?.simpleMarkdown(displayText) || displayText;
          }
          this.ctx.ui.scrollToBottom();
        }, signal);

        // 处理工具调用
        if (result.toolCall) {
          const toolHint = document.createElement('div');
          toolHint.className = 'tool-execution-hint';
          toolHint.innerHTML = `<span class="loading-spinner"></span> 正在执行: ${result.toolCall.tool}...`;
          toolHint.style.cssText = 'margin-top: 8px; color: #64748B; font-size: 12px; display: flex; align-items: center; gap: 8px;';
          wrapperDiv.appendChild(toolHint);
          this.ctx.ui.scrollToBottom();

          try {
            const toolResult = await this.ctx.tools.execute(result.toolCall);
            toolHint.remove();
            currentPrompt = `工具 ${result.toolCall.tool} 执行结果:\n${toolResult.success ? toolResult.result : toolResult.error}\n\n请继续分析并给出建议。`;
            maxToolCalls--;
            continue;
          } catch (toolError) {
            toolHint.remove();
            currentPrompt = `工具执行失败: ${toolError instanceof Error ? toolError.message : String(toolError)}\n\n请直接给出建议。`;
            maxToolCalls--;
            continue;
          }
        }

        // 渲染控件
        if (result.action && result.action.controls) {
          this.renderControlsInMessage(messageDiv, result.action.controls);
        }

        break;
      }

      window.app?.setGenerating(false);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        contentDiv.innerHTML += '<br><em style="color:#999">（已停止生成）</em>';
      } else {
        const errorMessage = error instanceof Error ? error.message : String(error);
        contentDiv.innerHTML = `❌ 分析失败: ${errorMessage}`;
      }
      window.app?.setGenerating(false);
    }
  }

  private cleanDisplayText(text: string): string {
    let displayText = text;
    const actionIndex = displayText.indexOf('===ACTION===');
    const toolIndex = displayText.indexOf('===TOOL===');

    let endIndex = displayText.length;
    if (actionIndex !== -1) endIndex = Math.min(endIndex, actionIndex);
    if (toolIndex !== -1) endIndex = Math.min(endIndex, toolIndex);

    displayText = displayText.substring(0, endIndex);
    displayText = displayText.replace(/={1,3}(A(C(T(I(O(N)?)?)?)?)?|T(O(O(L)?)?)?)?={0,3}$/g, '');
    displayText = displayText.replace(/\{"type"[\s\S]*$/g, '');
    displayText = displayText.replace(/\{"tool"[\s\S]*$/g, '');

    return displayText.trim();
  }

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
            btnGroup.querySelectorAll('button').forEach(b => {
              (b as HTMLButtonElement).disabled = true;
              b.classList.add('disabled');
            });
            controlsContainer.classList.add('ui-handled');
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

    const desktopPath = await this.getDesktopPath();
    const selectedLabels = this.defaultOptions
      .filter(opt => this.selectedOptions.has(opt.id))
      .map(opt => opt.label);

    const prompt = `用户在桌面整理应用中说: "${userMessage}"

当前选择的整理方式: ${selectedLabels.length > 0 ? selectedLabels.join(', ') : '未选择'}
桌面路径: ${desktopPath}

## 可用工具
1. **execute_node** - 执行Node.js代码
===TOOL===
{"tool":"execute_node","code":"你的代码","timeout":30000}

2. **run_command** - 执行系统命令
===TOOL===
{"tool":"run_command","command":"命令"}

请根据用户的请求进行操作。如果用户描述了自定义整理规则，请先分析桌面文件，然后制定整理计划并询问确认。`;

    await this.runAIAnalysis(prompt);
    return { message: '', action: null };
  }
}
