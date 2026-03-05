// QApp API 桥接层 - 为自定义 HTML 应用提供统一的 API
// 迁移自: ai-desktop-assistant/src/core/qapp-bridge.js

import type { QAppManifest } from '../types';
import { AppContext } from './AppContext';

/**
 * QApp API 接口定义
 */
export interface QAppAPI {
  ai: {
    chat: (message: string, onChunk?: (chunk: string, fullText: string) => void, signal?: AbortSignal) => Promise<any>;
    clearHistory: () => void;
  };
  storage: {
    get: <T = any>(key: string, defaultValue?: T) => T | null;
    set: (key: string, value: any) => void;
    remove: (key: string) => void;
    clear: () => void;
  };
  nav: {
    back: () => void;
    alert: (title: string, message: string) => void;
    confirm: (message: string) => boolean;
  };
  fs: {
    getDrives: () => Promise<any[]>;
    readDir: (path: string) => Promise<any>;
    readFile: (path: string) => Promise<any>;
    getFolderSize: (path: string) => Promise<any>;
    delete: (path: string) => Promise<any>;
  };
  system: {
    openFolder: (path: string) => Promise<any>;
    openProgram: (path: string) => Promise<any>;
    exec: (command: string) => Promise<any>;
  };
  node: {
    execute: (code: string, timeout?: number) => Promise<{
      success: boolean;
      result?: any;
      error?: string;
      logs: string[];
      executionTime: number;
    }>;
  };
  info: {
    id: string;
    name: string;
  };
}

/**
 * QApp 桥接类
 */
export class QAppBridge {
  private appId: string;
  private manifest: QAppManifest;
  private ctx: AppContext;

  constructor(appId: string, manifest: QAppManifest, ctx: AppContext) {
    this.appId = appId;
    this.manifest = manifest;
    this.ctx = ctx;
  }

  /**
   * 创建 QApp API 对象
   */
  createAPI(): QAppAPI {
    const self = this;

    return {
      // AI 对话
      ai: {
        async chat(message: string, onChunk?: (chunk: string, fullText: string) => void, signal?: AbortSignal) {
          return self.ctx.ai.stream(message, onChunk, signal);
        },
        clearHistory() {
          self.ctx.ai.clearHistory();
        }
      },

      // 本地存储（应用独立）
      storage: {
        get<T = any>(key: string, defaultValue?: T): T | null {
          return self.ctx.storage.get(key, defaultValue ?? null);
        },
        set(key: string, value: any) {
          self.ctx.storage.set(key, value);
        },
        remove(key: string) {
          self.ctx.storage.remove(key);
        },
        clear() {
          self.ctx.storage.clear();
        }
      },

      // 导航
      nav: {
        back() {
          // 在 React 中需要通过路由或状态管理实现
          window.history.back();
        },
        alert(title: string, message: string) {
          window.alert(`${title}\n${message}`);
        },
        confirm(message: string) {
          return window.confirm(message);
        }
      },

      // 文件系统
      fs: {
        async getDrives() {
          return self.ctx.fs.getDrives();
        },
        async readDir(path: string) {
          return self.ctx.fs.readDir(path);
        },
        async readFile(path: string) {
          return window.electronAPI.readFile(path);
        },
        async getFolderSize(path: string) {
          return self.ctx.fs.getFolderSize(path);
        },
        async delete(path: string) {
          return self.ctx.fs.delete(path);
        }
      },

      // 系统操作
      system: {
        async openFolder(path: string) {
          return self.ctx.system.openFolder(path);
        },
        async openProgram(path: string) {
          return self.ctx.system.openProgram(path);
        },
        async exec(_command: string) {
          // 在安全环境中，这个功能可能需要限制
          throw new Error('exec 功能已禁用');
        }
      },

      // Node.js 执行
      node: {
        async execute(code: string, timeout?: number) {
          return window.electronAPI.nodeExecute({
            appId: self.appId,
            appName: self.manifest.name,
            code,
            timeout
          });
        }
      },

      // 应用信息
      info: {
        id: self.appId,
        name: self.manifest.name
      }
    };
  }
}

export default QAppBridge;
