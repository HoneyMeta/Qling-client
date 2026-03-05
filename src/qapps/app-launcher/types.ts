// App Launcher Mini-App 类型定义

export interface AppInfo {
  name: string;
  path: string;
  icon?: string;
}

export interface ScanAppsResult {
  success: boolean;
  apps: AppInfo[];
  error?: string;
}

export interface LaunchAppResult {
  success: boolean;
  error?: string;
}

export type ViewType = 'favorites' | 'all' | 'category';

export interface Categories {
  [category: string]: AppInfo[];
}
