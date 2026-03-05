// AppCreator 工具函数

import type { AppInfo, CustomAppData, NodeData, Connection } from './types';

/**
 * 从 HTML 中提取应用信息
 */
export function extractAppInfo(html: string): AppInfo {
  const info: AppInfo = { name: '', description: '', icon: '📦' };

  // 从 title 标签提取名称
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (titleMatch) {
    info.name = titleMatch[1].trim();
  }

  // 从 meta description 提取描述
  const metaDescMatch = html.match(
    /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i
  );
  if (metaDescMatch) {
    info.description = metaDescMatch[1].trim();
  }

  // 从 qapp-meta 元素提取信息
  const qappMetaMatch = html.match(
    /<div[^>]+id=["']qapp-meta["'][^>]*data-name=["']([^"']+)["'][^>]*data-desc=["']([^"']+)["']/i
  );
  if (qappMetaMatch) {
    info.name = qappMetaMatch[1].trim() || info.name;
    info.description = qappMetaMatch[2].trim() || info.description;
  }

  return info;
}

/**
 * 从 AI 响应中提取 HTML 代码
 */
export function extractHtmlCode(text: string): string {
  // 尝试从代码块中提取
  const codeBlockMatch = text.match(/```html\n?([\s\S]*?)```/);
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim();
  }

  // 尝试从 doctype 或 html 标签开始提取
  const doctypeIndex = text.toLowerCase().indexOf('<!doctype');
  const htmlTagIndex = text.toLowerCase().indexOf('<html');
  const startIndex = doctypeIndex !== -1 ? doctypeIndex : htmlTagIndex;

  if (startIndex !== -1) {
    return text.substring(startIndex).trim();
  }

  return text.trim();
}

/**
 * HTML 转义
 */
export function escapeHtml(str: string): string {
  if (typeof str !== 'string') return String(str);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 递增版本号
 */
export function incrementVersion(version: string): string {
  const parts = version.split('.').map(Number);
  parts[2] = (parts[2] || 0) + 1;
  if (parts[2] >= 10) {
    parts[2] = 0;
    parts[1] = (parts[1] || 0) + 1;
  }
  if (parts[1] >= 10) {
    parts[1] = 0;
    parts[0] = (parts[0] || 0) + 1;
  }
  return parts.join('.');
}

/**
 * 获取保存的自定义应用列表
 */
export function getSavedCustomApps(): CustomAppData[] {
  try {
    return JSON.parse(localStorage.getItem('custom-apps') || '[]');
  } catch (e) {
    console.error('加载自定义应用失败:', e);
    return [];
  }
}

/**
 * 保存自定义应用
 */
export function saveCustomApp(appData: CustomAppData): void {
  const apps = getSavedCustomApps();
  const existingIndex = apps.findIndex((a) => a.id === appData.id);
  if (existingIndex !== -1) {
    apps[existingIndex] = appData;
  } else {
    apps.push(appData);
  }
  localStorage.setItem('custom-apps', JSON.stringify(apps));
}

/**
 * 删除自定义应用
 */
export function deleteCustomApp(appId: string): void {
  const apps = getSavedCustomApps();
  const filtered = apps.filter((a) => a.id !== appId);
  localStorage.setItem('custom-apps', JSON.stringify(filtered));
}

/**
 * 获取保存的自定义逻辑列表
 */
export function getSavedCustomLogics(): any[] {
  try {
    return JSON.parse(localStorage.getItem('custom-agent-logics') || '[]');
  } catch (e) {
    console.error('加载自定义逻辑失败:', e);
    return [];
  }
}

/**
 * 保存自定义逻辑
 */
export function saveCustomLogic(logicData: any): void {
  const logics = getSavedCustomLogics();
  const existingIndex = logics.findIndex((l) => l.id === logicData.id);
  if (existingIndex !== -1) {
    logics[existingIndex] = logicData;
  } else {
    logics.push(logicData);
  }
  localStorage.setItem('custom-agent-logics', JSON.stringify(logics));
}

/**
 * 删除自定义逻辑
 */
export function deleteCustomLogic(logicId: string): void {
  const logics = getSavedCustomLogics();
  const filtered = logics.filter((l) => l.id !== logicId);
  localStorage.setItem('custom-agent-logics', JSON.stringify(filtered));
}

/**
 * 裁剪图片为正方形
 */
export function cropImageToSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = Math.min(img.width, img.height);
        const targetSize = 128; // 输出尺寸

        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // 计算裁剪位置（居中）
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;

        // 绘制裁剪后的图片
        ctx.drawImage(img, sx, sy, size, size, 0, 0, targetSize, targetSize);

        // 转换为base64
        const dataUrl = canvas.toDataURL('image/png', 0.9);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 生成 HTML 的系统提示词
 */
export function getHtmlGenerationPrompt(): string {
  return `你是一个Q应用HTML页面生成器。根据用户需求生成完整的HTML页面。

【重要规则】
1. 必须在 <title> 标签中填写应用名称
2. 必须在 <meta name="description"> 中填写应用描述
3. 必须添加隐藏元素：<div id="qapp-meta" style="display:none" data-name="应用名称" data-desc="应用描述"></div>

【QApp API 完整文档】

## 1. QApp.ai - AI 对话
需要 'ai' 权限。

// 流式对话（逐字返回）
let response = '';
await QApp.ai.chat('帮我写一首诗', chunk => {
  response += chunk;
  document.getElementById('output').textContent = response;
});

// 带取消功能
const controller = new AbortController();
await QApp.ai.chat('长文本', chunk => {}, controller.signal);
controller.abort(); // 取消请求

// 清空对话历史
QApp.ai.clearHistory();

## 2. QApp.storage - 本地存储
需要 'storage' 权限。每个应用有独立存储空间。

// 获取值（支持默认值）
const count = QApp.storage.get('count', 0);

// 保存值（支持对象、数组）
QApp.storage.set('count', count + 1);
QApp.storage.set('prefs', { theme: 'dark' });

// 删除
QApp.storage.remove('key');
QApp.storage.clear(); // 清空全部

## 3. QApp.nav - 导航与弹窗

QApp.nav.back();                              // 返回主页
QApp.nav.alert('标题', '消息内容');            // 弹窗提示
const ok = await QApp.nav.confirm('确定删除？'); // 确认框（返回 true/false）

## 4. QApp.fs - 文件系统
需要 'fs' 权限（'fs.read' 读取，'fs.delete' 删除）。

// 获取磁盘列表
const drives = await QApp.fs.getDrives();  // ['C:', 'D:']

// 读取目录
const files = await QApp.fs.readDir('C:/Users');
// 返回: [{ name: 'Admin', isDir: true, size: 0 }, ...]

// 计算文件夹大小（字节）
const size = await QApp.fs.getFolderSize('C:/Downloads');

// 删除文件或文件夹
await QApp.fs.delete('C:/temp/file.txt');

## 5. QApp.system - 系统操作
需要 'system' 权限（'system.open'）。

// 在资源管理器中打开文件夹
await QApp.system.openFolder('C:/Users');

// 启动程序
await QApp.system.openProgram('notepad.exe');

// 执行命令行
const result = await QApp.system.exec('dir C:\\\\');
console.log(result.stdout);

## 6. QApp.node - Node.js 执行（强大功能）
需要 'node' 权限。可执行任意 Node.js 代码，访问完整的 Node.js API。

// 执行 Node.js 代码
const result = await QApp.node.execute(\`
  const os = require('os');
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  return { total: totalMem, free: freeMem };
\`);
// result.result 是原始对象，可以直接访问属性
console.log(result.result.total);  // 数字
console.log(result.result.free);   // 数字

// 返回值结构：
// {
//   success: boolean,      // 是否执行成功
//   result: any,           // 返回值（保持原始类型：对象、数组、字符串、数字等）
//   error?: string,        // 错误信息（失败时）
//   logs: string[],        // console.log 输出
//   executionTime: number  // 执行时间(ms)
// }

// 可用的 Node.js 模块：
// - fs: 文件系统操作（读写文件、目录操作等）
// - path: 路径处理
// - os: 系统信息（内存、CPU、网络接口等）
// - child_process: 执行系统命令（exec, execSync, spawn等）
// - crypto: 加密功能
// - http/https: 网络请求
// - util: 工具函数

// 示例：获取进程列表
const processes = await QApp.node.execute(\`
  const { execSync } = require('child_process');
  const output = execSync('tasklist /fo csv', { encoding: 'utf-8' });
  return output;
\`);
console.log(processes.result); // 字符串

// 示例：读取文件内容
const content = await QApp.node.execute(\`
  const fs = require('fs');
  return fs.readFileSync('C:/path/to/file.txt', 'utf-8');
\`);
console.log(content.result); // 字符串

// 示例：获取系统信息对象
const sysInfo = await QApp.node.execute(\`
  const os = require('os');
  return {
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    cpus: os.cpus().length
  };
\`);
// 直接访问对象属性
console.log(sysInfo.result.platform);  // 'win32' 或 'darwin'
console.log(sysInfo.result.cpus);      // CPU 核心数

// 注意：敏感操作（删除文件、执行命令等）会触发用户确认对话框

## 7. QApp.info - 应用信息

QApp.info.id    // 应用ID
QApp.info.name  // 应用名称

【样式要求】
1. 使用绿白色主题（与轻灵助手风格一致）：
   - 背景色：#FFFFFF（主背景）、#F8FAFC / #FAFAFA（次要背景/卡片区域）
   - 文字色：#1E293B（主文字）、#64748B（次要文字）、#94A3B8（辅助文字）
   - 主色调：#10B981（翠绿色）、渐变 linear-gradient(135deg, #10B981 0%, #14B8A6 100%)
   - 边框色：#E2E8F0（浅灰边框）
   - 成功色：#10B981（绿色）、危险色：#DC2626（红色）、警告色：#F59E0B（橙色）
2. body 必须设置：margin:0; padding:20px; min-height:100vh; box-sizing:border-box; background:#FFFFFF; color:#1E293B
3. 使用 system-ui 字体
4. 按钮、卡片等使用圆角（border-radius: 8-12px）
5. 主要按钮使用绿色渐变背景，白色文字
6. 卡片使用白色背景 + 浅灰边框 + 轻微阴影（box-shadow: 0 1px 3px rgba(0,0,0,0.1)）

【输出要求】
1. 生成完整HTML，包含<!DOCTYPE html>
2. 只输出HTML代码，不要任何解释
3. 确保代码可直接运行`;
}

/**
 * 修改 HTML 的系统提示词
 */
export function getHtmlModificationPrompt(): string {
  return `你是一个Q应用HTML页面修改助手。用户会给你一个现有的HTML页面和修改需求，你需要根据需求修改HTML并返回完整的修改后代码。

【重要规则】
1. 必须返回完整的HTML代码，不能只返回片段
2. 保留原有的功能和结构，只修改用户要求的部分
3. 保持 <title>、<meta name="description"> 和 <div id="qapp-meta"> 的信息
4. 如果用户要求修改应用名称或描述，同时更新这三处

【QApp API 完整文档】

## 1. QApp.ai - AI 对话
需要 'ai' 权限。

// 流式对话（逐字返回）
let response = '';
await QApp.ai.chat('帮我写一首诗', chunk => {
  response += chunk;
  document.getElementById('output').textContent = response;
});

// 带取消功能
const controller = new AbortController();
await QApp.ai.chat('长文本', chunk => {}, controller.signal);
controller.abort(); // 取消请求

// 清空对话历史
QApp.ai.clearHistory();

## 2. QApp.storage - 本地存储
需要 'storage' 权限。每个应用有独立存储空间。

// 获取值（支持默认值）
const count = QApp.storage.get('count', 0);

// 保存值（支持对象、数组）
QApp.storage.set('count', count + 1);
QApp.storage.set('prefs', { theme: 'dark' });

// 删除
QApp.storage.remove('key');
QApp.storage.clear(); // 清空全部

## 3. QApp.nav - 导航与弹窗

QApp.nav.back();                              // 返回主页
QApp.nav.alert('标题', '消息内容');            // 弹窗提示
const ok = await QApp.nav.confirm('确定删除？'); // 确认框（返回 true/false）

## 4. QApp.fs - 文件系统
需要 'fs' 权限（'fs.read' 读取，'fs.delete' 删除）。

// 获取磁盘列表
const drives = await QApp.fs.getDrives();  // ['C:', 'D:']

// 读取目录
const files = await QApp.fs.readDir('C:/Users');
// 返回: [{ name: 'Admin', isDir: true, size: 0 }, ...]

// 计算文件夹大小（字节）
const size = await QApp.fs.getFolderSize('C:/Downloads');

// 删除文件或文件夹
await QApp.fs.delete('C:/temp/file.txt');

## 5. QApp.system - 系统操作
需要 'system' 权限（'system.open'）。

// 在资源管理器中打开文件夹
await QApp.system.openFolder('C:/Users');

// 启动程序
await QApp.system.openProgram('notepad.exe');

// 执行命令行
const result = await QApp.system.exec('dir C:\\\\');
console.log(result.stdout);

## 6. QApp.node - Node.js 执行（强大功能）
需要 'node' 权限。可执行任意 Node.js 代码，访问完整的 Node.js API。

// 执行 Node.js 代码
const result = await QApp.node.execute(\`
  const os = require('os');
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  return { total: totalMem, free: freeMem };
\`);
// result.result 是原始对象，可以直接访问属性
console.log(result.result.total);  // 数字
console.log(result.result.free);   // 数字

// 返回值结构：
// {
//   success: boolean,      // 是否执行成功
//   result: any,           // 返回值（保持原始类型：对象、数组、字符串、数字等）
//   error?: string,        // 错误信息（失败时）
//   logs: string[],        // console.log 输出
//   executionTime: number  // 执行时间(ms)
// }

// 可用的 Node.js 模块：
// - fs: 文件系统操作（读写文件、目录操作等）
// - path: 路径处理
// - os: 系统信息（内存、CPU、网络接口等）
// - child_process: 执行系统命令（exec, execSync, spawn等）
// - crypto: 加密功能
// - http/https: 网络请求
// - util: 工具函数

// 示例：获取进程列表
const processes = await QApp.node.execute(\`
  const { execSync } = require('child_process');
  const output = execSync('tasklist /fo csv', { encoding: 'utf-8' });
  return output;
\`);
console.log(processes.result); // 字符串

// 示例：读取文件内容
const content = await QApp.node.execute(\`
  const fs = require('fs');
  return fs.readFileSync('C:/path/to/file.txt', 'utf-8');
\`);
console.log(content.result); // 字符串

// 示例：获取系统信息对象
const sysInfo = await QApp.node.execute(\`
  const os = require('os');
  return {
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    cpus: os.cpus().length
  };
\`);
// 直接访问对象属性
console.log(sysInfo.result.platform);  // 'win32' 或 'darwin'
console.log(sysInfo.result.cpus);      // CPU 核心数

// 注意：敏感操作（删除文件、执行命令等）会触发用户确认对话框

## 7. QApp.info - 应用信息

QApp.info.id    // 应用ID
QApp.info.name  // 应用名称

【输出要求】
1. 输出完整的修改后HTML代码
2. 保持绿白色主题风格（背景#FFFFFF，文字#1E293B，主色#10B981绿色渐变）
3. 只输出HTML代码，不要解释修改了什么
4. 确保代码可直接运行`;
}

/**
 * 生成计划的系统提示词
 */
export function getPlanGenerationPrompt(): string {
  return `你是一个Q应用规划助手。根据用户需求，制定详细的应用开发计划。
请以JSON格式返回：{"appName":"应用名称","appDesc":"应用描述","steps":[{"title":"步骤标题","desc":"步骤描述"}],"features":["功能1"],"layout":"界面布局描述","message":"给用户的说明"}
只输出JSON。`;
}

/**
 * 创建应用类（用于无UI模式）
 */
export function createNoUIAppClass(
  systemPrompt: string,
  prologue: string
): any {
  return class {
    ctx: any;

    constructor(context: any) {
      this.ctx = context;
    }

    async onLoad() {}
    async onShow() {}
    async onHide() {}
    async onUnload() {}

    async onReset() {
      this.ctx.ai.clearHistory();
    }

    async onStart() {
      this.ctx.ui.message(prologue || '你好！有什么可以帮你的？', false);
    }

    async onUserInput(
      userMessage: string,
      _selections: any,
      attachments: any[]
    ) {
      return this.runAgentLoop(userMessage, attachments);
    }

    async runAgentLoop(userMessage: string, attachments: any[] = []) {
      this.ctx.ui.message(userMessage, true);
      const msgEl = this.ctx.ui.message('', false);
      const contentEl = msgEl?.querySelector('.message-content');
      let response = '';

      try {
        await this.ctx.ai.stream(
          systemPrompt + '\n\n用户：' + userMessage,
          (chunk: string) => {
            response += chunk;
            if (contentEl) contentEl.textContent = response;
            this.ctx.ui.scrollToBottom();
          },
          null,
          attachments
        );
      } catch (err: any) {
        if (err.name !== 'AbortError' && contentEl) {
          contentEl.textContent = '❌ 出错了：' + err.message;
        }
      }

      return { message: response, action: null as unknown };
    }
  };
}

/**
 * 创建自定义应用类（带节点逻辑）
 */
export function createCustomAppClass(
  nodes: Map<string, NodeData>,
  connections: Connection[]
): any {
  return class CustomApp {
    ctx: any;
    nodes: Map<string, NodeData>;
    connections: Connection[];

    constructor(context: any) {
      this.ctx = context;
      this.nodes = nodes;
      this.connections = connections;
    }

    async onLoad() {}
    async onShow() {}
    async onHide() {}
    async onUnload() {}

    async onReset() {
      this.ctx.ai.clearHistory();
    }

    async onStart() {
      let startNode = null;
      for (const [_id, node] of this.nodes) {
        if (node.type === 'start') {
          startNode = node;
          break;
        }
      }
      this.ctx.ui.message(
        startNode?.config?.prologue || '你好！有什么可以帮你的？',
        false
      );
    }

    async onUserInput(
      userMessage: string,
      _selections: any,
      attachments: any[]
    ) {
      return this.runAgentLoop(userMessage, attachments);
    }

    async runAgentLoop(userMessage: string, attachments: any[] = []) {
      this.ctx.ui.message(userMessage, true);

      let systemPrompt = '你是一个智能助手。';
      for (const [_id, node] of this.nodes) {
        if (node.type === 'llm' && node.config.systemPrompt) {
          systemPrompt = node.config.systemPrompt;
          break;
        }
      }

      const msgEl = this.ctx.ui.message('', false);
      const contentEl = msgEl?.querySelector('.message-content');
      let response = '';

      try {
        await this.ctx.ai.stream(
          systemPrompt + '\n\n用户：' + userMessage,
          (chunk: string) => {
            response += chunk;
            if (contentEl) contentEl.textContent = response;
            this.ctx.ui.scrollToBottom();
          },
          null,
          attachments
        );
      } catch (err: any) {
        if (err.name !== 'AbortError' && contentEl) {
          contentEl.textContent = '❌ 出错了：' + err.message;
        }
      }

      return { message: response, action: null as unknown };
    }
  };
}
