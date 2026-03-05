// QApps 统一导出和注册

import { appLoader } from '../qapp';
import { AIChatApp, AIChatManifest } from './ai-chat';
import { DiskCleanerApp, DiskCleanerManifest } from './disk-cleaner';
import { MemoryCleanerApp, MemoryCleanerManifest } from './memory-cleaner';
import { RegistryCleanerApp, RegistryCleanerManifest } from './registry-cleaner';
import { DesktopOrganizerApp, DesktopOrganizerManifest } from './desktop-organizer';

/**
 * 注册所有内置应用
 */
export function registerBuiltinApps(): void {
  // AI 聊天
  appLoader.registerApp('ai-chat', AIChatManifest, AIChatApp);

  // 磁盘清理
  appLoader.registerApp('disk-cleaner', DiskCleanerManifest, DiskCleanerApp);

  // 内存优化
  appLoader.registerApp('memory-cleaner', MemoryCleanerManifest, MemoryCleanerApp);

  // 注册表清理 (仅 Windows)
  appLoader.registerApp('registry-cleaner', RegistryCleanerManifest, RegistryCleanerApp);

  // 桌面整理
  appLoader.registerApp('desktop-organizer', DesktopOrganizerManifest, DesktopOrganizerApp);

  console.log('内置应用注册完成');
}

export { AIChatApp, AIChatManifest };
export { DiskCleanerApp, DiskCleanerManifest };
export { MemoryCleanerApp, MemoryCleanerManifest };
export { RegistryCleanerApp, RegistryCleanerManifest };
export { DesktopOrganizerApp, DesktopOrganizerManifest };
