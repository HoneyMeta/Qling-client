// QApp 模块统一导出

export { AppManifest, PLATFORMS, PERMISSIONS, getCurrentPlatform, isPlatformSupported, validateManifest } from './AppManifest';
export { AppContext, AppContextUI, AppContextAI, AppContextStorage, AppContextFS, AppContextSystem, AppContextTools } from './AppContext';
export { AppLoader, appLoader } from './AppLoader';
export type { QAppInstance } from './AppLoader';
export { QAppBridge } from './QAppBridge';
export type { QAppAPI } from './QAppBridge';

// 导入 AppContext 类型用于 QApp 接口
import type { AppContext as AppContextType } from './AppContext';

// 小应用类接口 - 用于定义小应用类
export interface QApp {
  onLoad?(ctx: AppContextType): Promise<void>;
  onShow?(): Promise<void>;
  onHide?(): Promise<void>;
  onUnload?(): Promise<void>;
  onReset?(): Promise<void>;
  onStart?(): Promise<void>;
  onUserInput?(message: string, selections?: unknown, attachments?: unknown[]): Promise<{ message: string; action: unknown | null }>;
}
