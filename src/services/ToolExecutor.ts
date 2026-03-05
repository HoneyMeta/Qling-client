// 工具执行器 - 执行AI调用的工具
// 迁移自: ai-desktop-assistant/src/scripts/tool-executor.js

import { logger } from '../utils/logger';
import type { ToolCall } from '../types';

interface ToolResult {
  success: boolean;
  tool?: string;
  result?: string;
  error?: string;
}

interface DeleteResult {
  path: string;
  success: boolean;
  size?: number;
  error?: string;
}

interface ExecuteDeleteResult {
  success: boolean;
  results: DeleteResult[];
  freedSize: number;
  successCount: number;
  failCount: number;
  error?: string;
}

interface NodeExecuteResult {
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
}

type ToolFunction = (params: any) => Promise<string>;

// 当前应用上下文（用于Node执行时的权限检查）
interface AppContext {
  appId: string;
  appName: string;
}

class ToolExecutor {
  private tools: Record<string, ToolFunction>;
  private pendingDeletePaths: string[] = [];
  private currentAppContext: AppContext | null = null;

  constructor() {
    this.tools = {
      'list_directory': this.listDirectory.bind(this),
      'get_folder_info': this.getFolderInfo.bind(this),
      'open_program': this.openProgram.bind(this),
      'open_folder': this.openFolder.bind(this),
      'delete_path': this.deletePath.bind(this),
      'execute_node': this.executeNode.bind(this),
      'run_command': this.runCommand.bind(this)
    };
  }

  /**
   * 设置当前应用上下文
   */
  setAppContext(appId: string, appName: string): void {
    this.currentAppContext = { appId, appName };
  }

  /**
   * 清除应用上下文
   */
  clearAppContext(): void {
    this.currentAppContext = null;
  }

  /**
   * 执行工具
   */
  async execute(toolCall: ToolCall): Promise<ToolResult> {
    const { tool, ...params } = toolCall;

    logger.toolCall(tool, params);

    if (!this.tools[tool]) {
      const error = `未知工具: ${tool}`;
      logger.error('工具执行失败', error);
      return { success: false, error };
    }

    try {
      const result = await this.tools[tool](params);
      logger.toolResult(tool, { success: true, result });
      return { success: true, tool, result };
    } catch (error: any) {
      logger.error('工具执行异常', error);
      return { success: false, tool, error: error.message };
    }
  }

  /**
   * 列出目录内容
   */
  private async listDirectory({ path }: { path: string }): Promise<string> {
    const result = await window.electronAPI.readDirectory(path);
    if (!result.success) {
      return `无法访问目录: ${result.error}`;
    }

    const items = result.items.slice(0, 30);
    let output = `目录 ${path} 的内容:\n\n`;

    const folders = items.filter((i: any) => i.isDirectory);
    const files = items.filter((i: any) => !i.isDirectory);

    if (folders.length > 0) {
      output += `文件夹 (${folders.length}个):\n`;
      folders.forEach((f: any) => {
        output += `  📁 ${f.name}\n`;
      });
    }

    if (files.length > 0) {
      output += `\n文件 (${files.length}个):\n`;
      files.slice(0, 10).forEach((f: any) => {
        output += `  📄 ${f.name} (${this.formatSize(f.size)})\n`;
      });
      if (files.length > 10) {
        output += `  ... 还有 ${files.length - 10} 个文件\n`;
      }
    }

    return output;
  }

  /**
   * 获取文件夹信息（也支持文件）
   */
  private async getFolderInfo({ path }: { path: string }): Promise<string> {
    const result = await window.electronAPI.getFolderInfo(path);
    if (!result.success) {
      // 如果是文件而不是目录，返回文件信息
      if (result.error && result.error.includes('ENOTDIR')) {
        try {
          // 尝试获取文件大小
          const sizeResult = await window.electronAPI.calculateFolderSize(path);
          const fileName = path.split('/').pop() || path.split('\\').pop() || path;
          let output = `文件信息: ${path}\n`;
          output += `- 文件名: ${fileName}\n`;
          output += `- 文件大小: ${this.formatSize(sizeResult?.size || 0)}\n`;
          output += `- 类型: 普通文件\n`;

          // 根据扩展名判断文件类型
          const ext = fileName.split('.').pop()?.toLowerCase();
          if (['mov', 'mp4', 'avi', 'mkv', 'wmv'].includes(ext || '')) {
            output += `- 文件类型: 视频文件\n`;
          } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext || '')) {
            output += `- 文件类型: 图片文件\n`;
          } else if (['mp3', 'wav', 'flac', 'aac', 'm4a'].includes(ext || '')) {
            output += `- 文件类型: 音频文件\n`;
          } else if (['doc', 'docx', 'pdf', 'txt', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext || '')) {
            output += `- 文件类型: 文档文件\n`;
          }

          return output;
        } catch (e) {
          return `这是一个文件，不是文件夹: ${path}`;
        }
      }
      return `无法获取信息: ${result.error}`;
    }

    let output = `文件夹信息: ${path}\n`;
    output += `- 直接文件数: ${result.fileCount}\n`;
    output += `- 子文件夹数: ${result.folderCount}\n`;
    output += `- 直接文件大小: ${this.formatSize(result.totalSize)}\n`;

    if (result.subFolders.length > 0) {
      output += `- 子文件夹: ${result.subFolders.join(', ')}`;
      if (result.subFolders.length >= 20) {
        output += ' ...';
      }
    }

    return output;
  }

  /**
   * 打开程序
   */
  private async openProgram({ path }: { path: string }): Promise<string> {
    logger.userAction('打开程序', { path });
    const result = await window.electronAPI.openProgram(path);
    if (result.success) {
      return `已打开程序: ${path}`;
    } else {
      return `打开失败: ${result.error}`;
    }
  }

  /**
   * 打开文件夹
   */
  private async openFolder({ path }: { path: string }): Promise<string> {
    logger.userAction('打开文件夹', { path });
    const result = await window.electronAPI.openFolder(path);
    if (result.success) {
      return `已在资源管理器中打开: ${path}`;
    } else {
      return `打开失败: ${result.error}`;
    }
  }

  /**
   * 删除路径 - 直接执行删除操作
   */
  private async deletePath({ paths }: { paths: string[] }): Promise<string> {
    if (!paths || paths.length === 0) {
      return '错误：没有指定要删除的路径';
    }

    logger.userAction('执行删除', { paths });

    const results: DeleteResult[] = [];
    let freedSize = 0;

    for (const pathToDelete of paths) {
      try {
        // 先获取大小
        let size = 0;
        try {
          const sizeResult = await window.electronAPI.calculateFolderSize(pathToDelete);
          size = sizeResult?.size || 0;
        } catch (e) {
          logger.error('获取大小失败', e);
        }

        // 执行删除
        const deleteResult = await window.electronAPI.deletePath(pathToDelete);

        if (deleteResult && deleteResult.success) {
          freedSize += size;
          results.push({ path: pathToDelete, success: true, size });
          logger.log('DELETE', `删除成功: ${pathToDelete}`, { size });
        } else {
          results.push({ path: pathToDelete, success: false, error: deleteResult?.error || '未知错误' });
          logger.error(`删除失败: ${pathToDelete}`, deleteResult?.error);
        }
      } catch (error: any) {
        results.push({ path: pathToDelete, success: false, error: error.message });
        logger.error(`删除异常: ${pathToDelete}`, error);
      }
    }

    // 构建结果消息
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    let message = '';
    if (successCount > 0) {
      message += `✅ 成功删除 ${successCount} 项，释放空间 ${this.formatSize(freedSize)}\n`;
    }
    if (failCount > 0) {
      message += `❌ 删除失败 ${failCount} 项:\n`;
      results.filter(r => !r.success).forEach(r => {
        message += `- ${r.path}: ${r.error}\n`;
      });
    }

    return message || '删除操作完成';
  }

  /**
   * 执行Node.js代码
   * 这是核心工具，允许AI执行任意Node.js代码
   */
  private async executeNode({ code, timeout }: { code: string; timeout?: number }): Promise<string> {
    if (!code || !code.trim()) {
      return '错误：没有提供要执行的代码';
    }

    // 获取当前应用上下文
    const appId = this.currentAppContext?.appId || 'unknown';
    const appName = this.currentAppContext?.appName || '未知应用';

    logger.userAction('执行Node代码', { appId, codeLength: code.length });

    try {
      const result: NodeExecuteResult = await window.electronAPI.nodeExecute({
        appId,
        appName,
        code,
        timeout: timeout || 30000
      });

      // 构建输出
      let output = '';

      // 添加日志输出
      if (result.logs && result.logs.length > 0) {
        output += '📋 执行日志:\n';
        result.logs.forEach(log => {
          output += `${log}\n`;
        });
        output += '\n';
      }

      if (result.success) {
        output += '✅ 执行成功';
        if (result.result !== undefined) {
          // 如果返回值是对象，格式化为 JSON 字符串
          const resultStr = typeof result.result === 'object'
            ? JSON.stringify(result.result, null, 2)
            : String(result.result);
          output += `\n📤 返回值:\n${resultStr}`;
        }
        output += `\n⏱️ 执行时间: ${result.executionTime}ms`;
      } else {
        if (result.permissionDenied) {
          output += `❌ 权限被拒绝: ${result.deniedPermission?.name || '未知权限'}\n`;
          output += `说明: ${result.deniedPermission?.description || ''}`;
        } else {
          output += `❌ 执行失败: ${result.error}`;
        }
      }

      return output;
    } catch (error: any) {
      logger.error('Node执行异常', error);
      return `❌ 执行异常: ${error.message}`;
    }
  }

  /**
   * 执行系统命令（快捷方式，内部使用execute_node）
   */
  private async runCommand({ command, cwd }: { command: string; cwd?: string }): Promise<string> {
    if (!command || !command.trim()) {
      return '错误：没有提供要执行的命令';
    }

    // 构建Node代码来执行命令
    const code = `
const { execSync } = require('child_process');
const result = execSync(${JSON.stringify(command)}, {
  encoding: 'utf-8',
  cwd: ${cwd ? JSON.stringify(cwd) : 'undefined'},
  windowsHide: true,
  maxBuffer: 10 * 1024 * 1024
});
console.log(result);
return result;
`;

    return this.executeNode({ code, timeout: 60000 });
  }

  /**
   * 执行实际删除（用户确认后调用）
   */
  async executeDelete(): Promise<ExecuteDeleteResult> {
    if (this.pendingDeletePaths.length === 0) {
      logger.error('删除失败', '没有待删除的路径');
      return {
        success: false,
        error: '没有待删除的路径',
        results: [],
        freedSize: 0,
        successCount: 0,
        failCount: 0
      };
    }

    logger.userAction('执行删除', { paths: this.pendingDeletePaths });

    const results: DeleteResult[] = [];
    let freedSize = 0;

    for (const pathToDelete of this.pendingDeletePaths) {
      try {
        // 先获取大小
        let size = 0;
        try {
          const sizeResult = await window.electronAPI.calculateFolderSize(pathToDelete);
          size = sizeResult?.size || 0;
        } catch (e) {
          logger.error('获取大小失败', e);
        }

        // 执行删除
        const deleteResult = await window.electronAPI.deletePath(pathToDelete);

        if (deleteResult && deleteResult.success) {
          freedSize += size;
          results.push({ path: pathToDelete, success: true, size });
          logger.log('DELETE', `删除成功: ${pathToDelete}`, { size });
        } else {
          results.push({ path: pathToDelete, success: false, error: deleteResult?.error || '未知错误' });
          logger.error(`删除失败: ${pathToDelete}`, deleteResult?.error);
        }
      } catch (error: any) {
        results.push({ path: pathToDelete, success: false, error: error.message });
        logger.error(`删除异常: ${pathToDelete}`, error);
      }
    }

    this.pendingDeletePaths = [];

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    return {
      success: true,
      results,
      freedSize,
      successCount,
      failCount
    };
  }

  /**
   * 清空待删除列表
   */
  clearPendingDelete(): void {
    this.pendingDeletePaths = [];
  }

  /**
   * 设置待删除路径
   */
  setPendingDelete(paths: string[]): void {
    this.pendingDeletePaths = paths || [];
    logger.userAction('设置待删除路径', { paths: this.pendingDeletePaths });
  }

  /**
   * 获取待删除路径
   */
  getPendingDeletePaths(): string[] {
    return this.pendingDeletePaths;
  }

  /**
   * 格式化大小
   */
  formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
  }
}

// 导出单例实例
export const toolExecutor = new ToolExecutor();

// 默认导出类
export default ToolExecutor;
