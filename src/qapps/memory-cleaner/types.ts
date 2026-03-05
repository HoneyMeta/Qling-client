// Memory Cleaner Mini-App 类型定义

export interface MemoryInfo {
  total: number;
  used: number;
  free: number;
  percent: number;
}

export interface ProcessInfo {
  pid: number;
  name: string;
  memoryMB: number;
}

export interface ProcessGroup {
  name: string;
  baseName: string;
  processes: ProcessInfo[];
  totalMemoryMB: number;
  mainPid: number | null;
  icon: string;
}

export interface KillResult {
  success: boolean;
  error?: string;
}

export interface GetProcessesResult {
  success: boolean;
  processes: ProcessInfo[];
  error?: string;
}

export interface GetMemoryResult {
  success: boolean;
  memory: MemoryInfo;
  error?: string;
}

export interface ButtonActionDetail {
  value: string;
  [key: string]: unknown;
}
