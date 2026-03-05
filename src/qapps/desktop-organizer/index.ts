// 桌面整理小应用入口
import type { QAppManifest } from '../../types';
import { DesktopOrganizerApp } from './DesktopOrganizerApp';
import { appLoader } from '../../qapp/AppLoader';
import './desktop-organizer.css';

// Manifest
export const DesktopOrganizerManifest: QAppManifest = {
  id: 'desktop-organizer',
  name: '桌面整理',
  icon: '🗂️',
  version: '1.0.0',
  author: 'official',
  description: 'AI智能整理桌面文件，让桌面更整洁',
  entry: 'index.ts',
  platforms: ['windows', 'macos'],
  permissions: ['ai', 'storage', 'fs', 'system.exec'],
  config: {},
  noHistory: true,
  i18n: {
    'zh-CN': { name: '桌面整理', description: 'AI智能整理桌面文件，让桌面更整洁' },
    'en': { name: 'Desktop Organizer', description: 'AI-powered desktop file organization' },
    'ja': { name: 'デスクトップ整理', description: 'AI搭載のデスクトップファイル整理' },
    'ko': { name: '바탕화면 정리', description: 'AI 기반 바탕화면 파일 정리' }
  }
};

// 注册小应用
appLoader.registerApp('desktop-organizer', DesktopOrganizerManifest, DesktopOrganizerApp);

export { DesktopOrganizerApp };
export * from './types';
