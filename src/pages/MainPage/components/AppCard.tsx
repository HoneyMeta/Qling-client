// 应用卡片组件

import { useRef } from 'react';
import type { QAppManifest } from '../../../types';
import { t, i18n } from '../../../utils';
import { PLATFORMS } from '../../../types/qapp';
import { PlatformIcon } from '../../../components/PlatformIcon';
import { getOfficialAppIcon } from '../../../components/AppIcons';
import './AppCard.css';

interface AppCardProps {
  app: QAppManifest & { isPinned?: boolean; publishStatus?: string };
  onStart: (appId: string) => void;
  onContextMenu: (e: React.MouseEvent, app: QAppManifest) => void;
  onDragStart?: (e: React.DragEvent, index: number) => void;
  onDragOver?: (e: React.DragEvent, index: number) => void;
  onDragEnd?: () => void;
  index: number;
  hasUpdate?: boolean;
  onUpgradeClick?: (appId: string) => void;
}

/**
 * 获取发布状态的显示信息
 */
function getPublishStatusBadge(status?: string): { text: string; className: string } | null {
  if (!status) return null;

  switch (status) {
    case 'PENDING_REVIEW':
      return { text: t('status_pending_review') || '审核中', className: 'status-pending' };
    case 'APPROVED':
      return { text: t('status_approved') || '已通过', className: 'status-approved' };
    case 'REJECTED':
      return { text: t('status_rejected') || '已拒绝', className: 'status-rejected' };
    case 'DRAFT':
      return { text: t('status_draft') || '草稿', className: 'status-draft' };
    default:
      return null;
  }
}

/**
 * 获取应用的本地化名称
 */
function getLocalizedName(app: QAppManifest): string {
  if (app.i18n) {
    const lang = i18n.currentLanguage || 'zh-CN';
    if (app.i18n[lang]?.name) {
      return app.i18n[lang].name;
    }
    if (app.i18n['zh-CN']?.name) {
      return app.i18n['zh-CN'].name;
    }
  }
  return app.name;
}

/**
 * 获取应用的本地化描述
 */
function getLocalizedDesc(app: QAppManifest): string {
  if (app.i18n) {
    const lang = i18n.currentLanguage || 'zh-CN';
    if (app.i18n[lang]?.description) {
      return app.i18n[lang].description;
    }
    if (app.i18n['zh-CN']?.description) {
      return app.i18n['zh-CN'].description;
    }
  }
  return app.description;
}

export function AppCard({
  app,
  onStart,
  onContextMenu,
  onDragStart,
  onDragOver,
  onDragEnd,
  index,
  hasUpdate,
  onUpgradeClick
}: AppCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleClick = () => {
    onStart(app.id);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    onContextMenu(e, app);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onStart(app.id);
    }
  };

  const handleUpgradeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onUpgradeClick) {
      onUpgradeClick(app.id);
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    onDragStart?.(e, index);
    if (cardRef.current) {
      cardRef.current.classList.add('dragging');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    onDragOver?.(e, index);
  };

  const handleDragEnd = () => {
    if (cardRef.current) {
      cardRef.current.classList.remove('dragging');
    }
    onDragEnd?.();
  };

  const statusBadge = getPublishStatusBadge(app.publishStatus);
  const isOfficial = app.author === 'official';
  const platforms = app.platforms || [];

  // 检查图标是否是图片URL（base64或http/https）
  const isImageIcon = app.icon && (
    app.icon.startsWith('data:image/') ||
    app.icon.startsWith('http://') ||
    app.icon.startsWith('https://')
  );

  // 获取官方应用的 SVG 图标组件
  const OfficialIcon = isOfficial ? getOfficialAppIcon(app.id) : null;

  return (
    <div
      ref={cardRef}
      className={`app-card ${app.isPinned ? 'pinned' : ''}`}
      role="button"
      tabIndex={0}
      draggable
      aria-label={getLocalizedName(app)}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      {app.isPinned && <span className="pin-badge" title={t('pinned')}>📌</span>}
      {statusBadge && (
        <span className={`status-badge ${statusBadge.className}`} title={statusBadge.text}>
          {statusBadge.text}
        </span>
      )}
      {hasUpdate && (
        <span
          className="upgrade-badge"
          title={t('update_available') || '有可用更新'}
          onClick={handleUpgradeClick}
        >
          🔄
        </span>
      )}
      <div className="app-card-icon">
        {OfficialIcon ? (
          <OfficialIcon size={36} />
        ) : isImageIcon ? (
          <img src={app.icon} alt={getLocalizedName(app)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          app.icon
        )}
      </div>
      <span className="app-card-name">{getLocalizedName(app)}</span>
      <span className="app-card-desc">{getLocalizedDesc(app)}</span>

      {/* Platform and Official Badges */}
      <div className="app-card-badges">
        {isOfficial && (
          <span className="official-badge" title={t('official_app') || '官方应用'}>
            官方
          </span>
        )}
        {platforms.map((platform) => {
          const platformInfo = PLATFORMS[platform];
          if (platformInfo) {
            return (
              <span
                key={platform}
                className="platform-badge"
                title={platformInfo.name}
              >
                <PlatformIcon platform={platform} size={14} />
              </span>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}

/**
 * 添加应用卡片
 */
export function AddAppCard({ onClick }: { onClick: () => void }) {
  return (
    <div
      className="app-card app-card-add"
      role="button"
      tabIndex={0}
      aria-label={t('create_qapp')}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="app-card-icon">➕</div>
      <span className="app-card-name">{t('create_qapp_short') || '创建'}</span>
    </div>
  );
}

/**
 * 应用商店卡片
 */
export function StoreCard({ onClick }: { onClick: () => void }) {
  return (
    <div
      className="app-card app-card-add"
      role="button"
      tabIndex={0}
      aria-label={t('qapp_store')}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="app-card-icon">🏪</div>
      <span className="app-card-name">{t('qapp_store_short') || '广场'}</span>
    </div>
  );
}

export default AppCard;
