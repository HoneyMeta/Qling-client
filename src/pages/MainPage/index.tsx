// 主页面组件

import { useState, useEffect } from 'react';
import { useApp } from '../../contexts';
import { TitleBar, AppsGrid, ChatArea, SystemMonitor, WelcomeMessage } from './components';
import { AppCreatorPage } from '../AppCreatorPage';
import { QAppStorePage } from '../QAppStorePage';
import { LoginModal } from '../../components/LoginModal';
import './MainPage.css';

type PageView = 'home' | 'app' | 'creator' | 'store';

export function MainPage() {
  const { currentAppId } = useApp();
  const [pageView, setPageView] = useState<PageView>('home');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);

  // 当有当前应用时，显示应用页面
  const showAppPage = currentAppId !== null;

  // 判断当前应用是否是测试预览应用
  const isTestPreviewApp = currentAppId?.startsWith('test-preview-') || false;

  const handleShowCreator = () => {
    setEditingAppId(null);
    setPageView('creator');
  };

  const handleShowStore = () => {
    setPageView('store');
  };

  const handleShowHome = () => {
    setEditingAppId(null);
    setPageView('home');
  };

  const handleEditApp = (appId: string) => {
    setEditingAppId(appId);
    setPageView('creator');
  };

  // 监听打开登录弹窗事件
  useEffect(() => {
    const handleOpenLogin = () => setShowLoginModal(true);
    window.addEventListener('open-login-modal', handleOpenLogin);
    return () => window.removeEventListener('open-login-modal', handleOpenLogin);
  }, []);

  return (
    <div className="main-page">
      <TitleBar />

      <div className="main-content">
        {/* 主页 - 应用网格 */}
        {!showAppPage && pageView === 'home' && (
          <div className="page page-home">
            <div className="home-layout">
              <div className="home-sidebar">
                <SystemMonitor />
              </div>
              <div className="home-main">
                <WelcomeMessage />
                <AppsGrid
                  onShowCreator={handleShowCreator}
                  onShowStore={handleShowStore}
                  onEditApp={handleEditApp}
                />
              </div>
            </div>
          </div>
        )}

        {/* 应用页面 - 聊天界面 */}
        {showAppPage && (
          <div className="page page-app">
            <ChatArea />
          </div>
        )}

        {/* 创建应用页面 - 测试预览时保持挂载但隐藏，避免状态丢失 */}
        {(pageView === 'creator' && (!showAppPage || isTestPreviewApp)) && (
          <div
            className="page page-creator"
            style={isTestPreviewApp ? {
              visibility: 'hidden',
              position: 'absolute',
              pointerEvents: 'none',
              width: '100%',
              height: '100%'
            } : undefined}
          >
            <AppCreatorPage onBack={handleShowHome} editingAppId={editingAppId} />
          </div>
        )}

        {/* 应用商店页面 */}
        {!showAppPage && pageView === 'store' && (
          <div className="page page-store">
            <QAppStorePage onBack={handleShowHome} />
          </div>
        )}
      </div>

      {/* 登录弹窗 */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </div>
  );
}

export default MainPage;
