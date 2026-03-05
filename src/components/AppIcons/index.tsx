// 简约风格的应用图标组件
// 替代 emoji 图标，使用 SVG 实现更专业的视觉效果

import React from 'react';
import './AppIcons.css';

interface IconProps {
  size?: number;
  className?: string;
}

// AI 对话图标 - 简约对话气泡
export function AIChatIcon({ size = 32, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`app-icon ${className}`}
    >
      <rect x="4" y="6" width="24" height="16" rx="4" fill="#10B981" />
      <circle cx="11" cy="14" r="2" fill="white" />
      <circle cx="16" cy="14" r="2" fill="white" />
      <circle cx="21" cy="14" r="2" fill="white" />
      <path d="M8 22L12 18H8V22Z" fill="#10B981" />
    </svg>
  );
}

// 磁盘清理图标 - 简约硬盘 + 扫帚
export function DiskCleanerIcon({ size = 32, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`app-icon ${className}`}
    >
      <rect x="4" y="8" width="24" height="16" rx="3" fill="#3B82F6" />
      <rect x="6" y="10" width="8" height="4" rx="1" fill="white" opacity="0.9" />
      <circle cx="24" cy="16" r="2" fill="white" />
      <line x1="20" y1="26" x2="26" y2="20" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M26 20L28 18L30 20L28 22L26 20Z" fill="#F59E0B" />
    </svg>
  );
}

// 内存优化图标 - 简约芯片 + 火箭
export function MemoryCleanerIcon({ size = 32, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`app-icon ${className}`}
    >
      <rect x="8" y="8" width="16" height="16" rx="2" fill="#8B5CF6" />
      <rect x="11" y="11" width="10" height="10" rx="1" fill="white" opacity="0.9" />
      {/* 芯片引脚 */}
      <rect x="6" y="12" width="2" height="3" fill="#8B5CF6" />
      <rect x="6" y="17" width="2" height="3" fill="#8B5CF6" />
      <rect x="24" y="12" width="2" height="3" fill="#8B5CF6" />
      <rect x="24" y="17" width="2" height="3" fill="#8B5CF6" />
      <rect x="12" y="6" width="3" height="2" fill="#8B5CF6" />
      <rect x="17" y="6" width="3" height="2" fill="#8B5CF6" />
      <rect x="12" y="24" width="3" height="2" fill="#8B5CF6" />
      <rect x="17" y="24" width="3" height="2" fill="#8B5CF6" />
      {/* 内部加速箭头 */}
      <path d="M16 13L19 16L16 19L16 17L13 17L13 15L16 15L16 13Z" fill="#8B5CF6" />
    </svg>
  );
}

// 注册表清理图标 - 简约文档 + 医疗十字
export function RegistryCleanerIcon({ size = 32, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`app-icon ${className}`}
    >
      <path d="M6 6C6 4.89543 6.89543 4 8 4H20L26 10V26C26 27.1046 25.1046 28 24 28H8C6.89543 28 6 27.1046 6 26V6Z" fill="#EF4444" />
      <path d="M20 4V10H26" fill="#DC2626" />
      {/* 医疗十字 */}
      <rect x="13" y="14" width="6" height="10" rx="1" fill="white" />
      <rect x="10" y="17" width="12" height="4" rx="1" fill="white" />
    </svg>
  );
}

// 桌面整理图标 - 简约格子布局
export function DesktopOrganizerIcon({ size = 32, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`app-icon ${className}`}
    >
      <rect x="4" y="4" width="11" height="11" rx="2" fill="#14B8A6" />
      <rect x="17" y="4" width="11" height="11" rx="2" fill="#06B6D4" />
      <rect x="4" y="17" width="11" height="11" rx="2" fill="#0EA5E9" />
      <rect x="17" y="17" width="11" height="11" rx="2" fill="#6366F1" />
      {/* 整理箭头 */}
      <path d="M9 8L9 12M9 12L7 10M9 12L11 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 8L22 12M22 12L20 10M22 12L24 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// 图标映射表
const ICON_MAP: Record<string, React.FC<IconProps>> = {
  'ai-chat': AIChatIcon,
  'disk-cleaner': DiskCleanerIcon,
  'memory-cleaner': MemoryCleanerIcon,
  'registry-cleaner': RegistryCleanerIcon,
  'desktop-organizer': DesktopOrganizerIcon,
};

// 获取官方应用图标
export function getOfficialAppIcon(appId: string): React.FC<IconProps> | null {
  return ICON_MAP[appId] || null;
}

// 通用图标渲染器
interface AppIconProps extends IconProps {
  appId: string;
  fallback?: string; // emoji fallback
}

export function AppIcon({ appId, size = 32, className = '', fallback }: AppIconProps) {
  const IconComponent = ICON_MAP[appId];

  if (IconComponent) {
    return <IconComponent size={size} className={className} />;
  }

  // 如果没有对应的 SVG 图标，返回 fallback emoji
  if (fallback) {
    return <span className={`app-icon-emoji ${className}`} style={{ fontSize: size * 0.75 }}>{fallback}</span>;
  }

  return null;
}

export default AppIcon;
