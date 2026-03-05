// 内存智能清理小应用入口
import type { QAppManifest } from '../../types';
import { MemoryCleanerApp } from './MemoryCleanerApp';
import { appLoader } from '../../qapp/AppLoader';
import './memory-cleaner.css';

// Manifest
export const MemoryCleanerManifest: QAppManifest = {
  id: 'memory-cleaner',
  name: 'AI内存优化',
  icon: '🧹',
  version: '1.0.0',
  author: 'official',
  description: 'AI分析进程占用，智能释放内存',
  entry: 'index.ts',
  platforms: ['windows', 'macos'],
  permissions: ['ai', 'storage', 'system.process'],
  config: {},
  noHistory: true,
  i18n: {
    'zh-CN': { name: 'AI内存优化', description: 'AI分析进程占用，智能释放内存' },
    'en': { name: 'AI Memory Optimizer', description: 'AI-powered process analysis and smart memory optimization' },
    'ja': { name: 'AIメモリ最適化', description: 'AI搭載のプロセス分析とスマートメモリ最適化' },
    'ko': { name: 'AI 메모리 최적화', description: 'AI 기반 프로세스 분석 및 스마트 메모리 최적화' }
  }
};

// 注册小应用
appLoader.registerApp('memory-cleaner', MemoryCleanerManifest, MemoryCleanerApp);

export { MemoryCleanerApp };
export * from './types';
