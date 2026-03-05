// UI控件渲染器
// 迁移自: ai-desktop-assistant/src/scripts/ui-renderer.js

import { markdownRenderer } from './MarkdownRenderer';

/**
 * 控件选项
 */
export interface ControlOption {
  value: string;
  text: string;
  style?: 'primary' | 'secondary' | 'danger';
}

/**
 * 控件定义
 */
export interface Control {
  type: 'checkbox' | 'radio' | 'button';
  label: string;
  options: ControlOption[];
}

/**
 * 选择值
 */
export interface SelectionValue {
  value: string;
  text: string;
}

/**
 * 选择状态
 */
export interface Selection {
  label: string;
  type: 'checkbox' | 'radio' | 'button';
  values: SelectionValue[];
}

/**
 * 消息选项
 */
export interface MessageOptions {
  messageId?: string;
  noActions?: boolean;
}

/**
 * UI控件渲染器
 */
export class UIRenderer {
  public currentSelections: Record<number, Selection> = {};

  constructor() {
    this.currentSelections = {};
  }

  /**
   * 渲染AI返回的控件
   */
  renderControls(controls: Control[], container: HTMLElement): void {
    container.innerHTML = '';
    this.currentSelections = {};

    if (!controls || controls.length === 0) {
      return;
    }

    controls.forEach((control, index) => {
      const group = document.createElement('div');
      group.className = 'control-group';

      // 标签
      const label = document.createElement('label');
      label.className = 'control-label';
      label.textContent = control.label;
      group.appendChild(label);

      // 根据类型渲染不同控件
      switch (control.type) {
        case 'checkbox':
          group.appendChild(this.renderCheckbox(control, index));
          break;
        case 'radio':
          group.appendChild(this.renderRadio(control, index));
          break;
        case 'button':
          group.appendChild(this.renderButtons(control, index));
          break;
      }

      container.appendChild(group);
    });
  }

  /**
   * 渲染复选框
   */
  renderCheckbox(control: Control, groupIndex: number): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'control-options';

    this.currentSelections[groupIndex] = {
      label: control.label,
      type: 'checkbox',
      values: []
    };

    control.options.forEach(option => {
      const optionEl = document.createElement('label');
      optionEl.className = 'control-option';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = option.value;
      checkbox.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        if (target.checked) {
          this.currentSelections[groupIndex].values.push({
            value: option.value,
            text: option.text
          });
          optionEl.classList.add('selected');
        } else {
          this.currentSelections[groupIndex].values =
            this.currentSelections[groupIndex].values.filter(v => v.value !== option.value);
          optionEl.classList.remove('selected');
        }
      });

      const text = document.createElement('span');
      text.textContent = option.text;

      optionEl.appendChild(checkbox);
      optionEl.appendChild(text);
      wrapper.appendChild(optionEl);
    });

    return wrapper;
  }

  /**
   * 渲染单选框
   */
  renderRadio(control: Control, groupIndex: number): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'control-options';
    const radioName = `radio_${groupIndex}`;

    this.currentSelections[groupIndex] = {
      label: control.label,
      type: 'radio',
      values: []
    };

    control.options.forEach(option => {
      const optionEl = document.createElement('label');
      optionEl.className = 'control-option';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = radioName;
      radio.value = option.value;
      radio.addEventListener('change', () => {
        // 清除其他选中状态
        wrapper.querySelectorAll('.control-option').forEach(el => el.classList.remove('selected'));
        optionEl.classList.add('selected');
        this.currentSelections[groupIndex].values = [{
          value: option.value,
          text: option.text
        }];
      });

      const text = document.createElement('span');
      text.textContent = option.text;

      optionEl.appendChild(radio);
      optionEl.appendChild(text);
      wrapper.appendChild(optionEl);
    });

    return wrapper;
  }

  /**
   * 渲染按钮组
   */
  renderButtons(control: Control, groupIndex: number): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.className = 'button-group';

    control.options.forEach(option => {
      const btn = document.createElement('button');
      btn.className = `action-btn ${option.style || 'secondary'}`;
      btn.textContent = option.text;
      btn.dataset.value = option.value;
      btn.addEventListener('click', () => {
        // 按钮点击直接触发发送
        this.currentSelections[groupIndex] = {
          label: control.label,
          type: 'button',
          values: [{ value: option.value, text: option.text }]
        };
        // 触发自定义事件
        document.dispatchEvent(new CustomEvent('button-action', {
          detail: { value: option.value, text: option.text }
        }));
      });
      wrapper.appendChild(btn);
    });

    return wrapper;
  }

  /**
   * 获取用户选择，组装成自然语言
   */
  getSelectionsAsText(): string {
    const parts: string[] = [];

    Object.values(this.currentSelections).forEach(selection => {
      if (selection.values.length > 0) {
        const texts = selection.values.map(v => v.text).join('、');
        parts.push(`${selection.label}: ${texts}`);
      }
    });

    return parts.join('; ');
  }

  /**
   * 清空控件
   */
  clear(container: HTMLElement): void {
    container.innerHTML = '';
    this.currentSelections = {};
  }

  /**
   * 添加消息到聊天区域
   */
  addMessage(container: HTMLElement, content: string, isUser: boolean = false, options: MessageOptions = {}): HTMLElement {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'ai'}`;
    if (options.messageId) {
      messageDiv.dataset.messageId = options.messageId;
    }

    // 创建内容包装器（用于滚动）
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'message-content-wrapper';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content markdown';

    if (isUser) {
      contentDiv.textContent = content;
      contentDiv.classList.remove('markdown');
    } else {
      // AI消息支持markdown
      contentDiv.innerHTML = this.renderMarkdown(content);
    }

    contentWrapper.appendChild(contentDiv);
    messageDiv.appendChild(contentWrapper);

    // 添加展开/收起按钮（仅AI消息）
    if (!isUser) {
      const expandBtn = document.createElement('button');
      expandBtn.className = 'message-expand-btn';
      expandBtn.textContent = '展开全部';
      expandBtn.addEventListener('click', () => {
        const isCollapsed = contentWrapper.classList.contains('collapsed');
        if (isCollapsed) {
          contentWrapper.classList.remove('collapsed');
          expandBtn.textContent = '收起';
        } else {
          contentWrapper.classList.add('collapsed');
          expandBtn.textContent = '展开全部';
        }
      });
      messageDiv.appendChild(expandBtn);

      // 检查内容高度，决定是否显示展开按钮
      requestAnimationFrame(() => {
        if (contentDiv.scrollHeight > 350) {
          contentWrapper.classList.add('collapsed');
        }
      });
    }

    // 添加消息操作按钮
    if (!options.noActions) {
      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'message-actions';

      if (isUser) {
        // 用户消息：编辑并重发
        actionsDiv.innerHTML = `
          <button class="msg-action-btn edit-btn" title="编辑并重发">✏️</button>
        `;
      } else {
        // AI消息：重新生成
        actionsDiv.innerHTML = `
          <button class="msg-action-btn regenerate-btn" title="重新生成">🔄</button>
        `;
      }

      messageDiv.appendChild(actionsDiv);
    }

    container.appendChild(messageDiv);

    // 滚动到底部
    container.scrollTop = container.scrollHeight;

    return messageDiv;
  }

  /**
   * 渲染Markdown - 使用统一的渲染器
   */
  renderMarkdown(text: string): string {
    // 优先使用全局markdown渲染器
    if (markdownRenderer.initialized) {
      return markdownRenderer.render(text);
    }
    // 回退到简单渲染
    return this.simpleMarkdown(text);
  }

  /**
   * Markdown解析（简单版本，作为回退）
   */
  simpleMarkdown(text: string): string {
    if (!text) return '';
    let html = String(text);

    // 代码块 (```code```) - 需要先处理
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_match, lang, code) => {
      const escapedCode = code.trim()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<pre><code class="language-${lang || 'text'}">${escapedCode}</code></pre>`;
    });

    // 标题 (## 标题)
    html = html.replace(/^#### (.+)$/gm, '<h5>$1</h5>');
    html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>');

    // 粗体和斜体
    html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // 行内代码
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 链接
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // 无序列表 (- item)
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // 有序列表 (1. item)
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // 引用块
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

    // 水平线
    html = html.replace(/^---$/gm, '<hr>');

    // 换行（不在标签内的）
    html = html.replace(/\n/g, '<br>');

    // 清理多余的 <br>
    html = html.replace(/<br>\s*(<\/?(?:ul|ol|li|h[1-6]|pre|p|blockquote|hr)>)/g, '$1');
    html = html.replace(/(<\/?(?:ul|ol|li|h[1-6]|pre|p|blockquote|hr)>)\s*<br>/g, '$1');

    return html;
  }

  /**
   * 显示加载状态
   */
  showLoading(container: HTMLElement): HTMLElement {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message ai loading-message';
    loadingDiv.innerHTML = `
      <div class="message-content">
        <div class="loading">
          <div class="loading-dots">
            <span></span><span></span><span></span>
          </div>
          <span>思考中...</span>
        </div>
      </div>
    `;
    container.appendChild(loadingDiv);
    container.scrollTop = container.scrollHeight;
    return loadingDiv;
  }

  /**
   * 移除加载状态
   */
  removeLoading(loadingEl: HTMLElement | null): void {
    if (loadingEl && loadingEl.parentNode) {
      loadingEl.parentNode.removeChild(loadingEl);
    }
  }

  /**
   * 滚动到底部
   */
  scrollToBottom(container: HTMLElement | null): void {
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }
}

// 导出单例实例
export const uiRenderer = new UIRenderer();

export default UIRenderer;
