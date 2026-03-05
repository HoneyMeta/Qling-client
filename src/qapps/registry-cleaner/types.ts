// Registry Cleaner Mini-App 类型定义

export interface RegistryLocation {
  path: string;
  name: string;
}

export interface RegistryItem {
  path: string;
  name: string;
  type: 'key' | 'value';
}

export interface ScanResult {
  location: RegistryLocation;
  items: RegistryItem[];
  category: string;
}

export interface SelectedItem {
  path: string;
  name: string;
}

export interface GetLocationsResult {
  success: boolean;
  locations: RegistryLocation[];
  error?: string;
}

export interface GetKeysResult {
  success: boolean;
  items: RegistryItem[];
  error?: string;
}

export interface DeleteKeyResult {
  success: boolean;
  error?: string;
}

export interface ButtonActionDetail {
  value: string;
  [key: string]: unknown;
}

export type RegistryState = 'init' | 'ready' | 'scanning' | 'analyzing';
