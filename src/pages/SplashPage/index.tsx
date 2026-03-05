// 启动画面组件

import './SplashPage.css';

export function SplashPage() {
  return (
    <div className="splash-page">
      <div className="splash-logo">
        <img src="/src/assets/logo.png" alt="Logo" style={{ width: '80px', height: '80px', borderRadius: '16px' }} />
      </div>

      <h1 className="splash-title">轻灵助手</h1>
      <p className="splash-subtitle">正在启动...</p>

      <div className="splash-loading">
        <div className="loading-dot"></div>
        <div className="loading-dot"></div>
        <div className="loading-dot"></div>
      </div>

      <span className="splash-version">v1.0.0</span>
    </div>
  );
}

export default SplashPage;
