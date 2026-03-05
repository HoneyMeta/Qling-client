// 桌面整理应用类型定义

export interface DesktopFile {
  name: string;
  path: string;
  isDirectory: boolean;
  extension: string;
  size: number;
  modifiedTime: number;
}

export interface OrganizeOption {
  id: string;
  label: string;
  description: string;
  checked: boolean;
}

export interface OrganizeResult {
  success: boolean;
  movedCount: number;
  errors: string[];
}

export interface ButtonActionDetail {
  type: string;
  value: string;
  label?: string;
  selected?: string[];
}
