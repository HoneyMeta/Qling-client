// 应用更新服务

import { qappAPI } from './QAppAPI';

/**
 * 比较两个版本号
 * @returns true 如果 available 版本比 current 版本新
 */
export function isNewerVersion(current: string, available: string): boolean {
  try {
    const currentParts = current.split('.').map(Number);
    const availableParts = available.split('.').map(Number);

    const [cMajor = 0, cMinor = 0, cPatch = 0] = currentParts;
    const [aMajor = 0, aMinor = 0, aPatch = 0] = availableParts;

    if (aMajor > cMajor) return true;
    if (aMajor === cMajor && aMinor > cMinor) return true;
    if (aMajor === cMajor && aMinor === cMinor && aPatch > cPatch) return true;
    return false;
  } catch (error) {
    console.error('Error comparing versions:', error);
    return false;
  }
}

/**
 * 应用更新信息
 */
export interface AppUpdateInfo {
  appId: string;
  currentVersion: string;
  availableVersion: string;
  hasUpdate: boolean;
  changelog?: string;
}

/**
 * 应用更新服务
 */
class AppUpdateService {
  private updateCache: Map<string, AppUpdateInfo> = new Map();
  private checkInterval: number | null = null;
  private listeners: Set<(updates: Map<string, AppUpdateInfo>) => void> = new Set();

  /**
   * 检查单个应用的更新
   */
  async checkAppUpdate(appId: string, currentVersion: string): Promise<AppUpdateInfo | null> {
    try {
      const details = await qappAPI.getQAppDetails(appId);

      if (!details) {
        return null;
      }

      const hasUpdate = isNewerVersion(currentVersion, details.version);

      const updateInfo: AppUpdateInfo = {
        appId,
        currentVersion,
        availableVersion: details.version,
        hasUpdate,
        changelog: details.changelog,
      };

      // 更新缓存
      this.updateCache.set(appId, updateInfo);

      return updateInfo;
    } catch (error) {
      console.error(`Error checking update for ${appId}:`, error);
      return null;
    }
  }

  /**
   * 批量检查多个应用的更新
   */
  async checkMultipleUpdates(apps: Array<{ id: string; version: string }>): Promise<Map<string, AppUpdateInfo>> {
    const promises = apps.map(app => this.checkAppUpdate(app.id, app.version));
    await Promise.all(promises);

    // 通知所有监听器
    this.notifyListeners();

    return this.updateCache;
  }

  /**
   * 获取应用的更新信息（从缓存）
   */
  getUpdateInfo(appId: string): AppUpdateInfo | null {
    return this.updateCache.get(appId) || null;
  }

  /**
   * 获取所有有更新的应用
   */
  getAppsWithUpdates(): AppUpdateInfo[] {
    return Array.from(this.updateCache.values()).filter(info => info.hasUpdate);
  }

  /**
   * 启动定期检查更新（每小时检查一次）
   */
  startPeriodicCheck(apps: Array<{ id: string; version: string }>, intervalMs: number = 3600000) {
    // 清除现有的定时器
    this.stopPeriodicCheck();

    // 立即检查一次
    this.checkMultipleUpdates(apps);

    // 设置定期检查
    this.checkInterval = window.setInterval(() => {
      this.checkMultipleUpdates(apps);
    }, intervalMs);
  }

  /**
   * 停止定期检查
   */
  stopPeriodicCheck() {
    if (this.checkInterval !== null) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * 添加更新监听器
   */
  addListener(listener: (updates: Map<string, AppUpdateInfo>) => void) {
    this.listeners.add(listener);
  }

  /**
   * 移除更新监听器
   */
  removeListener(listener: (updates: Map<string, AppUpdateInfo>) => void) {
    this.listeners.delete(listener);
  }

  /**
   * 通知所有监听器
   */
  private notifyListeners() {
    this.listeners.forEach(listener => {
      try {
        listener(this.updateCache);
      } catch (error) {
        console.error('Error notifying update listener:', error);
      }
    });
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.updateCache.clear();
    this.notifyListeners();
  }
}

// 导出单例实例
export const appUpdateService = new AppUpdateService();
export default appUpdateService;
