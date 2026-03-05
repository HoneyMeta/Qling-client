// 程序快速入口主应用类
import { t } from '../../utils/i18n';
import type { AppContext } from '../../qapp/AppContext';
import type { QApp } from '../../qapp';
import type { AppInfo, ViewType, Categories } from './types';

export class AppLauncherApp implements QApp {
  private ctx!: AppContext;
  private favorites: AppInfo[] = [];
  private allApps: AppInfo[] = [];
  private categories: Categories = {};
  private isScanning: boolean = false;
  private searchQuery: string = '';
  private currentView: ViewType = 'favorites';
  private currentCategory: string | null = null;
  private platform: string = '';

  async onLoad(ctx: AppContext): Promise<void> {
    this.ctx = ctx;
    this.platform = await window.electronAPI.getPlatform();
    this.loadFavorites();
  }

  async onShow(): Promise<void> {
    await this.renderMainUI();
  }

  async onHide(): Promise<void> {}

  async onUnload(): Promise<void> {
    this.ctx.ai.clearHistory();
  }

  async onReset(): Promise<void> {
    this.searchQuery = '';
    this.currentView = 'favorites';
    this.ctx.ai.clearHistory();
    await this.onShow();
  }

  private loadFavorites(): void {
    try {
      this.favorites = JSON.parse(localStorage.getItem('app-launcher-favorites') || '[]');
    } catch {
      this.favorites = [];
    }
  }

  private saveFavorites(): void {
    localStorage.setItem('app-launcher-favorites', JSON.stringify(this.favorites));
  }

  private loadCategories(): void {
    try {
      this.categories = JSON.parse(localStorage.getItem('app-launcher-categories') || '{}');
    } catch {
      this.categories = {};
    }
  }

  private saveCategories(): void {
    localStorage.setItem('app-launcher-categories', JSON.stringify(this.categories));
  }

  private async renderMainUI(): Promise<void> {
    const container = this.ctx.container;
    container.innerHTML = '';
    container.classList.add('launcher-active');

    const wrapper = document.createElement('div');
    wrapper.className = 'app-launcher-wrapper';
    wrapper.innerHTML = `
      <div class="launcher-header">
        <div class="launcher-search">
          <span class="search-icon">🔍</span>
          <input type="text" id="app-search" placeholder="${t('launcher_search_placeholder')}" value="${this.searchQuery}">
        </div>
        <div class="launcher-actions">
          <button class="launcher-btn" id="btn-scan" title="${t('launcher_scan_apps')}">
            <span>🔄</span> ${t('launcher_scan')}
          </button>
          <button class="launcher-btn primary" id="btn-ai-classify" title="${t('launcher_ai_classify')}">
            <span>🤖</span> ${t('launcher_ai_classify')}
          </button>
        </div>
      </div>
      <div class="launcher-tabs">
        <button class="launcher-tab active" data-view="favorites">⭐ ${t('launcher_favorites')}</button>
        <button class="launcher-tab" data-view="all">📱 ${t('launcher_all_apps')}</button>
        <button class="launcher-tab" data-view="category">📂 ${t('launcher_categories')}</button>
      </div>
      <div class="launcher-content" id="launcher-content">
        <div class="launcher-loading">${t('launcher_loading')}</div>
      </div>
    `;
    container.appendChild(wrapper);

    this.bindEvents();
    await this.renderCurrentView();

    this.ctx.ui.message(
      `## ${t('launcher_title')}\n\n${t('launcher_intro')}`,
      false, { noActions: true }
    );
  }

  private bindEvents(): void {
    const searchEl = document.getElementById('app-search') as HTMLInputElement | null;
    searchEl?.addEventListener('input', () => {
      this.searchQuery = searchEl.value;
      this.renderCurrentView();
    });

    document.getElementById('btn-scan')?.addEventListener('click', () => this.scanApps());
    document.getElementById('btn-ai-classify')?.addEventListener('click', () => this.aiClassify());

    document.querySelectorAll('.launcher-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.launcher-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.currentView = (tab as HTMLElement).dataset.view as ViewType;
        this.renderCurrentView();
      });
    });
  }

  private async renderCurrentView(): Promise<void> {
    const contentEl = document.getElementById('launcher-content');
    if (!contentEl) return;

    switch (this.currentView) {
      case 'favorites':
        this.renderFavorites(contentEl);
        break;
      case 'all':
        await this.renderAllApps(contentEl);
        break;
      case 'category':
        this.renderCategories(contentEl);
        break;
    }
  }

  private renderFavorites(container: HTMLElement): void {
    let apps = this.favorites;
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      apps = apps.filter(a => a.name.toLowerCase().includes(q));
    }

    if (apps.length === 0) {
      container.innerHTML = `
        <div class="launcher-empty">
          <span class="empty-icon">⭐</span>
          <p>${t('launcher_no_favorites')}</p>
          <p class="empty-hint">${t('launcher_add_favorites_hint')}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="app-grid">
        ${apps.map(app => this.renderAppCard(app, true)).join('')}
      </div>
    `;

    this.bindAppEvents(container);
  }

  private async renderAllApps(container: HTMLElement): Promise<void> {
    if (this.allApps.length === 0) {
      container.innerHTML = `
        <div class="launcher-empty">
          <span class="empty-icon">📱</span>
          <p>${t('launcher_no_apps_scanned')}</p>
          <button class="launcher-btn primary" id="btn-scan-inline">${t('launcher_scan_now')}</button>
        </div>
      `;
      document.getElementById('btn-scan-inline')?.addEventListener('click', () => this.scanApps());
      return;
    }

    let apps = this.allApps;
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      apps = apps.filter(a => a.name.toLowerCase().includes(q));
    }

    container.innerHTML = `
      <div class="app-grid">
        ${apps.map(app => this.renderAppCard(app, false)).join('')}
      </div>
    `;

    this.bindAppEvents(container);
  }

  private renderCategories(container: HTMLElement): void {
    this.loadCategories();
    const categoryList = Object.keys(this.categories);

    if (categoryList.length === 0) {
      container.innerHTML = `
        <div class="launcher-empty">
          <span class="empty-icon">📂</span>
          <p>${t('launcher_no_categories')}</p>
          <p class="empty-hint">${t('launcher_ai_classify_hint')}</p>
        </div>
      `;
      return;
    }

    if (this.currentCategory) {
      const apps = this.categories[this.currentCategory] || [];
      container.innerHTML = `
        <div class="category-header">
          <button class="back-btn" id="btn-back-categories">← ${t('launcher_back')}</button>
          <span class="category-title">${this.getCategoryIcon(this.currentCategory)} ${this.currentCategory}</span>
          <span class="category-count">${apps.length} ${t('launcher_apps')}</span>
        </div>
        <div class="app-grid">
          ${apps.map(app => this.renderAppCard(app, false)).join('')}
        </div>
      `;
      document.getElementById('btn-back-categories')?.addEventListener('click', () => {
        this.currentCategory = null;
        this.renderCurrentView();
      });
      this.bindAppEvents(container);
    } else {
      container.innerHTML = `
        <div class="category-grid">
          ${categoryList.map(cat => `
            <div class="category-card" data-category="${cat}">
              <span class="category-icon">${this.getCategoryIcon(cat)}</span>
              <span class="category-name">${cat}</span>
              <span class="category-count">${this.categories[cat].length}</span>
            </div>
          `).join('')}
        </div>
      `;

      container.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
          this.currentCategory = (card as HTMLElement).dataset.category || null;
          this.renderCurrentView();
        });
      });
    }
  }

  private getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      '游戏': '🎮', 'Games': '🎮',
      '办公': '💼', 'Office': '💼', 'Productivity': '💼',
      '社交': '💬', 'Social': '💬', 'Communication': '💬',
      '开发': '💻', 'Development': '💻', 'Developer Tools': '💻',
      '媒体': '🎬', 'Media': '🎬', 'Entertainment': '🎬',
      '工具': '🔧', 'Utilities': '🔧', 'Tools': '🔧',
      '浏览器': '🌐', 'Browsers': '🌐',
      '系统': '⚙️', 'System': '⚙️',
      '其他': '📦', 'Other': '📦'
    };
    return icons[category] || '📁';
  }

  private renderAppCard(app: AppInfo, _isFavorite: boolean): string {
    const favoriteClass = this.favorites.some(f => f.path === app.path) ? 'is-favorite' : '';
    return `
      <div class="app-card ${favoriteClass}" data-path="${app.path}" data-name="${app.name}">
        <div class="app-icon">${app.icon || '📱'}</div>
        <div class="app-name" title="${app.name}">${app.name}</div>
        <div class="app-actions">
          <button class="app-action-btn favorite-btn" title="${t('launcher_toggle_favorite')}">
            ${favoriteClass ? '⭐' : '☆'}
          </button>
          <button class="app-action-btn launch-btn" title="${t('launcher_launch')}">▶</button>
        </div>
      </div>
    `;
  }

  private bindAppEvents(container: HTMLElement): void {
    container.querySelectorAll('.app-card').forEach(card => {
      const cardEl = card as HTMLElement;
      const path = cardEl.dataset.path || '';
      const name = cardEl.dataset.name || '';

      card.querySelector('.launch-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.launchApp(path, name);
      });

      card.querySelector('.favorite-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleFavorite({ name, path, icon: '📱' });
      });

      card.addEventListener('dblclick', () => {
        this.launchApp(path, name);
      });
    });
  }

  private async launchApp(path: string, name: string): Promise<void> {
    try {
      const result = await window.electronAPI.launchApp(path);
      if (result.success) {
        this.ctx.ui.message(t('launcher_launched', { name }), false, { noActions: true });
      } else {
        this.ctx.ui.message(`❌ ${result.error}`, false, { noActions: true });
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      this.ctx.ui.message(`❌ ${errorMessage}`, false, { noActions: true });
    }
  }

  private toggleFavorite(app: AppInfo): void {
    const index = this.favorites.findIndex(f => f.path === app.path);
    if (index >= 0) {
      this.favorites.splice(index, 1);
    } else {
      this.favorites.push(app);
    }
    this.saveFavorites();
    this.renderCurrentView();
  }

  private async scanApps(): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;

    const contentEl = document.getElementById('launcher-content');
    if (contentEl) {
      contentEl.innerHTML = `
        <div class="launcher-scanning">
          <span class="loading-spinner"></span>
          <p>${t('launcher_scanning')}</p>
        </div>
      `;
    }

    try {
      const result = await window.electronAPI.scanInstalledApps();
      if (result.success) {
        this.allApps = result.apps;
        this.ctx.ui.message(
          t('launcher_scan_complete', { count: this.allApps.length }),
          false, { noActions: true }
        );
      } else {
        this.ctx.ui.message(`❌ ${result.error}`, false, { noActions: true });
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      this.ctx.ui.message(`❌ ${errorMessage}`, false, { noActions: true });
    } finally {
      this.isScanning = false;
      this.currentView = 'all';
      document.querySelectorAll('.launcher-tab').forEach(t => t.classList.remove('active'));
      document.querySelector('.launcher-tab[data-view="all"]')?.classList.add('active');
      this.renderCurrentView();
    }
  }

  private async aiClassify(): Promise<void> {
    if (this.allApps.length === 0) {
      this.ctx.ui.message(t('launcher_scan_first'), false, { noActions: true });
      return;
    }

    const msgDiv = this.ctx.ui.message(`<span class="typing-indicator">${t('launcher_ai_classifying')}</span>`, false);

    const appNames = this.allApps.map(a => a.name).slice(0, 100);
    const prompt = `请将以下应用程序分类到合适的类别中。

应用列表：
${appNames.join('\n')}

请将它们分类到以下类别（可以新增类别）：
- 游戏 (Games)
- 办公 (Office/Productivity)
- 社交 (Social/Communication)
- 开发 (Development)
- 媒体 (Media/Entertainment)
- 工具 (Utilities)
- 浏览器 (Browsers)
- 系统 (System)
- 其他 (Other)

请以JSON格式返回，格式如下：
\`\`\`json
{
  "游戏": ["应用1", "应用2"],
  "办公": ["应用3"],
  ...
}
\`\`\`

只返回JSON，不要其他内容。`;

    try {
      let fullResponse = '';
      await this.ctx.ai.stream(prompt, (_chunk: string, fullText: string) => {
        fullResponse = fullText;
        const content = msgDiv.querySelector('.message-content');
        if (content) content.innerHTML = `<span class="typing-indicator">${t('launcher_ai_classifying')}</span>`;
      });

      const jsonMatch = fullResponse.match(/```json\s*([\s\S]*?)\s*```/) ||
                        fullResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        const classified = JSON.parse(jsonStr) as Record<string, string[]>;

        this.categories = {};
        for (const [category, names] of Object.entries(classified)) {
          this.categories[category] = names.map(name => {
            const app = this.allApps.find(a => a.name === name || a.name.includes(name));
            return app || { name, path: '', icon: '📱' };
          }).filter(a => a.path);
        }

        this.saveCategories();

        const content = msgDiv.querySelector('.message-content');
        if (content) {
          content.innerHTML = t('launcher_classify_complete', {
            categories: Object.keys(this.categories).length
          });
        }

        this.currentView = 'category';
        document.querySelectorAll('.launcher-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.launcher-tab[data-view="category"]')?.classList.add('active');
        this.renderCurrentView();
      } else {
        throw new Error('Failed to parse AI response');
      }
    } catch (error) {
      const content = msgDiv.querySelector('.message-content');
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (content) content.innerHTML = `❌ ${errorMessage}`;
    }
  }

  async onUserInput(userMessage: string): Promise<{ message: string; action: unknown | null }> {
    if (!userMessage.trim()) return { message: '', action: null };

    this.ctx.ui.message(userMessage, true);

    const launchMatch = userMessage.match(/(?:打开|启动|运行|open|launch|start)\s*(.+)/i);
    if (launchMatch) {
      const target = launchMatch[1].trim();
      const allApps = [...this.favorites, ...this.allApps];
      const matched = allApps.find(a =>
        a.name.toLowerCase().includes(target.toLowerCase())
      );

      if (matched) {
        await this.launchApp(matched.path, matched.name);
        return { message: '', action: null };
      } else {
        this.ctx.ui.message(t('launcher_app_not_found', { name: target }), false, { noActions: true });
        return { message: '', action: null };
      }
    }

    const prompt = `用户在快速启动应用中说: "${userMessage}"

当前收藏: ${this.favorites.length} 个应用
已扫描: ${this.allApps.length} 个应用
分类: ${Object.keys(this.categories).length} 个

请根据用户请求给出帮助。`;

    const msgDiv = this.ctx.ui.message(`<span class="typing-indicator">${t('thinking')}</span>`, false);

    try {
      await this.ctx.ai.stream(prompt, (_chunk: string, fullText: string) => {
        const content = msgDiv.querySelector('.message-content');
        if (content) content.innerHTML = window.uiRenderer?.simpleMarkdown(fullText) || fullText;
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
