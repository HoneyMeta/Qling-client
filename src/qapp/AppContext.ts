// 小应用运行时上下文 - 提供给小应用的 API
// 迁移自: ai-desktop-assistant/src/core/app-context.js

import type { QAppManifest } from '../types';
import type { UITree } from '@json-render/core';
import { aiService } from '../services/AIService';
import { toolExecutor } from '../services/ToolExecutor';
import { markdownRenderer } from '../utils/MarkdownRenderer';
import { JsonRenderUI } from '../json-render';

/**
 * 小应用上下文
 */
export class AppContext {
  public appId: string;
  public manifest: QAppManifest;
  public container: HTMLElement | null;
  public permissions: Set<string>;
  public ui: AppContextUI;
  public ai: AppContextAI;
  public storage: AppContextStorage;
  public fs: AppContextFS;
  public system: AppContextSystem;
  public tools: AppContextTools;

  constructor(appId: string, manifest: QAppManifest, container: HTMLElement | null) {
    this.appId = appId;
    this.manifest = manifest;
    this.container = container;
    this.permissions = new Set(manifest.permissions || []);

    // 初始化各模块
    this.ui = new AppContextUI(this);
    this.ai = new AppContextAI(this);
    this.storage = new AppContextStorage(this);
    this.fs = new AppContextFS(this);
    this.system = new AppContextSystem(this);
    this.tools = new AppContextTools(this);
  }

  /**
   * 检查权限
   */
  hasPermission(perm: string): boolean {
    // 支持通配符，如 'fs' 匹配 'fs.read', 'fs.write' 等
    if (this.permissions.has(perm)) return true;
    const prefix = perm.split('.')[0];
    return this.permissions.has(prefix);
  }

  /**
   * 权限检查装饰器
   */
  requirePermission(perm: string): void {
    if (!this.hasPermission(perm)) {
      throw new Error(`小应用 "${this.manifest.name}" 没有 "${perm}" 权限`);
    }
  }
}

/**
 * UI 模块
 */
export class AppContextUI {
  public chatMessages: HTMLElement | null = null;
  public controlsArea: HTMLElement | null = null;
  private jsonRenderUI: JsonRenderUI | null = null;

  constructor(_ctx: AppContext) {
    // ctx reserved for future use
    // 设置全局 uiRenderer 供 Q应用使用
    (window as any).uiRenderer = {
      simpleMarkdown: (text: string) => markdownRenderer.render(text)
    };
  }

  /**
   * 设置 UI 容器引用
   */
  setContainers(chatMessages: HTMLElement, controlsArea: HTMLElement | null): void {
    this.chatMessages = chatMessages;
    this.controlsArea = controlsArea;

    // 初始化 json-render UI (只有当 controlsArea 存在时)
    if (controlsArea && !this.jsonRenderUI) {
      this.jsonRenderUI = new JsonRenderUI(controlsArea);
      // 设置 action 处理器
      this.setupActionHandlers();
    }
  }

  /**
   * 设置 json-render action 处理器
   * 将 json-render 的 action 事件桥接到 qapp-control-action 事件
   */
  private setupActionHandlers(): void {
    if (!this.jsonRenderUI) return;

    // 通用 action 处理器，转发到 qapp-control-action 事件
    const handleAction = (params: any) => {
      window.dispatchEvent(
        new CustomEvent('qapp-control-action', {
          detail: {
            type: 'button',
            value: params.action || params.name || params,
            params: params
          }
        })
      );
    };

    // 注册常见的 action
    const commonActions = [
      'confirm', 'cancel', 'delete_files', 'clean_cache',
      'optimize_system', 'free_memory', 'refresh', 'export',
      'scan_files', 'view_details', 'open_folder', 'start_clean',
      'delete_item', 'clean_now', 'skip', 'analyze', 'stop'
    ];

    commonActions.forEach(action => {
      this.jsonRenderUI!.registerActionHandler(action, handleAction);
    });
  }

  /**
   * 添加消息
   */
  message(content: string, isUser: boolean = false, _options: any = {}): HTMLElement | null {
    if (!this.chatMessages) return null;

    // 创建消息元素
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'ai'}`;

    const wrapperDiv = document.createElement('div');
    wrapperDiv.className = 'message-content-wrapper';

    const contentDiv = document.createElement('div');
    contentDiv.className = `message-content ${isUser ? '' : 'markdown'}`;

    if (isUser) {
      contentDiv.textContent = content;
    } else {
      // 对于 AI 消息，使用完整的 markdown 渲染
      contentDiv.innerHTML = markdownRenderer.render(content);
    }

    wrapperDiv.appendChild(contentDiv);
    messageDiv.appendChild(wrapperDiv);
    this.chatMessages.appendChild(messageDiv);

    this.scrollToBottom();
    return messageDiv;
  }

  /**
   * 渲染控件
   */
  renderControls(controls: any[]): void {
    if (!this.controlsArea) return;

    this.controlsArea.innerHTML = '';

    controls.forEach(control => {
      if (control.type === 'button' && control.options) {
        const container = document.createElement('div');
        container.className = 'control-buttons';

        control.options.forEach((opt: any) => {
          const btn = document.createElement('button');
          btn.className = 'control-btn';
          btn.textContent = opt.text || opt.label;
          btn.dataset.value = opt.value;
          btn.onclick = () => {
            // 触发自定义事件
            window.dispatchEvent(new CustomEvent('qapp-control-action', {
              detail: { type: 'button', value: opt.value }
            }));
          };
          container.appendChild(btn);
        });

        this.controlsArea!.appendChild(container);
      }
    });
  }

  /**
   * 渲染 json-render UITree
   */
  renderUITree(uiTree: UITree): void {
    if (!this.jsonRenderUI) {
      console.error('JsonRenderUI not initialized. Call setContainers first.');
      return;
    }

    this.jsonRenderUI.render(uiTree);
  }

  /**
   * 在消息中渲染 json-render UITree（流式渲染在聊天中）
   * @param messageDiv 消息容器元素
   * @param uiTree UITree数据
   * @returns 返回渲染器实例，用于后续disable操作
   */
  renderUITreeInMessage(messageDiv: HTMLElement, uiTree: UITree): JsonRenderUI | null {
    // 创建UI容器
    const uiContainer = document.createElement('div');
    uiContainer.className = 'message-ui-container';

    // 找到 message-content-wrapper 或直接添加到 messageDiv
    const wrapper = messageDiv.querySelector('.message-content-wrapper');
    if (wrapper) {
      wrapper.appendChild(uiContainer);
    } else {
      messageDiv.appendChild(uiContainer);
    }

    // 创建新的 JsonRenderUI 实例渲染到消息中
    const renderer = new JsonRenderUI(uiContainer);

    // 注册action处理器
    const commonActions = [
      'confirm', 'cancel', 'delete_files', 'clean_cache',
      'optimize_system', 'free_memory', 'refresh', 'export',
      'scan_files', 'view_details', 'open_folder', 'start_clean',
      'delete_item', 'clean_now', 'skip', 'analyze', 'stop',
      'confirm-kill', 'cancel-kill', 'confirm-clean', 'cancel-clean'
    ];

    const handleAction = (params: any) => {
      window.dispatchEvent(
        new CustomEvent('qapp-control-action', {
          detail: {
            type: 'button',
            value: params.action || params.name || params,
            params: params,
            uiContainer: uiContainer  // 传递容器引用，用于disable
          }
        })
      );
    };

    commonActions.forEach(action => {
      renderer.registerActionHandler(action, handleAction);
    });

    renderer.render(uiTree);
    this.scrollToBottom();

    return renderer;
  }

  /**
   * 禁用消息中的UI组件
   * @param uiContainer UI容器元素
   */
  disableUIInMessage(uiContainer: HTMLElement): void {
    // 禁用所有按钮
    const buttons = uiContainer.querySelectorAll('button');
    buttons.forEach(btn => {
      btn.disabled = true;
      btn.classList.add('disabled');
    });

    // 添加已处理样式
    uiContainer.classList.add('ui-handled');
  }

  /**
   * 清空控件
   */
  clearControls(): void {
    if (!this.controlsArea) return;

    // 清空 json-render UI
    if (this.jsonRenderUI) {
      this.jsonRenderUI.clear();
    }

    this.controlsArea.innerHTML = '';
  }

  /**
   * 设置自定义容器内容
   */
  setContainer(html: string): void {
    if (!this.controlsArea) return;
    this.controlsArea.innerHTML = html;
  }

  /**
   * 获取用户选择
   */
  getSelections(): string {
    return '';
  }

  /**
   * 滚动到底部
   */
  scrollToBottom(): void {
    if (this.chatMessages) {
      this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
  }
}

/**
 * AI 模块
 */
export class AppContextAI {
  private ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
  }

  /**
   * 流式对话（支持附件和选项）
   */
  async stream(
    prompt: string,
    onChunk?: ((chunk: string, fullText: string, meta?: any) => void),
    signal?: AbortSignal,
    attachments: any[] = [],
    options: any = {}
  ): Promise<any> {
    this.ctx.requirePermission('ai');
    return aiService.chatStream(prompt, this.ctx.appId as any, onChunk, signal, attachments, options);
  }

  /**
   * 清空对话历史
   */
  clearHistory(): void {
    aiService.clearHistory();
  }

  /**
   * 获取系统提示词（允许小应用自定义）
   */
  setSystemPrompt(_prompt: string): void {
    // TODO: 实现自定义系统提示词
  }
}

/**
 * 存储模块
 */
export class AppContextStorage {
  private ctx: AppContext;
  private storageKey: string;
  private _cache: Record<string, any> | null = null;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
    this.storageKey = `app_storage_${ctx.appId}`;
  }

  /**
   * 加载存储
   */
  private _load(): Record<string, any> {
    if (this._cache !== null) return this._cache;
    try {
      const data = localStorage.getItem(this.storageKey);
      this._cache = data ? JSON.parse(data) : {};
    } catch {
      this._cache = {};
    }
    return this._cache!;
  }

  /**
   * 保存存储
   */
  private _save(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this._cache));
  }

  /**
   * 获取值
   */
  get<T = any>(key: string, defaultValue: T | null = null): T | null {
    this.ctx.requirePermission('storage');
    const data = this._load();
    return data[key] !== undefined ? data[key] : defaultValue;
  }

  /**
   * 设置值
   */
  set(key: string, value: any): void {
    this.ctx.requirePermission('storage');
    this._load();
    this._cache![key] = value;
    this._save();
  }

  /**
   * 删除值
   */
  remove(key: string): void {
    this.ctx.requirePermission('storage');
    this._load();
    delete this._cache![key];
    this._save();
  }

  /**
   * 清空存储
   */
  clear(): void {
    this.ctx.requirePermission('storage');
    this._cache = {};
    this._save();
  }

  /**
   * 获取所有键
   */
  keys(): string[] {
    this.ctx.requirePermission('storage');
    return Object.keys(this._load());
  }
}

/**
 * 文件系统模块
 */
export class AppContextFS {
  private ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
  }

  /**
   * 获取磁盘列表
   */
  async getDrives(): Promise<any[]> {
    this.ctx.requirePermission('fs.read');
    return window.electronAPI.getDrives();
  }

  /**
   * 读取目录
   */
  async readDir(path: string): Promise<any> {
    this.ctx.requirePermission('fs.read');
    return window.electronAPI.readDirectory(path);
  }

  /**
   * 计算文件夹大小
   */
  async getFolderSize(path: string): Promise<any> {
    this.ctx.requirePermission('fs.read');
    return window.electronAPI.calculateFolderSize(path);
  }

  /**
   * 获取文件夹信息
   */
  async getFolderInfo(path: string): Promise<any> {
    this.ctx.requirePermission('fs.read');
    return window.electronAPI.getFolderInfo(path);
  }

  /**
   * 删除文件/文件夹
   */
  async delete(path: string): Promise<any> {
    this.ctx.requirePermission('fs.delete');
    return window.electronAPI.deletePath(path);
  }

  /**
   * 批量删除
   */
  async deleteMultiple(paths: string[]): Promise<any> {
    this.ctx.requirePermission('fs.delete');
    return window.electronAPI.deletePaths(paths);
  }
}

/**
 * 系统模块
 */
export class AppContextSystem {
  private ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
  }

  /**
   * 打开程序
   */
  async openProgram(path: string): Promise<any> {
    this.ctx.requirePermission('system.open');
    return window.electronAPI.openProgram(path);
  }

  /**
   * 打开文件夹
   */
  async openFolder(path: string): Promise<any> {
    this.ctx.requirePermission('system.open');
    return window.electronAPI.openFolder(path);
  }
}

/**
 * 工具模块（AI 可调用的工具）
 */
export class AppContextTools {
  public pendingDeletePaths: string[] = [];
  private ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
  }

  /**
   * 执行工具
   */
  async execute(toolCall: any): Promise<any> {
    // 设置应用上下文，用于Node执行时的权限检查
    toolExecutor.setAppContext(this.ctx.appId, this.ctx.manifest.name);
    try {
      return await toolExecutor.execute(toolCall);
    } finally {
      // 执行完成后清除上下文
      toolExecutor.clearAppContext();
    }
  }

  /**
   * 设置待删除路径
   */
  setPendingDelete(paths: string[]): void {
    this.pendingDeletePaths = paths;
    toolExecutor.setPendingDelete(paths);
  }

  /**
   * 执行删除
   */
  async executeDelete(): Promise<any> {
    return toolExecutor.executeDelete();
  }

  /**
   * 清空待删除
   */
  clearPendingDelete(): void {
    this.pendingDeletePaths = [];
    toolExecutor.clearPendingDelete();
  }
}

export default AppContext;
