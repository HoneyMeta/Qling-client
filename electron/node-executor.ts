/**
 * Node执行器 - 在主进程中安全执行Node.js代码
 *
 * 特点：
 * 1. 提供完整的Node.js API访问能力
 * 2. 通过权限管理器进行敏感操作拦截
 * 3. 支持同步和异步代码执行
 * 4. 提供详细的执行结果和错误信息
 */

import { BrowserWindow } from 'electron';
import { permissionManager } from './permission-manager';
import type { Permission } from './permission-manager';
import type * as VmTypes from 'vm';

// Use require() for Node.js built-in modules to avoid Vite namespace interop issues
/* eslint-disable @typescript-eslint/no-require-imports */
const vm: typeof VmTypes = require('vm');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const util = require('util');
const http = require('http');
const https = require('https');
const dns = require('dns');
const url = require('url');
const querystring = require('querystring');
const zlib = require('zlib');
const stream = require('stream');
const events = require('events');
const { exec, execSync, execFile, execFileSync, spawn, spawnSync } = require('child_process');
/* eslint-enable @typescript-eslint/no-require-imports */

// 执行选项
export interface ExecuteOptions {
  appId: string;
  appName: string;
  code: string;
  timeout?: number;
  parentWindow?: BrowserWindow;
}

// 执行结果
export interface ExecuteResult {
  success: boolean;
  result?: any;
  error?: string;
  permissionDenied?: boolean;
  deniedPermission?: Permission;
  logs: string[];
  executionTime: number;
}

// 代码分析结果
interface CodeAnalysis {
  apis: string[];
  requiresPermission: boolean;
  permissions: Permission[];
}

/**
 * 分析代码中使用的API
 */
function analyzeCode(code: string): CodeAnalysis {
  const apis: string[] = [];
  const permissions: Permission[] = [];
  const permissionSet = new Set<string>();

  // 检测常见的Node API调用模式
  const patterns = [
    // fs模块
    /fs\.(readFile|readFileSync|readdir|readdirSync|stat|statSync|lstat|lstatSync|exists|existsSync|access|accessSync|createReadStream)/g,
    /fs\.(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|mkdir|mkdirSync)/g,
    /fs\.(unlink|unlinkSync|rmdir|rmdirSync|rm|rmSync)/g,
    // child_process模块
    /child_process\.(exec|execSync|execFile|execFileSync|spawn|spawnSync|fork)/g,
    /(exec|execSync|execFile|execFileSync|spawn|spawnSync)\s*\(/g,
    // os模块
    /os\.(cpus|totalmem|freemem|platform|arch|hostname|type|release|uptime|homedir|tmpdir|networkInterfaces)/g,
    // path模块
    /path\.(join|resolve|dirname|basename|extname|parse|format|normalize|isAbsolute|relative)/g,
    // crypto模块
    /crypto\.(createHash|randomBytes|randomUUID)/g,
    // http/https模块
    /https?\.(request|get)/g,
    // process
    /process\.(kill|exit|env\.)/g,
    // dns
    /dns\.(lookup|resolve)/g,
    // 注册表相关（Windows命令）
    /reg\s+(query|add|delete)/gi,
    /regedit/gi
  ];

  for (const pattern of patterns) {
    const matches = code.match(pattern);
    if (matches) {
      apis.push(...matches);
    }
  }

  // 匹配权限
  for (const api of apis) {
    const perm = permissionManager.matchPermission(api);
    if (perm && !permissionSet.has(perm.id)) {
      permissionSet.add(perm.id);
      permissions.push(perm);
    }
  }

  return {
    apis,
    requiresPermission: permissions.some(p => p.level !== 'safe'),
    permissions
  };
}

/**
 * 创建安全的执行上下文
 */
function createSafeContext(logs: string[]): VmTypes.Context {
  // 创建console代理，捕获日志
  const consoleProxy = {
    log: (...args: any[]) => {
      const msg = args.map(a => util.inspect(a, { depth: 3 })).join(' ');
      logs.push(`[LOG] ${msg}`);
    },
    error: (...args: any[]) => {
      const msg = args.map(a => util.inspect(a, { depth: 3 })).join(' ');
      logs.push(`[ERROR] ${msg}`);
    },
    warn: (...args: any[]) => {
      const msg = args.map(a => util.inspect(a, { depth: 3 })).join(' ');
      logs.push(`[WARN] ${msg}`);
    },
    info: (...args: any[]) => {
      const msg = args.map(a => util.inspect(a, { depth: 3 })).join(' ');
      logs.push(`[INFO] ${msg}`);
    },
    debug: (...args: any[]) => {
      const msg = args.map(a => util.inspect(a, { depth: 3 })).join(' ');
      logs.push(`[DEBUG] ${msg}`);
    },
    dir: (obj: any) => {
      logs.push(`[DIR] ${util.inspect(obj, { depth: 5 })}`);
    },
    time: () => {},
    timeEnd: () => {},
    trace: () => {},
    assert: () => {}
  };

  // 创建上下文，提供Node.js模块
  const context: Record<string, any> = {
    // 控制台
    console: consoleProxy,

    // Node.js 核心模块
    fs,
    path,
    os,
    crypto,
    util,
    http,
    https,
    dns,
    url,
    querystring,
    zlib,
    stream,
    events,
    Buffer,

    // child_process（完整暴露）
    child_process: { exec, execSync, execFile, execFileSync, spawn, spawnSync },
    exec,
    execSync,
    execFile,
    execFileSync,
    spawn,
    spawnSync,

    // 全局对象
    setTimeout,
    setInterval,
    setImmediate,
    clearTimeout,
    clearInterval,
    clearImmediate,

    // Promise支持
    Promise,

    // JSON
    JSON,

    // 数学
    Math,

    // 日期
    Date,

    // 正则
    RegExp,

    // 数组方法
    Array,
    Object,
    String,
    Number,
    Boolean,

    // 错误类型
    Error,
    TypeError,
    RangeError,
    SyntaxError,

    // 编码
    encodeURIComponent,
    decodeURIComponent,
    encodeURI,
    decodeURI,

    // 解析
    parseInt,
    parseFloat,
    isNaN,
    isFinite,

    // process（受限版本）
    process: {
      platform: process.platform,
      arch: process.arch,
      version: process.version,
      versions: process.versions,
      env: { ...process.env }, // 只读副本
      cwd: () => process.cwd(),
      hrtime: process.hrtime,
      memoryUsage: () => process.memoryUsage(),
      uptime: () => process.uptime()
    },

    // require函数（受限）
    require: (moduleName: string) => {
      const allowedModules: Record<string, any> = {
        'fs': fs,
        'path': path,
        'os': os,
        'crypto': crypto,
        'util': util,
        'http': http,
        'https': https,
        'dns': dns,
        'url': url,
        'querystring': querystring,
        'zlib': zlib,
        'stream': stream,
        'events': events,
        'child_process': { exec, execSync, execFile, execFileSync, spawn, spawnSync }
      };

      if (moduleName in allowedModules) {
        return allowedModules[moduleName];
      }

      throw new Error(`Module "${moduleName}" is not available. Allowed modules: ${Object.keys(allowedModules).join(', ')}`);
    }
  };

  return vm.createContext(context);
}

/**
 * 执行Node.js代码
 */
export async function executeNodeCode(options: ExecuteOptions): Promise<ExecuteResult> {
  const { appId, appName, code, timeout = 30000, parentWindow } = options;
  const startTime = Date.now();
  const logs: string[] = [];

  try {
    // 1. 分析代码
    const analysis = analyzeCode(code);
    logs.push(`[SYSTEM] 代码分析完成，检测到 ${analysis.apis.length} 个API调用`);

    // 2. 检查权限
    for (const permission of analysis.permissions) {
      if (permission.level === 'safe') continue;

      const { allowed, permission: deniedPerm } = await permissionManager.checkApiPermission(
        appId,
        appName,
        permission.patterns[0],
        code,
        parentWindow
      );

      if (!allowed) {
        return {
          success: false,
          permissionDenied: true,
          deniedPermission: deniedPerm,
          error: `权限被拒绝: ${permission.name}`,
          logs,
          executionTime: Date.now() - startTime
        };
      }
    }

    // 3. 创建执行上下文
    const context = createSafeContext(logs);

    // 4. 包装代码以支持async/await和返回值
    const wrappedCode = `
      (async () => {
        try {
          ${code}
        } catch (e) {
          throw e;
        }
      })()
    `;

    // 5. 编译并执行
    const script = new vm.Script(wrappedCode, {
      filename: `${appId}-script.js`
    });

    const resultPromise = script.runInContext(context, {
      timeout: timeout,
      breakOnSigint: true
    });

    // 6. 等待执行完成
    const result = await Promise.race([
      resultPromise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('执行超时')), timeout)
      )
    ]);

    // 序列化结果以便通过 IPC 传输
    // 注意：不使用 util.inspect()，保持原始数据结构
    let serializedResult = result;
    try {
      // 尝试 JSON 序列化，如果失败则使用 inspect
      if (result !== undefined) {
        JSON.stringify(result); // 测试是否可序列化
        serializedResult = result;
      }
    } catch {
      // 如果无法 JSON 序列化（如包含函数、循环引用等），则使用 inspect
      serializedResult = util.inspect(result, { depth: 5 });
    }

    return {
      success: true,
      result: serializedResult,
      logs,
      executionTime: Date.now() - startTime
    };

  } catch (error: any) {
    return {
      success: false,
      error: error.message || String(error),
      logs,
      executionTime: Date.now() - startTime
    };
  }
}

/**
 * 执行单个Node.js表达式（快速执行，用于简单操作）
 */
export async function executeNodeExpression(
  appId: string,
  appName: string,
  expression: string,
  parentWindow?: BrowserWindow
): Promise<ExecuteResult> {
  return executeNodeCode({
    appId,
    appName,
    code: `return ${expression}`,
    timeout: 5000,
    parentWindow
  });
}

/**
 * 检查代码是否需要权限确认
 */
export function checkCodePermissions(code: string): {
  requiresConfirmation: boolean;
  permissions: Permission[];
} {
  const analysis = analyzeCode(code);
  return {
    requiresConfirmation: analysis.requiresPermission,
    permissions: analysis.permissions
  };
}
