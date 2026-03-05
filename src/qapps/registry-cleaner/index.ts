// 注册表分析清理小应用入口 (仅 Windows)
import type { QAppManifest } from '../../types';
import { RegistryCleanerApp } from './RegistryCleanerApp';
import { appLoader } from '../../qapp/AppLoader';
import './registry-cleaner.css';

// Manifest
export const RegistryCleanerManifest: QAppManifest = {
  id: 'registry-cleaner',
  name: 'AI注册表医生',
  icon: '🗃️',
  version: '1.0.0',
  author: 'official',
  description: 'AI诊断注册表问题，安全清理无效项',
  entry: 'index.ts',
  platforms: ['windows'],
  permissions: ['ai', 'storage', 'system.registry'],
  config: {},
  noHistory: true,
  i18n: {
    'zh-CN': { name: 'AI注册表医生', description: 'AI诊断注册表问题，安全清理无效项' },
    'en': { name: 'AI Registry Doctor', description: 'AI-powered registry diagnosis and safe cleanup' },
    'ja': { name: 'AIレジストリドクター', description: 'AI搭載のレジストリ診断と安全なクリーンアップ' },
    'ko': { name: 'AI 레지스트리 닥터', description: 'AI 기반 레지스트리 진단 및 안전한 정리' }
  }
};

// 注册小应用
appLoader.registerApp('registry-cleaner', RegistryCleanerManifest, RegistryCleanerApp);

export { RegistryCleanerApp };
export * from './types';
