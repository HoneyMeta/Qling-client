// 磁盘清理小应用入口
import type { QAppManifest } from '../../types';
import { DiskCleanerApp } from './DiskCleanerApp';
import { appLoader } from '../../qapp/AppLoader';
import './disk-cleaner.css';

// Manifest
export const DiskCleanerManifest: QAppManifest = {
  id: 'disk-cleaner',
  name: 'AI磁盘管家',
  icon: '🗂️',
  version: '1.0.0',
  author: 'official',
  description: 'AI智能分析磁盘空间，精准推荐清理方案',
  entry: 'index.ts',
  platforms: ['windows', 'macos'],
  permissions: [
    'ai',
    'storage',
    'fs.read',
    'fs.delete',
    'system.open'
  ],
  noHistory: true,
  config: {
    defaultMinFolderSizeMB: 100
  },
  // 多语言名称和描述
  i18n: {
    'zh-CN': { name: 'AI磁盘管家', description: 'AI智能分析磁盘空间，精准推荐清理方案' },
    'en': { name: 'AI Disk Manager', description: 'AI-powered disk analysis with smart cleanup recommendations' },
    'ja': { name: 'AIディスク管理', description: 'AI搭載のディスク分析とスマートクリーンアップ' },
    'ko': { name: 'AI 디스크 관리자', description: 'AI 기반 디스크 분석 및 스마트 정리 추천' }
  }
};

// 注册小应用
appLoader.registerApp('disk-cleaner', DiskCleanerManifest, DiskCleanerApp);

export { DiskCleanerApp };
export * from './types';
