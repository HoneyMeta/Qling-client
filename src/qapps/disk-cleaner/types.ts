// Disk Cleaner Mini-App 类型定义

export interface DriveInfo {
  path: string;
  name: string;
  totalSize: number;
  usedSize: number;
  freeSize: number;
}

export interface FileItem {
  path: string;
  name: string;
  size: number;
  isDirectory: boolean;
  sizeCalculated?: boolean;
  truncated?: boolean;
}

export interface SelectedItem {
  path: string;
  size: number;
  truncated?: boolean;
}

export interface SizeCache {
  size: number;
  truncated: boolean;
}

export interface FolderSizeResult {
  size: number;
  truncated?: boolean;
}

export interface ReadDirResult {
  success: boolean;
  items: FileItem[];
  error?: string;
}

export interface DeleteResult {
  success: boolean;
  error?: string;
}

export interface ToolCallResult {
  tool: string;
  args: Record<string, unknown>;
}

export interface AIStreamResult {
  toolCall?: ToolCallResult;
  action?: {
    controls?: unknown[];
  };
}

export interface ToolExecuteResult {
  result: string;
}

export interface BatchDeleteResult {
  successCount: number;
  failCount: number;
  freedSize?: number;
  results?: Array<{
    path: string;
    success: boolean;
    error?: string;
  }>;
}

export type DiskCleanerState = 'init' | 'browse' | 'analyzing' | 'deleting';

export interface DiskCleanerManifestConfig {
  defaultMinFolderSizeMB: number;
}

export interface DiskCleanerI18n {
  name: string;
  description: string;
}
