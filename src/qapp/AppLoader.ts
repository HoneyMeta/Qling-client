// 小应用加载器
// 迁移自: ai-desktop-assistant/src/core/app-loader.js

import type { QAppManifest } from '../types';
import { AppContext } from './AppContext';
import { AppManifest } from './AppManifest';
import { QAppBridge } from './QAppBridge';

/**
 * 小应用实例接口
 */
export interface QAppInstance {
  _isCustomApp?: boolean;
  _fullscreenContainer?: HTMLElement;
  _styleElements?: HTMLStyleElement[];
  _chatMessages?: HTMLElement;
  _controlsArea?: HTMLElement;
  onLoad?: (ctx: AppContext) => Promise<void>;
  onShow?: () => Promise<void>;
  onHide?: () => Promise<void>;
  onUnload?: () => Promise<void>;
  onReset?: () => Promise<void>;
  onStart?: () => Promise<void>;
  onUserInput?: (message: string, selections?: any, attachments?: any[]) => Promise<any>;
}

/**
 * 注册的应用数据
 */
interface RegisteredApp {
  manifest: QAppManifest;
  AppClass: (new (ctx: AppContext) => QAppInstance) | null;
  htmlPath: string | null;
  mode: 'default' | 'custom';
}

/**
 * 加载的应用数据
 */
interface LoadedApp {
  manifest: QAppManifest;
  instance: QAppInstance;
  ctx: AppContext;
  mode: 'default' | 'custom';
}

/**
 * 小应用加载器
 */
export class AppLoader {
  private loadedApps = new Map<string, LoadedApp>();
  private currentApp: LoadedApp | null = null;
  public registeredApps = new Map<string, RegisteredApp>();

  /**
   * 注册小应用（由小应用脚本调用）
   * mode: 'default' | 'custom'
   * - default: 使用标准chat界面，AppClass是JS类
   * - custom: 自定义HTML界面，htmlPath是HTML文件路径
   */
  registerApp(
    appId: string,
    manifest: QAppManifest,
    AppClassOrHtmlPath: (new (ctx: AppContext) => QAppInstance) | string,
    mode: 'default' | 'custom' = 'default'
  ): void {
    this.registeredApps.set(appId, {
      manifest,
      AppClass: mode === 'default' ? AppClassOrHtmlPath as (new (ctx: AppContext) => QAppInstance) : null,
      htmlPath: mode === 'custom' ? AppClassOrHtmlPath as string : null,
      mode
    });
  }

  /**
   * 扫描并加载所有小应用
   */
  async scanApps(): Promise<QAppManifest[]> {
    const apps: QAppManifest[] = [];
    const addedIds = new Set<string>();

    // 加载已注册的内置应用（只加载官方内置应用，不加载之前注册的自定义应用）
    for (const [appId, { manifest }] of this.registeredApps) {
      // 跳过自定义应用和广场应用，它们会从 localStorage 加载
      if (appId.startsWith('custom-') || appId.startsWith('store-') || (manifest as any).storeId) {
        continue;
      }
      // 跳过测试预览应用（它们不应该出现在主页）
      if (appId.startsWith('test-preview-')) {
        continue;
      }
      apps.push(manifest);
      addedIds.add(appId);
    }

    // 加载自定义应用（从 localStorage）
    try {
      const customAppsJson = localStorage.getItem('custom-apps');
      if (customAppsJson) {
        const customApps = JSON.parse(customAppsJson);
        for (const customApp of customApps) {
          // 跳过已添加的应用（避免重复）
          if (addedIds.has(customApp.id)) {
            continue;
          }

          // 判断是否使用自定义UI（有customHtml或useCustomUI为true）
          const hasCustomUI = customApp.customHtml || customApp.useCustomUI;

          // 将自定义应用转换为 manifest 格式
          const manifest: QAppManifest = {
            id: customApp.id,
            name: customApp.name,
            icon: customApp.icon,
            description: customApp.description,
            version: customApp.version || '1.0.0',
            author: customApp.author || 'User',
            entry: hasCustomUI ? 'custom' : 'default',
            permissions: customApp.permissions || [],
            platforms: customApp.platforms || ['windows', 'macos'],
            i18n: customApp.i18n,
            publishStatus: customApp.publishStatus,
          };
          // 保留额外的字段（用于权限判断等）
          (manifest as any).authorId = customApp.authorId;
          (manifest as any).storeId = customApp.storeId;

          // 注册自定义应用（如果尚未注册）- 测试应用也需要注册才能被加载
          if (!this.registeredApps.has(customApp.id)) {
            this.registeredApps.set(customApp.id, {
              manifest,
              AppClass: null,
              htmlPath: customApp.customHtml ? 'inline' : null,
              mode: hasCustomUI ? 'custom' : 'default'
            });
          }

          // 测试预览应用不添加到主页列表，但仍然需要注册（上面已注册）
          if (customApp.id?.startsWith('test-preview-') || customApp.isTestPreview) {
            continue;
          }

          apps.push(manifest);
          addedIds.add(customApp.id);
        }
      }
    } catch (e) {
      console.error('加载自定义应用失败:', e);
    }

    return apps;
  }

  /**
   * 加载并实例化小应用
   */
  async loadApp(appId: string, container: HTMLElement | null, chatMessages: HTMLElement | null): Promise<LoadedApp> {
    // 检查是否已加载
    if (this.loadedApps.has(appId)) {
      return this.loadedApps.get(appId)!;
    }

    // 检查是否已注册
    const registered = this.registeredApps.get(appId);
    if (!registered) {
      throw new Error(`小应用 ${appId} 未注册`);
    }

    const { manifest, AppClass, htmlPath, mode } = registered;

    // 验证
    const validation = AppManifest.validate(manifest);
    if (!validation.valid) {
      throw new Error(`小应用 ${appId} manifest 无效: ${validation.errors.join(', ')}`);
    }

    // 创建上下文
    const ctx = new AppContext(appId, manifest, container);

    let instance: QAppInstance;

    if (mode === 'custom' && htmlPath) {
      // 自定义HTML模式
      instance = await this.loadCustomApp(appId, manifest, htmlPath, container, chatMessages, ctx);
    } else if (AppClass) {
      // 默认模式 - 实例化JS类
      instance = new AppClass(ctx);
    } else {
      throw new Error(`小应用 ${appId} 配置无效`);
    }

    const appData: LoadedApp = { manifest, instance, ctx, mode };
    this.loadedApps.set(appId, appData);

    return appData;
  }

  /**
   * 加载自定义HTML小应用
   */
  private async loadCustomApp(
    appId: string,
    manifest: QAppManifest,
    htmlPath: string,
    container: HTMLElement | null,
    chatMessages: HTMLElement | null,
    ctx: AppContext
  ): Promise<QAppInstance> {
    // 获取HTML内容
    let html: string;

    // 如果是内联HTML（用户创建的应用）
    if (htmlPath === 'inline') {
      try {
        const customAppsJson = localStorage.getItem('custom-apps');
        if (customAppsJson) {
          const customApps = JSON.parse(customAppsJson);
          const customApp = customApps.find((app: any) => app.id === appId);
          if (customApp && customApp.customHtml) {
            html = customApp.customHtml;
          } else {
            throw new Error('未找到自定义应用的HTML内容');
          }
        } else {
          throw new Error('未找到自定义应用');
        }
      } catch (e) {
        console.error('加载自定义应用HTML失败:', e);
        throw e;
      }
    } else if ((window as any)._customAppHtml && (window as any)._customAppHtml[appId]) {
      // 从内存中获取（旧方式）
      html = (window as any)._customAppHtml[appId];
    } else {
      // 从文件加载
      const response = await fetch(`apps/${appId}/${htmlPath}`);
      html = await response.text();
    }

    // 创建全屏容器
    const fullscreenContainer = document.createElement('div');
    fullscreenContainer.className = 'qapp-fullscreen';
    fullscreenContainer.id = `qapp-${appId}`;

    // 创建浮动返回按钮
    const backBtn = document.createElement('button');
    backBtn.className = 'qapp-back-btn';
    backBtn.id = 'qapp-back-btn';
    backBtn.innerHTML = '← 返回';
    backBtn.onclick = () => {
      // 触发关闭应用事件，让 React 处理状态更新
      window.dispatchEvent(new CustomEvent('close-qapp'));
    };
    fullscreenContainer.appendChild(backBtn);

    // 创建应用内容容器
    const appContent = document.createElement('div');
    appContent.className = 'qapp-content';
    fullscreenContainer.appendChild(appContent);

    // 解析HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // 提取并注入样式（添加作用域）
    const styles = doc.querySelectorAll('style');
    const styleElements: HTMLStyleElement[] = [];
    styles.forEach(style => {
      const scopedStyle = document.createElement('style');
      scopedStyle.dataset.qappId = appId;
      // 添加作用域前缀
      scopedStyle.textContent = style.textContent?.replace(
        /([^{}]+)\{/g,
        (match, selectorGroup) => {
          const trimmedGroup = selectorGroup.trim();
          // 跳过 @keyframes, @media 等
          if (trimmedGroup.startsWith('@')) return match;
          // 跳过 :root
          if (trimmedGroup === ':root') return match;
          // 跳过 keyframes 关键帧 (from, to, 0%~100%)
          if (trimmedGroup === 'from' || trimmedGroup === 'to' || /^\d+%$/.test(trimmedGroup)) return match;

          // 处理分组选择器 (e.g. "h1, h2, .title")
          const selectors = trimmedGroup.split(',').map((s: string) => {
            let selector = s.trim();
            // 移除 html 和 body 标签引用，适配容器
            selector = selector.replace(/\bbody\b/gi, '').replace(/\bhtml\b/gi, '').trim();

            // 确保选择器不为空（如果原选择器只是 body）
            if (!selector) {
              return `#qapp-${appId} .qapp-content`;
            }

            // 处理伪类和伪元素 (如果 selector 以 : 开头，确保前面没有空格)
            if (selector.startsWith(':')) {
              return `#qapp-${appId} .qapp-content${selector}`;
            }

            return `#qapp-${appId} .qapp-content ${selector}`;
          });

          return selectors.join(', ') + ' {';
        }
      ) || '';
      document.head.appendChild(scopedStyle);
      styleElements.push(scopedStyle);
      // 从 body 中移除 style 标签
      style.remove();
    });

    // 提取所有 script 标签（稍后会执行它们）
    const scripts = Array.from(doc.querySelectorAll('script'));
    scripts.forEach(script => script.remove());

    // 提取 body 内容（此时已经移除了 style 和 script）
    appContent.innerHTML = doc.body.innerHTML;

    // 添加到页面
    document.body.appendChild(fullscreenContainer);

    // 创建 QApp API
    const bridge = new QAppBridge(appId, manifest, ctx);
    const qappAPI = bridge.createAPI();

    // 注入全局 QApp 对象
    (window as any).QApp = qappAPI;

    // 执行脚本（使用动态 script 标签，使函数在全局作用域中可访问）
    const scriptElements: HTMLScriptElement[] = [];
    for (const script of scripts) {
      try {
        // 创建新的 script 标签并插入到容器中
        const scriptElement = document.createElement('script');
        scriptElement.textContent = script.textContent || '';
        scriptElement.dataset.qappId = appId;
        fullscreenContainer.appendChild(scriptElement);
        scriptElements.push(scriptElement);
      } catch (err: any) {
        console.error('Q应用脚本执行错误:', err);
        // 显示错误提示
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = 'position:fixed;bottom:20px;left:20px;right:20px;padding:12px 16px;background:#ff4d4f;color:#fff;border-radius:8px;font-size:13px;z-index:1000;';
        errorDiv.textContent = '⚠️ 脚本错误: ' + err.message;
        fullscreenContainer.appendChild(errorDiv);
        setTimeout(() => errorDiv.remove(), 8000);
      }
    }

    // 返回代理实例
    return {
      _isCustomApp: true,
      _fullscreenContainer: fullscreenContainer,
      _styleElements: styleElements,
      _chatMessages: chatMessages || undefined,
      _controlsArea: container || undefined,

      async onLoad(_ctx: AppContext) {},
      async onShow() {
        fullscreenContainer.style.display = 'flex';
        // 隐藏ChatArea容器
        const pageApp = document.querySelector('.page-app') as HTMLElement;
        if (pageApp) {
          pageApp.style.display = 'none';
        }
      },
      async onHide() {
        fullscreenContainer.style.display = 'none';
      },
      async onUnload() {
        // 恢复主页面显示
        const pageApp = document.querySelector('.page-app') as HTMLElement;
        if (pageApp) {
          pageApp.style.display = '';
        }
        // 清理样式
        styleElements.forEach(s => s.remove());
        // 清理脚本
        scriptElements.forEach(s => s.remove());
        // 移除容器
        fullscreenContainer.remove();
        // 清理全局 QApp
        delete (window as any).QApp;
      },
      async onReset() {},
      async onUserInput() {
        return { message: '', action: null };
      }
    };
  }

  /**
   * 启动小应用
   */
  async startApp(appId: string, chatMessages: HTMLElement, controlsArea: HTMLElement | null): Promise<LoadedApp> {
    // 如果有当前运行的小应用，先卸载
    if (this.currentApp) {
      await this.unloadCurrentApp();
    }

    // 恢复默认界面显示
    if (chatMessages) {
      chatMessages.style.display = '';
    }
    if (controlsArea) {
      controlsArea.style.display = '';
    }

    // 加载小应用
    const appData = await this.loadApp(appId, controlsArea, chatMessages);

    // 更新上下文中的容器引用（每次启动都需要更新，因为DOM元素可能已经重新创建）
    appData.ctx.container = controlsArea;

    // 设置 UI 容器（每次启动都需要更新）
    appData.ctx.ui.setContainers(chatMessages, controlsArea);

    // 调用生命周期
    if (appData.instance.onLoad) {
      await appData.instance.onLoad(appData.ctx);
    }

    if (appData.instance.onShow) {
      await appData.instance.onShow();
    }

    // 调用 onStart（显示开场白等）
    if (appData.instance.onStart) {
      await appData.instance.onStart();
    }

    this.currentApp = appData;

    return appData;
  }

  /**
   * 卸载当前小应用
   */
  async unloadCurrentApp(): Promise<void> {
    if (!this.currentApp) return;

    const { instance } = this.currentApp;

    if (instance.onHide) {
      await instance.onHide();
    }

    if (instance.onUnload) {
      await instance.onUnload();
    }

    // 从缓存中移除（自定义应用需要重新加载）
    if (this.currentApp.mode === 'custom') {
      this.loadedApps.delete(this.currentApp.manifest.id);
    }

    this.currentApp = null;
  }

  /**
   * 获取当前小应用
   */
  getCurrentApp(): LoadedApp | null {
    return this.currentApp;
  }

  /**
   * 处理用户输入（转发给当前小应用）
   */
  async handleUserInput(message: string, selections: any, attachments: any[] = []): Promise<any> {
    if (!this.currentApp) {
      throw new Error('没有运行中的小应用');
    }

    const { instance } = this.currentApp;

    if (instance.onUserInput) {
      return instance.onUserInput(message, selections, attachments);
    }
  }

  /**
   * 重置当前小应用
   */
  async resetCurrentApp(): Promise<void> {
    if (!this.currentApp) return;

    const { instance } = this.currentApp;

    if (instance.onReset) {
      await instance.onReset();
    }
  }
}

// 导出单例实例
export const appLoader = new AppLoader();

export default AppLoader;
