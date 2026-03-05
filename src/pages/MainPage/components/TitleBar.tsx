// 标题栏组件

import { useState, useRef, useEffect } from 'react';
import { useAuth, useApp } from '../../../contexts';
import { t } from '../../../utils';
import './TitleBar.css';

interface UserMenuProps {
  anchorEl: HTMLElement;
  onClose: () => void;
}

function UserMenu({ anchorEl, onClose }: UserMenuProps) {
  const { user, logout } = useAuth();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && e.target !== anchorEl) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener('click', handleClickOutside), 0);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [anchorEl, onClose]);

  const rect = anchorEl.getBoundingClientRect();

  const handleSettings = () => {
    window.electronAPI?.openSettingsWindow?.();
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="user-menu"
      style={{
        position: 'fixed',
        top: rect.bottom + 4,
        right: window.innerWidth - rect.right
      }}
    >
      <div className="user-menu-header">
        <span className="user-menu-avatar">{user?.avatar || '👤'}</span>
        <div className="user-menu-info">
          <span className="user-menu-name">{user?.nickname || user?.username || '用户'}</span>
          <span className="user-menu-email">{user?.email || user?.phone || ''}</span>
        </div>
      </div>
      <div className="user-menu-divider" />
      <div className="user-menu-item" onClick={handleSettings}>
        {t('settings') || '设置'}
      </div>
      <div className="user-menu-item danger" onClick={handleLogout}>
        {t('logout') || '退出登录'}
      </div>
    </div>
  );
}

export function TitleBar() {
  const { user, isLoggedIn } = useAuth();
  const { syncPublishedAppsStatus } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  const handleUserClick = () => {
    if (isLoggedIn) {
      setShowMenu(prev => !prev);
    } else {
      // 打开登录弹窗
      window.dispatchEvent(new CustomEvent('open-login-modal'));
    }
  };

  const handleSettings = () => {
    window.electronAPI?.openSettingsWindow?.();
  };

  const handleSyncStatus = async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    try {
      await syncPublishedAppsStatus();
      // 可以添加一个成功提示
      console.log('状态同步完成');
    } catch (e) {
      console.error('状态同步失败:', e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleMinimize = () => {
    window.electronAPI?.minimize?.();
  };

  const handleMaximize = () => {
    window.electronAPI?.maximize?.();
  };

  const handleClose = () => {
    window.electronAPI?.close?.();
  };

  return (
    <div className="titlebar draggable">
      <div className="titlebar-left">
        <img src="/src/assets/logo.png" alt="Logo" style={{ width: '24px', height: '24px', borderRadius: '6px', marginRight: '8px' }} />
        <span className="app-title">{t('app_title') || '轻灵助手'}</span>
      </div>

      <div className="titlebar-right no-drag">
        <div
          ref={userRef}
          className={`titlebar-user ${isLoggedIn ? 'logged-in' : ''}`}
          onClick={handleUserClick}
        >
          <span className="titlebar-user-avatar">{user?.avatar || '👤'}</span>
          <span className="titlebar-user-name">
            {isLoggedIn ? (user?.nickname || user?.username || '用户') : (t('local_user') || '本地用户')}
          </span>
        </div>

        {isLoggedIn && (
          <button
            className="titlebar-sync-btn"
            onClick={handleSyncStatus}
            disabled={isSyncing}
            title={t('sync_app_status') || '同步应用状态'}
          >
            {isSyncing ? '🔄' : '🔃'}
          </button>
        )}

        <button className="titlebar-settings-btn" onClick={handleSettings} title={t('settings') || '设置'}>
          ⚙️
        </button>

        <div className="titlebar-buttons">
          <button className="titlebar-btn minimize" onClick={handleMinimize} title={t('minimize_to_tray')}>
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect y="5" width="12" height="2" fill="currentColor" />
            </svg>
          </button>
          <button className="titlebar-btn maximize" onClick={handleMaximize} title={t('maximize')}>
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect x="1" y="1" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          <button className="titlebar-btn close" onClick={handleClose} title={t('close')}>
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
      </div>

      {showMenu && userRef.current && (
        <UserMenu anchorEl={userRef.current} onClose={() => setShowMenu(false)} />
      )}
    </div>
  );
}

export default TitleBar;
