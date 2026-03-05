// Markdown渲染器 - 统一的Markdown渲染模块
// 迁移自: ai-desktop-assistant/src/scripts/markdown-renderer.js

class MarkdownRenderer {
  public initialized = false;

  constructor() {
    this.init();
  }

  /**
   * 初始化
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    try {
      // 在 React 环境中，我们使用 react-markdown 组件
      // 这里提供一个简单的渲染方法作为回退
      this.initialized = true;
      console.log('Markdown渲染器初始化成功');
    } catch (e) {
      console.warn('Markdown渲染器初始化失败，将使用简单渲染:', e);
    }
  }

  /**
   * 渲染Markdown文本
   */
  render(text: string): string {
    if (!text) return '';
    return this.simpleRender(text);
  }

  /**
   * 简单的Markdown渲染（回退方案）
   */
  simpleRender(text: string): string {
    if (!text) return '';
    let html = String(text);

    // 代码块 (```code```)
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_match, lang, code) => {
      const escapedCode = this.escapeHtml(code.trim());
      return `<pre><code class="language-${lang || 'text'}">${escapedCode}</code></pre>`;
    });

    // 标题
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

    // 无序列表
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // 有序列表
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // 引用块
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

    // 水平线
    html = html.replace(/^---$/gm, '<hr>');
    html = html.replace(/^\*\*\*$/gm, '<hr>');

    // 换行
    html = html.replace(/\n/g, '<br>');

    // 清理多余的 <br>
    html = html.replace(/<br>\s*(<\/?(?:ul|ol|li|h[1-6]|pre|p|blockquote|hr)>)/g, '$1');
    html = html.replace(/(<\/?(?:ul|ol|li|h[1-6]|pre|p|blockquote|hr)>)\s*<br>/g, '$1');

    return html;
  }

  /**
   * HTML转义
   */
  escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * 流式渲染
   */
  renderStreaming(text: string): string {
    return this.render(text);
  }
}

// 导出单例实例
export const markdownRenderer = new MarkdownRenderer();

// 默认导出类
export default MarkdownRenderer;
