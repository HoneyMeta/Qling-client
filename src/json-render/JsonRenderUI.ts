import { createRoot, type Root } from 'react-dom/client';
import { createElement } from 'react';
import { Renderer, DataProvider, ActionProvider, VisibilityProvider, ValidationProvider } from '@json-render/react';
import type { UITree } from '@json-render/core';
import { registry } from './registry';

/**
 * json-render UI 渲染器
 * 用于在非 React 环境中渲染 json-render UITree
 */
export class JsonRenderUI {
  private root: Root | null = null;
  private container: HTMLElement;
  private actionHandlers: Record<string, (params: any) => void> = {};

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * 注册 action 处理器
   */
  registerActionHandler(actionName: string, handler: (params: any) => void): void {
    this.actionHandlers[actionName] = handler;
  }

  /**
   * 渲染 UITree
   */
  render(uiTree: UITree): void {
    // 清空容器
    this.container.innerHTML = '';

    // 创建 React root（如果还没有）
    if (!this.root) {
      this.root = createRoot(this.container);
    }

    // 渲染 json-render Renderer 组件，包裹所有必需的 providers
    this.root.render(
      createElement(
        DataProvider,
        {
          initialData: {},
          authState: { isSignedIn: false },
          onDataChange: (path: string, value: unknown) => {
            console.log('Data changed:', path, value);
          },
          children: null
        } as any,
        createElement(
          VisibilityProvider,
          { children: null } as any,
          createElement(
            ActionProvider,
            {
              handlers: this.actionHandlers,
              navigate: undefined,
              children: null
            } as any,
            createElement(
              ValidationProvider,
              {
                customFunctions: {},
                children: null
              } as any,
              createElement(Renderer, {
                tree: uiTree,
                registry: registry,
                loading: false
              })
            )
          )
        )
      )
    );

    // 监听 json-render 的 action 事件
    this.setupActionListener();
  }

  /**
   * 设置 action 事件监听器
   */
  private setupActionListener(): void {
    // 移除旧的监听器
    window.removeEventListener('json-render-action', this.handleAction);

    // 添加新的监听器
    window.addEventListener('json-render-action', this.handleAction);
  }

  /**
   * 处理 action 事件
   */
  private handleAction = (event: Event): void => {
    const customEvent = event as CustomEvent;
    const { action, element } = customEvent.detail;

    // 转发为 qapp-control-action 事件（保持与现有系统兼容）
    window.dispatchEvent(
      new CustomEvent('qapp-control-action', {
        detail: {
          type: 'button',
          value: action,
          element: element,
        },
      })
    );
  };

  /**
   * 清空渲染内容
   */
  clear(): void {
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
    this.container.innerHTML = '';
  }

  /**
   * 销毁渲染器
   */
  destroy(): void {
    this.clear();
    window.removeEventListener('json-render-action', this.handleAction);
  }
}
