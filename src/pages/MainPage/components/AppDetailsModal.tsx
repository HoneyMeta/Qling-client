// 应用详情模态框组件

import { useEffect } from 'react';
import type { QAppManifest } from '../../../types';
import { t, i18n } from '../../../utils';
import { PLATFORMS } from '../../../types/qapp';
import type { AppUpdateInfo } from '../../../services/AppUpdateService';
import { PlatformIcon } from '../../../components/PlatformIcon';
import './AppDetailsModal.css';

interface AppDetailsModalProps {
  app: QAppManifest;
  onClose: () => void;
  updateInfo?: AppUpdateInfo | null;
  onInstallUpdate?: (appId: string) => void;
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

export function AppDetailsModal({ app, onClose, updateInfo, onInstallUpdate }: AppDetailsModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleInstallUpdate = () => {
    if (onInstallUpdate && updateInfo) {
      onInstallUpdate(app.id);
    }
  };

  const isOfficial = app.author === 'official';
  const platforms = app.platforms || [];
  const permissions = app.permissions || [];
  const hasUpdate = updateInfo?.hasUpdate || false;

  // 检查图标是否是图片URL（base64或http/https）
  const isImageIcon = app.icon && (
    app.icon.startsWith('data:image/') ||
    app.icon.startsWith('http://') ||
    app.icon.startsWith('https://')
  );

  return (
    <div className="app-details-backdrop" onClick={handleBackdropClick}>
      <div className="app-details-modal">
        <button className="app-details-close" onClick={onClose} aria-label={t('close') || '关闭'}>
          ✕
        </button>

        <div className="app-details-header">
          <div className="app-details-icon">
            {isImageIcon ? (
              <img src={app.icon} alt={getLocalizedName(app)} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }} />
            ) : (
              app.icon
            )}
          </div>
          <div className="app-details-title-section">
            <h2 className="app-details-title">{getLocalizedName(app)}</h2>
            {isOfficial && (
              <span className="app-details-official-badge">
                {t('official_app') || '官方应用'}
              </span>
            )}
          </div>
        </div>

        <div className="app-details-body">
          {hasUpdate && (
            <div className="app-details-update-banner">
              <div className="app-details-update-info">
                <span className="app-details-update-icon">🔄</span>
                <div className="app-details-update-text">
                  <strong>{t('update_available') || '有可用更新'}</strong>
                  <p>
                    {t('current_version') || '当前版本'}: {updateInfo?.currentVersion} → {updateInfo?.availableVersion}
                  </p>
                </div>
              </div>
              <button className="app-details-update-button" onClick={handleInstallUpdate}>
                {t('install_update') || '安装更新'}
              </button>
            </div>
          )}

          <div className="app-details-section">
            <h3 className="app-details-section-title">{t('description') || '描述'}</h3>
            <p className="app-details-description">{getLocalizedDesc(app)}</p>
          </div>

          <div className="app-details-section">
            <h3 className="app-details-section-title">{t('version') || '版本'}</h3>
            <p className="app-details-text">{app.version}</p>
          </div>

          <div className="app-details-section">
            <h3 className="app-details-section-title">{t('author') || '作者'}</h3>
            <p className="app-details-text">{app.author}</p>
          </div>

          {platforms.length > 0 && (
            <div className="app-details-section">
              <h3 className="app-details-section-title">{t('supported_platforms_label') || '支持平台'}</h3>
              <div className="app-details-platforms">
                {platforms.map((platform) => {
                  const platformInfo = PLATFORMS[platform];
                  if (platformInfo) {
                    return (
                      <span key={platform} className="app-details-platform-item">
                        <span className="app-details-platform-icon">
                          <PlatformIcon platform={platform} size={18} />
                        </span>
                        <span className="app-details-platform-name">{platformInfo.name}</span>
                      </span>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          )}

          {permissions.length > 0 && (
            <div className="app-details-section">
              <h3 className="app-details-section-title">{t('permissions') || '权限'}</h3>
              <ul className="app-details-permissions">
                {permissions.map((permission, index) => (
                  <li key={index} className="app-details-permission-item">
                    {permission}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AppDetailsModal;
