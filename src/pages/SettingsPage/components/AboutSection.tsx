// 关于页面区块

import { Bot, RefreshCw, Github } from 'lucide-react';
import { t } from '../../../utils';

export function AboutSection() {
  const version = '1.0.0'; // 从 package.json 获取
  const buildDate = new Date().toLocaleDateString();

  const handleCheckUpdate = () => {
    // 检查更新
    window.electronAPI?.checkForUpdates?.();
  };

  const handleOpenGitHub = () => {
    window.open('https://github.com/example/qling', '_blank');
  };

  return (
    <div className="about-section">
      <div className="settings-section">
        <div className="about-header">
          <div className="about-logo">
            <img src="/src/assets/logo.png" alt="Logo" style={{ width: '72px', height: '72px', borderRadius: '16px' }} />
          </div>
          <div className="about-info">
            <h2 className="about-name">轻灵助手 QingBot</h2>
            <p className="about-version">v{version}</p>
          </div>
        </div>

        <div className="about-desc">
          <p>{t('about_desc') || 'Qling 是一款智能桌面助手，集成多种 AI 服务，帮助您提高工作效率。'}</p>
        </div>

        <div className="about-actions">
          <button className="setting-btn secondary about-btn" onClick={handleCheckUpdate}>
            <RefreshCw size={16} />
            <span>{t('check_update') || '检查更新'}</span>
          </button>
          <button className="setting-btn secondary about-btn" onClick={handleOpenGitHub}>
            <Github size={16} />
            <span>GitHub</span>
          </button>
        </div>

        <div className="about-footer">
          <p className="about-copyright">© 2024 Qling Team. All rights reserved.</p>
          <p className="about-build">{t('build_date') || '构建日期'}: {buildDate}</p>
        </div>
      </div>

      <style>{`
        .about-header {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 24px;
        }

        .about-logo {
          width: 72px;
          height: 72px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 16px;
          overflow: hidden;
        }

        .about-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .about-name {
          font-size: 24px;
          font-weight: 600;
          color: #1E293B;
          margin: 0;
        }

        .about-version {
          font-size: 14px;
          color: #64748B;
          margin: 0;
        }

        .about-desc {
          margin-bottom: 24px;
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .about-desc p {
          margin: 0;
          font-size: 14px;
          color: #64748B;
          line-height: 1.6;
        }

        .about-actions {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
        }

        .about-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .about-footer {
          padding-top: 16px;
          border-top: 1px solid #E2E8F0;
        }

        .about-copyright,
        .about-build {
          font-size: 12px;
          color: #94A3B8;
          margin: 4px 0;
        }
      `}</style>
    </div>
  );
}

export default AboutSection;
