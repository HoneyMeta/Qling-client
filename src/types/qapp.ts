// 小应用相关类型定义

export type Platform = 'windows' | 'darwin' | 'linux' | 'macos';

export interface QAppManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author: string;
  entry?: string;
  platforms?: Platform[];
  i18n?: Record<string, {
    name?: string;
    description?: string;
  }>;
  permissions?: string[];
  config?: Record<string, unknown>;
  main?: string;
  customHtml?: boolean;
  noHistory?: boolean; // 禁用历史记录功能
  publishStatus?: string; // 发布状态：DRAFT, PENDING_REVIEW, APPROVED, REJECTED
}

export interface QAppData {
  order: string[];
  pinned: string[];
  installed: string[];
}

export interface QApp {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author: string;
  platforms: Platform[];
  isPinned: boolean;
  isOfficial: boolean;
  i18n?: Record<string, {
    name?: string;
    description?: string;
  }>;
}

export interface QAppContext {
  appId: string;
  manifest: QAppManifest;
  ui: QAppUIAPI;
  ai: QAppAIAPI;
  storage: QAppStorageAPI;
  fs: QAppFSAPI;
  system: QAppSystemAPI;
}

export interface QAppUIAPI {
  showMessage: (content: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  showLoading: (message?: string) => void;
  hideLoading: () => void;
  showConfirm: (title: string, message: string) => Promise<boolean>;
  showPrompt: (title: string, defaultValue?: string) => Promise<string | null>;
  renderMarkdown: (markdown: string) => string;
  renderControls: (controls: any[], container: HTMLElement, onAction: (value: string) => void) => void;
}

export interface QAppAIAPI {
  chat: (messages: any[], options?: any) => Promise<any>;
  chatStream: (messages: any[], onChunk: (chunk: string, fullText: string) => void, options?: any) => Promise<any>;
  getSystemPrompt: (agentType: string) => string;
}

export interface QAppStorageAPI {
  get: (key: string) => any;
  set: (key: string, value: any) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export interface QAppFSAPI {
  readDirectory: (path: string) => Promise<any[]>;
  getFolderInfo: (path: string) => Promise<any>;
  deletePath: (path: string) => Promise<boolean>;
  deletePaths: (paths: string[]) => Promise<any[]>;
}

export interface QAppSystemAPI {
  openFolder: (path: string) => Promise<void>;
  openProgram: (path: string) => Promise<void>;
  openPath: (path: string) => Promise<void>;
  getPlatform: () => Platform;
  getSystemStats: () => Promise<any>;
}

// 平台信息
export interface PlatformInfo {
  id: Platform;
  name: string;
  // icon 字段保留用于向后兼容，但建议使用 PlatformIcon 组件
  icon?: string;
}

export const PLATFORMS: Record<Platform, PlatformInfo> = {
  windows: { id: 'windows', name: 'Windows' },
  darwin: { id: 'darwin', name: 'macOS' },
  linux: { id: 'linux', name: 'Linux' },
  macos: { id: 'macos', name: 'macOS' },
};
