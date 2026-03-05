/// <reference types="vite/client" />

interface Window {
  electronAPI: {
    // AI Service
    aiIsProviderSupported: (providerId: string) => Promise<boolean>;
    aiGetSupportedProviders: () => Promise<string[]>;
    aiChatStreamStart: (requestId: string, options: any) => Promise<{ success: boolean; requestId?: string; error?: string }>;
    aiChatStreamAbort: (requestId: string) => Promise<{ success: boolean; error?: string }>;
    // Qling 专用
    qlingChatStreamStart: (requestId: string, options: any) => Promise<{ success: boolean; requestId?: string; error?: string }>;
    onAiChatStreamChunk: (callback: (requestId: string, chunk: any) => void) => () => void;
    onAiChatStreamEnd: (callback: (requestId: string) => void) => () => void;
    aiChat: (options: any) => Promise<{ success: boolean; content?: string; reasoning?: string; error?: string }>;
    
    // File System
    getDrives: () => Promise<any[]>;
    readDirectory: (path: string) => Promise<{ success: boolean; items: any[]; error?: string }>;
    calculateFolderSize: (path: string) => Promise<{ path: string; size: number; truncated: boolean; error?: string }>;
    deletePath: (path: string) => Promise<{ success: boolean; error?: string }>;
    deletePaths: (paths: string[]) => Promise<any[]>;
    getFolderInfo: (path: string) => Promise<{ success: boolean; totalSize: number; fileCount: number; folderCount: number; subFolders: string[]; error?: string }>;
    
    // File I/O
    getTempPath: () => Promise<string>;
    ensureDir: (path: string) => Promise<{ success: boolean; error?: string }>;
    writeFile: (filePath: string, content: string) => Promise<{ success: boolean; error?: string }>;
    readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>;
    cleanTempFolderExcept: (folderPath: string, exceptFileName: string) => Promise<{ success: boolean; deleted: number }>;
    
    // System
    openProgram: (path: string) => Promise<{ success: boolean; error?: string }>;
    openFolder: (path: string) => Promise<{ success: boolean; error?: string }>;
    openPath: (path: string) => Promise<{ success: boolean; error?: string }>;
    openWithDialog: (path: string) => Promise<{ success: boolean; error?: string }>;
    
    // Window Control
    minimize: () => void;
    maximize: () => void;
    close: () => void;
    
    // Settings Window
    openSettingsWindow: () => void;
    minimizeWindow: () => void;
    maximizeWindow: () => void;
    closeWindow: () => void;
    
    // Mini Window
    hideMiniWindow: () => void;
    openMainWindow: () => void;
    resizeMiniWindow: (width: number, height: number) => void;
    
    // Shortcuts
    getShortcut: () => Promise<string>;
    setShortcut: (shortcut: string) => Promise<boolean>;
    getScreenshotShortcut: () => Promise<string>;
    setScreenshotShortcut: (shortcut: string) => Promise<boolean>;
    
    // Screenshot
    startScreenshot: () => void;
    screenshotCancel: () => void;
    screenshotSave: (imageData: string) => void;
    screenshotCopy: (imageData: string) => void;
    screenshotAnalyze: (imageData: string) => void;
    
    onScreenshotImage: (callback: (data: string) => void) => void;
    onScreenshotToAnalyze: (callback: (data: string) => void) => void;
    
    // Events
    onReloadConfig: (callback: () => void) => void;
    
    // I18n
    getDefaultLanguage: () => Promise<string>;
    getLanguage: () => Promise<string>;
    setLanguage: (lang: string) => Promise<boolean>;
    
    // Platform
    getPlatform: () => Promise<string>;
    
    // System Stats
    getSystemStats: () => Promise<any>;
    getSystemInfo: () => Promise<{ cpu: number; memory: { used: number; total: number; percent: number } }>;
    getCpuUsage: () => Promise<{ usage: number; speed: number }>;
    getDiskUsage: () => Promise<any>;
    getNetworkStats: () => Promise<any>;
    getNetworkSpeed: () => Promise<any>;
    getDiskIO: () => Promise<any>;
    getGpuInfo: () => Promise<any>;
    
    // Registry
    getRegistryKeys: (rootKey: string, subPath: string) => Promise<any>;
    deleteRegistryKey: (keyPath: string) => Promise<{ success: boolean; error?: string }>;
    getCleanableRegistryLocations: () => Promise<any>;
    
    // Process
    getProcesses: () => Promise<{ success: boolean; processes: any[]; error?: string }>;
    killProcess: (pid: number) => Promise<{ success: boolean; error?: string }>;
    killProcesses: (pids: number[]) => Promise<any[]>;

    // Apps
    scanInstalledApps: () => Promise<{ success: boolean; apps: any[]; error?: string }>;
    getAppIcon: (appPath: string) => Promise<string>;
    launchApp: (appPath: string) => Promise<{ success: boolean; error?: string }>;
    
    // Memory
    getMemoryDetails: () => Promise<any>;

    // Scan
    scanLargeFiles: (driveLetter: string, minSizeMB: number) => Promise<any[]>;
    scanTempFiles: () => Promise<any[]>;
    getRecycleBinSize: () => Promise<number>;
    emptyRecycleBin: () => Promise<{ success: boolean; error?: string }>;

    // Auto Start
    setAutoStart: (enabled: boolean) => Promise<boolean>;
    getAutoStart: () => Promise<boolean>;

    // Updates
    checkForUpdates: () => Promise<any>;

    // Node.js 执行 API
    nodeExecute: (options: {
      appId: string;
      appName: string;
      code: string;
      timeout?: number;
    }) => Promise<{
      success: boolean;
      result?: any;
      error?: string;
      permissionDenied?: boolean;
      deniedPermission?: {
        id: string;
        name: string;
        description: string;
      };
      logs: string[];
      executionTime: number;
    }>;
    nodeCheckPermissions: (code: string) => Promise<{
      requiresConfirmation: boolean;
      permissions: Array<{
        id: string;
        name: string;
        description: string;
        level: 'safe' | 'moderate' | 'dangerous';
      }>;
    }>;
    nodeGetPermissions: () => Promise<Array<{
      id: string;
      name: string;
      description: string;
      level: 'safe' | 'moderate' | 'dangerous';
      patterns: string[];
    }>>;
    nodeGetOfficialPermissions: (appId: string) => Promise<string[]>;
    nodeHasPermission: (appId: string, permissionId: string) => Promise<boolean>;
    nodeGetAppPermissions: (appId: string) => Promise<Array<{
      appId: string;
      permissionId: string;
      granted: boolean;
      grantedAt: number;
      remembered: boolean;
    }>>;
    nodeRevokePermissions: (appId: string) => Promise<void>;
    nodeIsOfficialApp: (appId: string) => Promise<boolean>;

    // 权限请求弹窗 API
    onPermissionRequest: (callback: (data: {
      requestId: string;
      appId: string;
      appName: string;
      permissions: Array<{
        id: string;
        name: string;
        description: string;
        level: 'safe' | 'moderate' | 'dangerous';
      }>;
    }) => void) => () => void;
    getPermissionRequestData: () => Promise<{
      requestId: string;
      appId: string;
      appName: string;
      permissions: Array<{
        id: string;
        name: string;
        description: string;
        level: 'safe' | 'moderate' | 'dangerous';
      }>;
    } | null>;
    respondPermissionRequest: (requestId: string, response: 'allow_remember' | 'allow_once' | 'deny') => void;
  }
}
