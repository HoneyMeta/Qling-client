// 右键菜单组件

import { useEffect, useRef } from 'react';
import { useAuth } from '../../../contexts';
import type { QAppManifest } from '../../../types';
import { t } from '../../../utils';
import './ContextMenu.css';

interface ContextMenuProps {
  x: number;
  y: number;
  app: QAppManifest;
  isPinned: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  onStart: () => void;
  onDelete?: () => void;
  onViewDetails: () => void;
  onEdit?: () => void;
}

export function ContextMenu({
  x,
  y,
  app,
  isPinned,
  onClose,
  onTogglePin,
  onStart,
  onDelete,
  onViewDetails,
  onEdit
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  // 调整位置确保菜单不超出屏幕
  const adjustedX = Math.min(x, window.innerWidth - 160);
  const adjustedY = Math.min(y, window.innerHeight - 200);

  // 判断是否可编辑：
  // 1. ID以custom-开头的自定义应用
  // 2. 从广场安装的应用，如果当前用户是作者
  const isCustomApp = app.id.startsWith('custom-');
  const isTestPreviewApp = app.id.startsWith('test-preview-');
  const isStoreApp = app.id.startsWith('store-') || !!(app as any).storeId;
  const isAuthor = user && (app as any).authorId && (app as any).authorId === user.id;
  const canEdit = isCustomApp || isAuthor;

  // 判断是否可卸载：
  // 1. 从广场安装的应用（store-开头或有storeId）
  // 2. 自定义应用（custom-开头）
  // 3. 测试预览应用（test-preview-开头）
  // 注意：官方内置应用不能卸载
  const isBuiltinApp = app.author === 'official';
  const canUninstall = !isBuiltinApp && (isStoreApp || isCustomApp || isTestPreviewApp);

  return (
    <div
      ref={menuRef}
      className="context-menu"
      style={{
        position: 'fixed',
        left: adjustedX,
        top: adjustedY
      }}
    >
      <div className="context-menu-item" onClick={onStart}>
        <span className="context-menu-icon">▶️</span>
        <span>{t('open') || '打开'}</span>
      </div>
      <div className="context-menu-item" onClick={onViewDetails}>
        <span className="context-menu-icon">ℹ️</span>
        <span>{t('view_details') || '详情'}</span>
      </div>
      <div className="context-menu-item" onClick={onTogglePin}>
        <span className="context-menu-icon">{isPinned ? '📍' : '📌'}</span>
        <span>{isPinned ? (t('unpin') || '取消置顶') : (t('pin') || '置顶')}</span>
      </div>
      {canEdit && (
        <>
          <div className="context-menu-divider" />
          <div className="context-menu-item" onClick={onEdit}>
            <span className="context-menu-icon">✏️</span>
            <span>{t('edit') || '编辑'}</span>
          </div>
        </>
      )}
      {canUninstall && (
        <>
          {!canEdit && <div className="context-menu-divider" />}
          <div className="context-menu-item danger" onClick={onDelete}>
            <span className="context-menu-icon">🗑️</span>
            <span>{t('uninstall') || '卸载'}</span>
          </div>
        </>
      )}
    </div>
  );
}

export default ContextMenu;
