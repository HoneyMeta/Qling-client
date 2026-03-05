// 应用状态 Context
// 管理应用列表、当前应用、用户状态等

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { QAppManifest } from '../types';
import { appLoader } from '../qapp';
import { qlingAuth } from '../services';

/**
 * 应用数据
 */
interface AppData {
  order: string[];      // 应用排序
  pinned: string[];     // 置顶的应用
  installed: string[];  // 已安装的第三方应用
}

/**
 * 应用状态
 */
interface AppState {
  apps: QAppManifest[];
  currentAppId: string | null;
  isLoading: boolean;
  appData: AppData;
}

/**
 * 应用 Context 值
 */
interface AppContextValue extends AppState {
  loadApps: () => Promise<void>;
  startApp: (appId: string) => void;
  initializeApp: (appId: string, chatMessages: HTMLElement, controlsArea: HTMLElement | null) => Promise<void>;
  closeApp: () => Promise<void>;
  togglePin: (appId: string) => void;
  reorderApps: (fromIndex: number, toIndex: number) => void;
  getSortedApps: () => QAppManifest[];
  deleteApp: (appId: string) => Promise<void>;
  syncPublishedAppsStatus: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'qapps-data';

/**
 * 加载应用数据
 */
function loadAppData(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('加载应用数据失败:', e);
  }
  return {
    order: [],
    pinned: [],
    installed: []
  };
}

/**
 * 保存应用数据
 */
function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/**
 * AppProvider 组件
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const [apps, setApps] = useState<QAppManifest[]>([]);
  const [currentAppId, setCurrentAppId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [appData, setAppData] = useState<AppData>(loadAppData);

  // 加载应用列表
  const loadApps = useCallback(async () => {
    setIsLoading(true);
    try {
      const manifests = await appLoader.scanApps();
      setApps(manifests);
    } catch (e) {
      console.error('加载应用列表失败:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 启动应用（只设置 ID，实际初始化在 ChatArea 中进行）
  const startApp = useCallback((appId: string) => {
    setCurrentAppId(appId);
  }, []);

  // 初始化应用（在 ChatArea 渲染后调用）
  const initializeApp = useCallback(async (appId: string, chatMessages: HTMLElement, controlsArea: HTMLElement | null) => {
    setIsLoading(true);
    try {
      await appLoader.startApp(appId, chatMessages, controlsArea);
    } catch (e) {
      console.error('初始化应用失败:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 关闭当前应用
  const closeApp = useCallback(async () => {
    await appLoader.unloadCurrentApp();
    setCurrentAppId(null);
  }, []);

  // 切换置顶
  const togglePin = useCallback((appId: string) => {
    setAppData(prev => {
      const newPinned = prev.pinned.includes(appId)
        ? prev.pinned.filter(id => id !== appId)
        : [...prev.pinned, appId];
      const newData = { ...prev, pinned: newPinned };
      saveAppData(newData);
      return newData;
    });
  }, []);

  // 重新排序
  const reorderApps = useCallback((fromIndex: number, toIndex: number) => {
    setAppData(prev => {
      const sortedApps = getSortedAppsInternal(apps, prev);
      const newOrder = sortedApps.map(app => app.id);
      const [removed] = newOrder.splice(fromIndex, 1);
      newOrder.splice(toIndex, 0, removed);
      const newData = { ...prev, order: newOrder };
      saveAppData(newData);
      return newData;
    });
  }, [apps]);

  // 获取排序后的应用列表（内部函数）
  const getSortedAppsInternal = (appList: QAppManifest[], data: AppData): QAppManifest[] => {
    const sorted = [...appList].sort((a, b) => {
      // 置顶的排前面
      const aPinned = data.pinned.includes(a.id);
      const bPinned = data.pinned.includes(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;

      // 按自定义顺序
      const orderA = data.order.indexOf(a.id);
      const orderB = data.order.indexOf(b.id);

      if (orderA === -1 && orderB === -1) return 0;
      if (orderA === -1) return 1;
      if (orderB === -1) return -1;

      return orderA - orderB;
    });
    return sorted;
  };

  // 获取排序后的应用列表
  const getSortedApps = useCallback(() => {
    return getSortedAppsInternal(apps, appData);
  }, [apps, appData]);

  // 删除应用
  const deleteApp = useCallback(async (appId: string) => {
    try {
      // 从 custom-apps 中删除
      const customAppsJson = localStorage.getItem('custom-apps');
      if (customAppsJson) {
        const customApps = JSON.parse(customAppsJson);
        const filteredApps = customApps.filter((app: any) => app.id !== appId);
        localStorage.setItem('custom-apps', JSON.stringify(filteredApps));
      }

      // 从 appData 中移除相关数据
      setAppData(prev => {
        const newData = {
          order: prev.order.filter(id => id !== appId),
          pinned: prev.pinned.filter(id => id !== appId),
          installed: prev.installed.filter(id => id !== appId)
        };
        saveAppData(newData);
        return newData;
      });

      // 从 appLoader 的注册表中移除
      appLoader.registeredApps.delete(appId);

      // 重新加载应用列表
      await loadApps();
    } catch (e) {
      console.error('删除应用失败:', e);
      throw e;
    }
  }, [loadApps]);

  // 同步已发布应用的状态
  const syncPublishedAppsStatus = useCallback(async () => {
    try {
      // 检查是否登录
      if (!qlingAuth.isLoggedIn()) {
        return;
      }

      // 获取本地自定义应用
      const customAppsJson = localStorage.getItem('custom-apps');
      if (!customAppsJson) {
        return;
      }

      const customApps = JSON.parse(customAppsJson);

      // 找出所有已发布的应用（有 publishedStoreId 的）
      const publishedApps = customApps.filter((app: any) => app.publishedStoreId);

      if (publishedApps.length === 0) {
        return;
      }

      // 从后端获取开发者的应用列表
      const result = await qlingAuth.getDeveloperQApps();

      if (!result.success || !result.data) {
        console.warn('获取开发者应用列表失败:', result.message);
        return;
      }

      // 更新本地状态
      let hasChanges = false;
      const serverAppsMap = new Map<string, { id: string; status?: string; rejectReason?: string; version?: string }>(
        result.data.map((app: any) => [app.id, app])
      );

      customApps.forEach((localApp: any) => {
        if (localApp.publishedStoreId) {
          const serverApp = serverAppsMap.get(localApp.publishedStoreId);
          if (serverApp) {
            // 检查状态是否有变化
            if (localApp.publishStatus !== serverApp.status) {
              localApp.publishStatus = serverApp.status;
              hasChanges = true;
            }

            // 更新拒绝原因
            if (serverApp.rejectReason !== undefined) {
              localApp.rejectReason = serverApp.rejectReason;
              hasChanges = true;
            }

            // 更新版本信息
            if (serverApp.version && localApp.publishedVersion !== serverApp.version) {
              localApp.publishedVersion = serverApp.version;
              hasChanges = true;
            }
          }
        }
      });

      // 如果有变化，保存并重新加载应用列表
      if (hasChanges) {
        localStorage.setItem('custom-apps', JSON.stringify(customApps));
        await loadApps();
        console.log('已同步应用状态');
      }
    } catch (e) {
      console.error('同步应用状态失败:', e);
    }
  }, [loadApps]);

  // 初始化时加载应用
  useEffect(() => {
    loadApps();
  }, [loadApps]);

  // 定期同步已发布应用的状态（每30秒）
  useEffect(() => {
    // 立即执行一次同步
    syncPublishedAppsStatus();

    // 设置定时器，每30秒同步一次
    const interval = setInterval(() => {
      syncPublishedAppsStatus();
    }, 30000);

    // 清理定时器
    return () => clearInterval(interval);
  }, [syncPublishedAppsStatus]);

  const value: AppContextValue = {
    apps,
    currentAppId,
    isLoading,
    appData,
    loadApps,
    startApp,
    initializeApp,
    closeApp,
    togglePin,
    reorderApps,
    getSortedApps,
    deleteApp,
    syncPublishedAppsStatus
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

/**
 * 使用应用 Context
 */
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

export default AppContext;
