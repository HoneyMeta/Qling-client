import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // ========== AI Service ==========
  aiIsProviderSupported: (providerId: string) => ipcRenderer.invoke('ai-is-provider-supported', providerId),
  aiGetSupportedProviders: () => ipcRenderer.invoke('ai-get-supported-providers'),
  aiChatStreamStart: (requestId: string, options: any) => ipcRenderer.invoke('ai-chat-stream-start', requestId, options),
  aiChatStreamAbort: (requestId: string) => ipcRenderer.invoke('ai-chat-stream-abort', requestId),
  // Qling 专用
  qlingChatStreamStart: (requestId: string, options: any) => ipcRenderer.invoke('qling-chat-stream-start', requestId, options),
  onAiChatStreamChunk: (callback: (requestId: string, chunk: any) => void) => {
    const handler = (_event: any, requestId: string, chunk: any) => callback(requestId, chunk);
    ipcRenderer.on('ai-chat-stream-chunk', handler);
    return () => ipcRenderer.removeListener('ai-chat-stream-chunk', handler);
  },
  onAiChatStreamEnd: (callback: (requestId: string) => void) => {
    const handler = (_event: any, requestId: string) => callback(requestId);
    ipcRenderer.on('ai-chat-stream-end', handler);
    return () => ipcRenderer.removeListener('ai-chat-stream-end', handler);
  },
  aiChat: (options: any) => ipcRenderer.invoke('ai-chat', options),
  
  // File System
  getDrives: () => ipcRenderer.invoke('get-drives'),
  readDirectory: (path: string) => ipcRenderer.invoke('read-directory', path),
  calculateFolderSize: (path: string) => ipcRenderer.invoke('calculate-folder-size', path),
  deletePath: (path: string) => ipcRenderer.invoke('delete-path', path),
  deletePaths: (paths: string[]) => ipcRenderer.invoke('delete-paths', paths),
  getFolderInfo: (path: string) => ipcRenderer.invoke('get-folder-info', path),
  
  // File I/O
  getTempPath: () => ipcRenderer.invoke('get-temp-path'),
  ensureDir: (path: string) => ipcRenderer.invoke('ensure-dir', path),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('write-file', filePath, content),
  readFile: (filePath: string) => ipcRenderer.invoke('read-file', filePath),
  cleanTempFolderExcept: (folderPath: string, exceptFileName: string) => ipcRenderer.invoke('clean-temp-folder-except', folderPath, exceptFileName),
  
  // System
  openProgram: (path: string) => ipcRenderer.invoke('open-program', path),
  openFolder: (path: string) => ipcRenderer.invoke('open-folder', path),
  openPath: (path: string) => ipcRenderer.invoke('open-path', path),
  openWithDialog: (path: string) => ipcRenderer.invoke('open-with-dialog', path),
  
  // Window Control
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),
  
  // Settings Window
  openSettingsWindow: () => ipcRenderer.send('open-settings-window'),
  minimizeWindow: () => ipcRenderer.send('settings-window-minimize'),
  maximizeWindow: () => ipcRenderer.send('settings-window-maximize'),
  closeWindow: () => ipcRenderer.send('settings-window-close'),
  
  // Mini Window
  hideMiniWindow: () => ipcRenderer.send('hide-mini-window'),
  openMainWindow: () => ipcRenderer.send('open-main-window'),
  resizeMiniWindow: (width: number, height: number) => ipcRenderer.send('resize-mini-window', width, height),
  
  // Shortcuts
  getShortcut: () => ipcRenderer.invoke('get-shortcut'),
  setShortcut: (shortcut: string) => ipcRenderer.invoke('set-shortcut', shortcut),
  getScreenshotShortcut: () => ipcRenderer.invoke('get-screenshot-shortcut'),
  setScreenshotShortcut: (shortcut: string) => ipcRenderer.invoke('set-screenshot-shortcut', shortcut),
  
  // Screenshot
  startScreenshot: () => ipcRenderer.send('start-screenshot'),
  screenshotCancel: () => ipcRenderer.send('screenshot-cancel'),
  screenshotSave: (imageData: string) => ipcRenderer.send('screenshot-save', imageData),
  screenshotCopy: (imageData: string) => ipcRenderer.send('screenshot-copy', imageData),
  screenshotAnalyze: (imageData: string) => ipcRenderer.send('screenshot-analyze', imageData),
  
  onScreenshotImage: (callback: (data: string) => void) => ipcRenderer.on('screenshot-image', (_event, data) => callback(data)),
  onScreenshotToAnalyze: (callback: (data: string) => void) => ipcRenderer.on('screenshot-to-analyze', (_event, data) => callback(data)),
  
  // Events
  onReloadConfig: (callback: () => void) => ipcRenderer.on('reload-config', () => callback()),
  
  // I18n
  getDefaultLanguage: () => ipcRenderer.invoke('get-default-language'),
  getLanguage: () => ipcRenderer.invoke('get-language'),
  setLanguage: (lang: string) => ipcRenderer.invoke('set-language', lang),
  
  // Platform
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  
  // System Stats
  getSystemStats: () => ipcRenderer.invoke('get-system-stats'),
  getCpuUsage: () => ipcRenderer.invoke('get-cpu-usage'),
  getDiskUsage: () => ipcRenderer.invoke('get-disk-usage'),
  getNetworkStats: () => ipcRenderer.invoke('get-network-stats'),
  getNetworkSpeed: () => ipcRenderer.invoke('get-network-speed'),
  getDiskIO: () => ipcRenderer.invoke('get-disk-io'),
  getGpuInfo: () => ipcRenderer.invoke('get-gpu-info'),
  
  // Registry
  getRegistryKeys: (rootKey: string, subPath: string) => ipcRenderer.invoke('get-registry-keys', rootKey, subPath),
  deleteRegistryKey: (keyPath: string) => ipcRenderer.invoke('delete-registry-key', keyPath),
  getCleanableRegistryLocations: () => ipcRenderer.invoke('get-cleanable-registry-locations'),
  
  // Process
  getProcesses: () => ipcRenderer.invoke('get-processes'),
  killProcess: (pid: number) => ipcRenderer.invoke('kill-process', pid),
  killProcesses: (pids: number[]) => ipcRenderer.invoke('kill-processes', pids),
  
  // Apps
  scanInstalledApps: () => ipcRenderer.invoke('scan-installed-apps'),
  getAppIcon: (appPath: string) => ipcRenderer.invoke('get-app-icon', appPath),
  launchApp: (appPath: string) => ipcRenderer.invoke('launch-app', appPath),
  
  // Memory
  getMemoryDetails: () => ipcRenderer.invoke('get-memory-details'),

  // Scan
  scanLargeFiles: (driveLetter: string, minSizeMB: number) => ipcRenderer.invoke('scan-large-files', driveLetter, minSizeMB),
  scanTempFiles: () => ipcRenderer.invoke('scan-temp-files'),
  getRecycleBinSize: () => ipcRenderer.invoke('get-recycle-bin-size'),
  emptyRecycleBin: () => ipcRenderer.invoke('empty-recycle-bin'),

  // ========== Node.js 执行 API ==========
  /**
   * 执行Node.js代码
   * @param options.appId - 应用ID
   * @param options.appName - 应用名称（用于权限弹窗显示）
   * @param options.code - 要执行的Node.js代码
   * @param options.timeout - 超时时间（毫秒），默认30000
   * @returns 执行结果，包含success、result、error、logs等字段
   */
  nodeExecute: (options: {
    appId: string;
    appName: string;
    code: string;
    timeout?: number;
  }) => ipcRenderer.invoke('node-execute', options),

  /**
   * 检查代码需要的权限（不执行代码）
   * @param code - 要检查的代码
   * @returns 权限检查结果
   */
  nodeCheckPermissions: (code: string) => ipcRenderer.invoke('node-check-permissions', code),

  /**
   * 获取所有权限定义
   */
  nodeGetPermissions: () => ipcRenderer.invoke('node-get-permissions'),

  /**
   * 获取官方应用的默认权限
   * @param appId - 应用ID
   */
  nodeGetOfficialPermissions: (appId: string) => ipcRenderer.invoke('node-get-official-permissions', appId),

  /**
   * 检查应用是否有某个权限
   * @param appId - 应用ID
   * @param permissionId - 权限ID
   */
  nodeHasPermission: (appId: string, permissionId: string) => ipcRenderer.invoke('node-has-permission', appId, permissionId),

  /**
   * 获取应用的所有已授权权限
   * @param appId - 应用ID
   */
  nodeGetAppPermissions: (appId: string) => ipcRenderer.invoke('node-get-app-permissions', appId),

  /**
   * 撤销应用的所有权限
   * @param appId - 应用ID
   */
  nodeRevokePermissions: (appId: string) => ipcRenderer.invoke('node-revoke-permissions', appId),

  /**
   * 检查是否为官方应用
   * @param appId - 应用ID
   */
  nodeIsOfficialApp: (appId: string) => ipcRenderer.invoke('node-is-official-app', appId),

  // ========== 权限请求弹窗 API ==========
  /**
   * 监听权限请求
   */
  onPermissionRequest: (callback: (data: any) => void) => {
    const handler = (_event: any, data: any) => callback(data);
    ipcRenderer.on('permission-request', handler);
    return () => ipcRenderer.removeListener('permission-request', handler);
  },

  /**
   * 获取权限请求数据（窗口打开时）
   */
  getPermissionRequestData: () => ipcRenderer.invoke('get-permission-request-data'),

  /**
   * 响应权限请求
   * @param requestId - 请求ID
   * @param response - 响应类型: 'allow_remember' | 'allow_once' | 'deny'
   */
  respondPermissionRequest: (requestId: string, response: string) =>
    ipcRenderer.send('respond-permission-request', requestId, response)
});
