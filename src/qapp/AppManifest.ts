// 小应用 Manifest 规范定义
// 迁移自: ai-desktop-assistant/src/core/app-manifest.js

import type { QAppManifest, Platform, PlatformInfo } from '../types';

/**
 * 支持的平台
 */
export const PLATFORMS: Record<Platform, PlatformInfo> = {
  'windows': { id: 'windows', name: 'Windows', icon: '🪟' },
  'darwin': { id: 'darwin', name: 'macOS', icon: '🍎' },
  'linux': { id: 'linux', name: 'Linux', icon: '🐧' },
  'macos': { id: 'macos', name: 'macOS', icon: '🍎' },
};

/**
 * 可用权限列表
 */
export const PERMISSIONS: Record<string, string> = {
  'ai': 'AI 对话能力',
  'ai.stream': 'AI 流式对话',
  'storage': '本地存储（小应用专属）',
  'fs': '文件系统（完整权限）',
  'fs.read': '读取文件系统',
  'fs.write': '写入文件系统',
  'fs.delete': '删除文件',
  'system': '系统操作（完整权限）',
  'system.exec': '执行系统命令',
  'system.open': '打开程序/文件夹',
  'system.process': '进程管理',
  'system.registry': '注册表操作（仅Windows）',
  'clipboard': '剪贴板访问',
  'notification': '系统通知'
};

/**
 * 获取当前平台
 */
export function getCurrentPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'windows';
  const platform = navigator.platform.toLowerCase();
  if (platform.includes('mac')) return 'darwin';
  if (platform.includes('win')) return 'windows';
  if (platform.includes('linux')) return 'linux';
  return 'windows';
}

/**
 * 检查应用是否支持当前平台
 */
export function isPlatformSupported(manifest: QAppManifest): boolean {
  // 如果没有指定platforms，默认支持所有平台
  if (!manifest.platforms || manifest.platforms.length === 0) {
    return true;
  }
  const currentPlatform = getCurrentPlatform();
  return manifest.platforms.includes(currentPlatform);
}

/**
 * 验证结果
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * 验证 manifest
 */
export function validateManifest(manifest: Partial<QAppManifest>): ValidationResult {
  const required: (keyof QAppManifest)[] = ['id', 'name', 'version'];
  const errors: string[] = [];

  for (const field of required) {
    if (!manifest[field]) {
      errors.push(`缺少必填字段: ${field}`);
    }
  }

  if (manifest.id && !/^[a-z0-9-]+$/.test(manifest.id)) {
    errors.push('id 只能包含小写字母、数字和连字符');
  }

  if (manifest.permissions) {
    for (const perm of manifest.permissions) {
      if (!PERMISSIONS[perm]) {
        errors.push(`未知权限: ${perm}`);
      }
    }
  }

  if (manifest.platforms) {
    for (const platform of manifest.platforms) {
      if (!PLATFORMS[platform]) {
        errors.push(`未知平台: ${platform}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * AppManifest 工具类
 */
export const AppManifest = {
  PLATFORMS,
  PERMISSIONS,
  getCurrentPlatform,
  isPlatformSupported,
  validate: validateManifest
};

export default AppManifest;
