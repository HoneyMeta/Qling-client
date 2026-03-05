// 命令执行器 - 封装文件操作命令调用
// 迁移自: ai-desktop-assistant/src/scripts/cmd-executor.js

interface DiskInfo {
  DeviceID: string;
  TotalGB: number;
  FreeGB: number;
  UsedGB: number;
  UsedPercent: number;
}

interface DeleteResult {
  path: string;
  success: boolean;
  error?: string;
}

interface CleanResult {
  success: boolean;
  error?: string;
}

interface RecycleBinInfo {
  SizeMB: number;
}

class CmdExecutor {
  /**
   * 获取磁盘信息 (使用 native API)
   */
  async getDiskInfo(): Promise<DiskInfo[]> {
    try {
      // 使用 main.js 中的 get-drives，它已经改为使用 systeminformation
      const disks = await window.electronAPI.getDrives();

      // 转换格式以匹配原有 API
      return disks.map((disk: any) => ({
        DeviceID: disk.path,
        TotalGB: Math.round(disk.totalSize / 1024 / 1024 / 1024 * 100) / 100,
        FreeGB: Math.round(disk.freeSpace / 1024 / 1024 / 1024 * 100) / 100,
        UsedGB: Math.round(disk.usedSize / 1024 / 1024 / 1024 * 100) / 100,
        UsedPercent: Math.round((disk.usedSize / disk.totalSize) * 100 * 10) / 10
      }));
    } catch (error) {
      console.error('获取磁盘信息失败:', error);
      return [];
    }
  }

  /**
   * 扫描指定磁盘的大文件 (使用 native fs API)
   */
  async scanLargeFiles(diskLetter: string, minSizeMB: number = 100): Promise<any[]> {
    console.log('扫描大文件, 磁盘:', diskLetter);
    try {
      const files = await window.electronAPI.scanLargeFiles(diskLetter, minSizeMB);
      return files || [];
    } catch (error) {
      console.error('扫描大文件失败:', error);
      return [];
    }
  }

  /**
   * 扫描临时文件 (使用 native fs API)
   */
  async scanTempFiles(): Promise<any[]> {
    try {
      const temps = await window.electronAPI.scanTempFiles();
      return temps || [];
    } catch (error) {
      console.error('扫描临时文件失败:', error);
      return [];
    }
  }

  /**
   * 扫描回收站大小 (使用 native API)
   */
  async getRecycleBinSize(): Promise<RecycleBinInfo> {
    try {
      const result = await window.electronAPI.getRecycleBinSize();
      if (typeof result === 'number') {
        return { SizeMB: result };
      }
      return result || { SizeMB: 0 };
    } catch (error) {
      return { SizeMB: 0 };
    }
  }

  /**
   * 删除文件 (使用 native API)
   */
  async deleteFiles(paths: string[]): Promise<DeleteResult[]> {
    // 使用 deletePaths 批量删除，它已经实现了 node fs 删除
    try {
      const results = await window.electronAPI.deletePaths(paths);
      return results;
    } catch (error: any) {
      console.error('删除文件失败:', error);
      return paths.map(p => ({ path: p, success: false, error: error.message }));
    }
  }

  /**
   * 清空临时文件夹 (使用 native API)
   */
  async cleanTempFolder(tempPath: string): Promise<CleanResult> {
    // 使用 cleanTempFolderExcept，传空文件名表示全部删除
    try {
      const result = await window.electronAPI.cleanTempFolderExcept(tempPath, '');
      return { success: result.success, error: (result as any).error };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * 清空回收站
   */
  async emptyRecycleBin(): Promise<CleanResult> {
    try {
      const result = await window.electronAPI.emptyRecycleBin();
      return result;
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// 导出单例实例
export const cmdExecutor = new CmdExecutor();

// 默认导出类
export default CmdExecutor;
