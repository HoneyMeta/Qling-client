/**
 * 权限管理器 - 管理Q应用的Node执行权限
 *
 * 权限分级：
 * - safe: 安全操作，无需确认（读取系统信息、数学计算等）
 * - moderate: 中等风险，首次需确认（读取文件、网络请求等）
 * - dangerous: 高风险，每次需确认（删除文件、执行命令、修改注册表等）
 */

import { BrowserWindow, ipcMain } from 'electron';
import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

// 权限类型定义
export type PermissionLevel = 'safe' | 'moderate' | 'dangerous';

export interface Permission {
  id: string;
  name: string;
  description: string;
  level: PermissionLevel;
  // 匹配的Node模块或API模式
  patterns: string[];
}

// 所有权限定义
export const PERMISSIONS: Permission[] = [
  // 安全权限 - 无需确认
  {
    id: 'os_info',
    name: '系统信息',
    description: '读取操作系统基本信息（CPU、内存、平台等）',
    level: 'safe',
    patterns: ['os.cpus', 'os.totalmem', 'os.freemem', 'os.platform', 'os.arch', 'os.hostname', 'os.type', 'os.release', 'os.uptime', 'os.homedir', 'os.tmpdir', 'os.networkInterfaces']
  },
  {
    id: 'path_ops',
    name: '路径操作',
    description: '路径字符串处理',
    level: 'safe',
    patterns: ['path.join', 'path.resolve', 'path.dirname', 'path.basename', 'path.extname', 'path.parse', 'path.format', 'path.normalize', 'path.isAbsolute', 'path.relative', 'path.sep', 'path.delimiter']
  },
  {
    id: 'util_ops',
    name: '工具函数',
    description: '通用工具函数',
    level: 'safe',
    patterns: ['util.format', 'util.inspect', 'util.promisify', 'util.types']
  },
  {
    id: 'crypto_hash',
    name: '加密哈希',
    description: '计算哈希值',
    level: 'safe',
    patterns: ['crypto.createHash', 'crypto.randomBytes', 'crypto.randomUUID']
  },
  {
    id: 'buffer_ops',
    name: 'Buffer操作',
    description: 'Buffer数据处理',
    level: 'safe',
    patterns: ['Buffer.from', 'Buffer.alloc', 'Buffer.concat', 'Buffer.isBuffer']
  },

  // 中等权限 - 首次需确认
  {
    id: 'fs_read',
    name: '读取文件',
    description: '读取文件和目录内容',
    level: 'moderate',
    patterns: ['fs.readFile', 'fs.readFileSync', 'fs.readdir', 'fs.readdirSync', 'fs.stat', 'fs.statSync', 'fs.lstat', 'fs.lstatSync', 'fs.exists', 'fs.existsSync', 'fs.access', 'fs.accessSync', 'fs.createReadStream']
  },
  {
    id: 'fs_write',
    name: '写入文件',
    description: '创建和写入文件',
    level: 'moderate',
    patterns: ['fs.writeFile', 'fs.writeFileSync', 'fs.appendFile', 'fs.appendFileSync', 'fs.createWriteStream', 'fs.mkdir', 'fs.mkdirSync']
  },
  {
    id: 'net_request',
    name: '网络请求',
    description: '发送HTTP/HTTPS请求',
    level: 'moderate',
    patterns: ['http.request', 'http.get', 'https.request', 'https.get', 'fetch']
  },
  {
    id: 'dns_lookup',
    name: 'DNS查询',
    description: '域名解析',
    level: 'moderate',
    patterns: ['dns.lookup', 'dns.resolve', 'dns.resolve4', 'dns.resolve6']
  },

  // 危险权限 - 每次需确认
  {
    id: 'fs_delete',
    name: '删除文件',
    description: '删除文件和目录',
    level: 'dangerous',
    patterns: ['fs.unlink', 'fs.unlinkSync', 'fs.rmdir', 'fs.rmdirSync', 'fs.rm', 'fs.rmSync']
  },
  {
    id: 'child_process',
    name: '执行命令',
    description: '执行系统命令和外部程序',
    level: 'dangerous',
    patterns: ['child_process.exec', 'child_process.execSync', 'child_process.execFile', 'child_process.execFileSync', 'child_process.spawn', 'child_process.spawnSync', 'child_process.fork']
  },
  {
    id: 'process_control',
    name: '进程控制',
    description: '控制进程（终止、信号等）',
    level: 'dangerous',
    patterns: ['process.kill', 'process.exit']
  },
  {
    id: 'registry',
    name: '注册表操作',
    description: '读写Windows注册表',
    level: 'dangerous',
    patterns: ['registry.read', 'registry.write', 'registry.delete', 'reg ']
  },
  {
    id: 'env_modify',
    name: '环境变量',
    description: '修改环境变量',
    level: 'dangerous',
    patterns: ['process.env.']
  }
];

// 官方应用默认权限配置
export const OFFICIAL_APP_PERMISSIONS: Record<string, string[]> = {
  'disk-cleaner': ['os_info', 'path_ops', 'fs_read', 'fs_write', 'fs_delete', 'child_process'],
  'memory-cleaner': ['os_info', 'path_ops', 'fs_read', 'child_process', 'process_control'],
  'registry-cleaner': ['os_info', 'path_ops', 'fs_read', 'child_process', 'registry'],
  'app-launcher': ['os_info', 'path_ops', 'fs_read', 'child_process'],
  'ai-chat': ['os_info', 'path_ops', 'fs_read', 'fs_write', 'net_request', 'crypto_hash']
};

// 用户授权记录
interface PermissionGrant {
  appId: string;
  permissionId: string;
  granted: boolean;
  grantedAt: number;
  // 是否记住选择
  remembered: boolean;
}

// 权限请求数据
interface PermissionRequestData {
  requestId: string;
  appId: string;
  appName: string;
  permission: Permission;
  codeSnippet: string;
  canRemember: boolean;
}

// 待处理的权限请求
const pendingRequests = new Map<string, {
  resolve: (result: { allowed: boolean; remembered: boolean }) => void;
  data: PermissionRequestData;
}>();

// 当前权限请求窗口
let permissionWindow: BrowserWindow | null = null;
let currentRequestData: PermissionRequestData | null = null;

class PermissionManager {
  private grants: Map<string, PermissionGrant> = new Map();
  private settingsPath: string;

  constructor() {
    this.settingsPath = path.join(app.getPath('userData'), 'permissions.json');
    this.loadGrants();
  }

  /**
   * 加载已保存的权限授权
   */
  private loadGrants(): void {
    try {
      if (fs.existsSync(this.settingsPath)) {
        const data = fs.readFileSync(this.settingsPath, 'utf-8');
        const grants = JSON.parse(data) as PermissionGrant[];
        grants.forEach(grant => {
          const key = `${grant.appId}:${grant.permissionId}`;
          this.grants.set(key, grant);
        });
      }
    } catch (e) {
      console.error('Failed to load permission grants:', e);
    }
  }

  /**
   * 保存权限授权
   */
  private saveGrants(): void {
    try {
      const grants = Array.from(this.grants.values()).filter(g => g.remembered);
      fs.writeFileSync(this.settingsPath, JSON.stringify(grants, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save permission grants:', e);
    }
  }

  /**
   * 检查是否为官方应用
   */
  isOfficialApp(appId: string): boolean {
    return appId in OFFICIAL_APP_PERMISSIONS;
  }

  /**
   * 获取官方应用的默认权限
   */
  getOfficialAppPermissions(appId: string): string[] {
    return OFFICIAL_APP_PERMISSIONS[appId] || [];
  }

  /**
   * 根据API调用匹配权限
   */
  matchPermission(apiCall: string): Permission | null {
    for (const perm of PERMISSIONS) {
      for (const pattern of perm.patterns) {
        if (apiCall.includes(pattern)) {
          return perm;
        }
      }
    }
    return null;
  }

  /**
   * 检查应用是否有某个权限
   */
  hasPermission(appId: string, permissionId: string): boolean {
    // 官方应用检查默认权限
    if (this.isOfficialApp(appId)) {
      const defaultPerms = this.getOfficialAppPermissions(appId);
      if (defaultPerms.includes(permissionId)) {
        return true;
      }
    }

    // 检查用户授权
    const key = `${appId}:${permissionId}`;
    const grant = this.grants.get(key);
    return grant?.granted === true;
  }

  /**
   * 检查API调用是否被允许
   */
  async checkApiPermission(
    appId: string,
    appName: string,
    apiCall: string,
    codeSnippet: string,
    parentWindow?: BrowserWindow
  ): Promise<{ allowed: boolean; permission?: Permission }> {
    const permission = this.matchPermission(apiCall);

    // 未匹配到任何权限，默认允许（可能是安全的内置操作）
    if (!permission) {
      return { allowed: true };
    }

    // 安全级别直接允许
    if (permission.level === 'safe') {
      return { allowed: true, permission };
    }

    // 检查是否已有权限
    if (this.hasPermission(appId, permission.id)) {
      // 危险权限每次都需要确认（除非是官方应用的默认权限）
      if (permission.level === 'dangerous' && !this.isOfficialApp(appId)) {
        // 非官方应用的危险操作，每次确认
        return await this.requestPermission(appId, appName, permission, codeSnippet, parentWindow, false);
      }
      return { allowed: true, permission };
    }

    // 请求用户授权
    return await this.requestPermission(appId, appName, permission, codeSnippet, parentWindow, true);
  }

  /**
   * 请求用户授权
   */
  async requestPermission(
    appId: string,
    appName: string,
    permission: Permission,
    codeSnippet: string,
    parentWindow?: BrowserWindow,
    canRemember: boolean = true
  ): Promise<{ allowed: boolean; permission: Permission }> {
    const requestId = `perm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const requestData: PermissionRequestData = {
      requestId,
      appId,
      appName,
      permission,
      codeSnippet,
      canRemember
    };

    // 创建Promise等待用户响应
    const resultPromise = new Promise<{ allowed: boolean; remembered: boolean }>((resolve) => {
      pendingRequests.set(requestId, { resolve, data: requestData });
    });

    // 创建权限请求窗口
    await this.showPermissionWindow(requestData, parentWindow);

    // 等待用户响应
    const result = await resultPromise;

    // 保存授权记录
    if (result.remembered) {
      const key = `${appId}:${permission.id}`;
      this.grants.set(key, {
        appId,
        permissionId: permission.id,
        granted: result.allowed,
        grantedAt: Date.now(),
        remembered: true
      });
      this.saveGrants();
    }

    return { allowed: result.allowed, permission };
  }

  /**
   * 显示权限请求窗口
   */
  private async showPermissionWindow(
    requestData: PermissionRequestData,
    parentWindow?: BrowserWindow
  ): Promise<void> {
    // 如果已有窗口，关闭它
    if (permissionWindow && !permissionWindow.isDestroyed()) {
      permissionWindow.close();
    }

    currentRequestData = requestData;

    const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
    const MAIN_DIST = path.join(process.env.DIST || path.join(__dirname, '../dist'), 'index.html');
    const PRELOAD_PATH = path.join(__dirname, 'preload.js');

    // 获取父窗口位置，居中显示
    let x: number | undefined;
    let y: number | undefined;
    const width = 500;
    const height = 480;

    if (parentWindow && !parentWindow.isDestroyed()) {
      const [parentX, parentY] = parentWindow.getPosition();
      const [parentWidth, parentHeight] = parentWindow.getSize();
      x = Math.round(parentX + (parentWidth - width) / 2);
      y = Math.round(parentY + (parentHeight - height) / 2);
    }

    permissionWindow = new BrowserWindow({
      width,
      height,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      minimizable: false,
      maximizable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      parent: parentWindow || undefined,
      modal: true,
      webPreferences: {
        preload: PRELOAD_PATH,
        contextIsolation: true,
        nodeIntegration: false
      }
    });

    // 加载权限请求页面
    if (VITE_DEV_SERVER_URL) {
      permissionWindow.loadURL(VITE_DEV_SERVER_URL + '#/permission');
    } else {
      permissionWindow.loadURL(`file://${MAIN_DIST}#/permission`);
    }

    // 窗口关闭时，如果请求还在等待，则拒绝
    permissionWindow.on('closed', () => {
      permissionWindow = null;
      if (currentRequestData) {
        const pending = pendingRequests.get(currentRequestData.requestId);
        if (pending) {
          pending.resolve({ allowed: false, remembered: false });
          pendingRequests.delete(currentRequestData.requestId);
        }
        currentRequestData = null;
      }
    });
  }

  /**
   * 处理权限响应
   */
  handlePermissionResponse(requestId: string, response: 'allow_remember' | 'allow_once' | 'deny'): void {
    const pending = pendingRequests.get(requestId);
    if (!pending) {
      console.warn(`No pending permission request found for ${requestId}`);
      return;
    }

    let allowed = false;
    let remembered = false;

    switch (response) {
      case 'allow_remember':
        allowed = true;
        remembered = true;
        break;
      case 'allow_once':
        allowed = true;
        remembered = false;
        break;
      case 'deny':
        allowed = false;
        remembered = false;
        break;
    }

    pending.resolve({ allowed, remembered });
    pendingRequests.delete(requestId);

    // 关闭窗口
    if (permissionWindow && !permissionWindow.isDestroyed()) {
      permissionWindow.close();
    }
    currentRequestData = null;
  }

  /**
   * 获取当前权限请求数据
   */
  getCurrentRequestData(): PermissionRequestData | null {
    return currentRequestData;
  }

  /**
   * 撤销应用的所有权限
   */
  revokeAppPermissions(appId: string): void {
    const keysToDelete: string[] = [];
    this.grants.forEach((grant, key) => {
      if (grant.appId === appId) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach(key => this.grants.delete(key));
    this.saveGrants();
  }

  /**
   * 获取应用的所有已授权权限
   */
  getAppPermissions(appId: string): PermissionGrant[] {
    const result: PermissionGrant[] = [];
    this.grants.forEach(grant => {
      if (grant.appId === appId && grant.granted) {
        result.push(grant);
      }
    });
    return result;
  }

  /**
   * 清除所有权限记录
   */
  clearAllGrants(): void {
    this.grants.clear();
    this.saveGrants();
  }
}

// 导出单例
export const permissionManager = new PermissionManager();

// 导出类型
export type { PermissionRequestData };

// 设置IPC处理器
export function setupPermissionIPC(): void {
  // 获取当前权限请求数据
  ipcMain.handle('get-permission-request-data', () => {
    return permissionManager.getCurrentRequestData();
  });

  // 处理权限响应
  ipcMain.on('respond-permission-request', (_event, requestId: string, response: 'allow_remember' | 'allow_once' | 'deny') => {
    permissionManager.handlePermissionResponse(requestId, response);
  });

  // 获取应用权限列表
  ipcMain.handle('permission:get-app-permissions', (_event, appId: string) => {
    return permissionManager.getAppPermissions(appId);
  });

  // 撤销应用权限
  ipcMain.handle('permission:revoke-app', (_event, appId: string) => {
    permissionManager.revokeAppPermissions(appId);
    return { success: true };
  });

  // 清除所有权限
  ipcMain.handle('permission:clear-all', () => {
    permissionManager.clearAllGrants();
    return { success: true };
  });
}
