// 程序快速入口小应用入口
import type { QAppManifest } from '../../types';
import { AppLauncherApp } from './AppLauncherApp';
import { appLoader } from '../../qapp/AppLoader';
import './app-launcher.css';

// Manifest
export const AppLauncherManifest: QAppManifest = {
  id: 'app-launcher',
  name: 'AI启动台',
  icon: '🚀',
  version: '1.0.0',
  author: 'official',
  description: 'AI智能分类，一键启动常用程序',
  entry: 'index.ts',
  platforms: ['windows', 'macos'],
  permissions: ['ai', 'storage', 'system.open'],
  config: {},
  noHistory: true,
  i18n: {
    'zh-CN': { name: 'AI启动台', description: 'AI智能分类，一键启动常用程序' },
    'en': { name: 'AI Launchpad', description: 'AI-powered app categorization and quick launch' },
    'ja': { name: 'AIランチパッド', description: 'AI搭載のアプリ分類とクイック起動' },
    'ko': { name: 'AI 런치패드', description: 'AI 기반 앱 분류 및 빠른 실행' }
  }
};

// 注册小应用
appLoader.registerApp('app-launcher', AppLauncherManifest, AppLauncherApp);

export { AppLauncherApp };
export * from './types';
