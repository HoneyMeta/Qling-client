import { Link } from 'react-router-dom';
import { useLang } from './useLang';
import './QlingPages.css';

function QlingPage() {
  const { t } = useLang();

  return (
    <div className="ql-page">
      {/* Header */}
      <header className="ql-header">
        <div className="ql-header-inner">
          <Link to="/qling" className="ql-brand">
            <div className="ql-brand-logo">Q</div>
            <span className="ql-brand-name">{t('轻灵助手', 'QingBot')}</span>
          </Link>
          <nav className="ql-nav">
            <Link to="/qling/support" className="ql-nav-link">{t('技术支持', 'Support')}</Link>
            <Link to="/qling/about" className="ql-nav-link">{t('关于我们', 'About')}</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="ql-hero">
        <div className="ql-hero-inner">
          <div className="ql-hero-badge">{t('AI 驱动的桌面助手', 'AI-Powered Desktop Assistant')}</div>
          <h1 className="ql-hero-title">{t('你的智能桌面伙伴', 'Your Smart Desktop Companion')}</h1>
          <p className="ql-hero-subtitle">
            {t(
              '集 AI 对话、系统优化、应用管理于一体的桌面助手。\n支持 Windows 和 macOS，让你的电脑更智能、更高效。',
              'An all-in-one desktop assistant with AI chat, system optimization, and app management.\nAvailable on Windows and macOS — make your computer smarter and more efficient.'
            )}
          </p>
          <div className="ql-hero-actions">
            <a href="" className="ql-btn ql-btn-primary">
              <svg className="ql-download-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 12l-.94-1.06L0 13h3V12zm18 0v1h3l-2.06-2.06L21 12zM12 0C8.1 0 4.56 1.83 2.18 4.74L3.6 6.03C5.65 3.52 8.64 2 12 2s6.35 1.52 8.4 4.03l1.42-1.29C19.44 1.83 15.9 0 12 0zM12 22c3.9 0 7.44-1.83 9.82-4.74l-1.42-1.29C18.35 18.48 15.36 20 12 20s-6.35-1.52-8.4-4.03l-1.42 1.29C4.56 20.17 8.1 22 12 22z"/><rect x="0" y="11" width="24" height="2" rx="1"/><path d="M11 2h2v20h-2z"/></svg>
              {t('下载 Windows 版', 'Download for Windows')}
            </a>
            <a href="" className="ql-btn ql-btn-secondary">
              <svg className="ql-download-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
              {t('下载 macOS 版', 'Download for macOS')}
            </a>
          </div>
        </div>
      </section>

      <main className="ql-main" style={{ paddingTop: 0 }}>
        {/* Features */}
        <section className="ql-section">
          <div className="ql-container">
            <h2 className="ql-section-title">{t('核心功能', 'Core Features')}</h2>
            <p className="ql-section-desc">
              {t('强大的 AI 能力与实用系统工具，全面提升你的桌面体验。', 'Powerful AI capabilities and practical system tools to enhance your desktop experience.')}
            </p>
            <div className="ql-feature-grid">
              {[
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>), title: t('AI 智能对话', 'AI Smart Chat'), desc: t('接入多家主流 AI 服务商，支持文字、图片多模态交互，随时获取智能回答。', 'Connect to multiple AI providers with text and image multimodal interaction.') },
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>), title: t('系统优化', 'System Optimization'), desc: t('磁盘清理、内存优化、注册表清理，让你的电脑保持最佳状态。', 'Disk cleanup, memory optimization, and registry cleaning to keep your PC in top shape.') },
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>), title: t('Q 应用生态', 'Q-App Ecosystem'), desc: t('创建、安装和分享 Q 应用，用 AI 对话即可生成自定义工具界面。', 'Create, install, and share Q-Apps. Generate custom tool interfaces with AI chat.') },
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>), title: t('多服务商支持', 'Multi-Provider Support'), desc: t('支持 OpenAI、Gemini、DeepSeek、Anthropic 等多家 AI 服务商，自由切换。', 'Support OpenAI, Gemini, DeepSeek, Anthropic and more. Switch freely between providers.') },
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>), title: t('隐私安全', 'Privacy & Security'), desc: t('API Key 仅存储在本地，数据不上传任何服务器，你的隐私由你掌控。', 'API keys stored locally only. No data uploaded to any server. Your privacy, your control.') },
                { icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>), title: t('一键召唤', 'Quick Summon'), desc: t('全局快捷键随时呼出迷你对话窗口，无需切换应用即可与 AI 交流。', 'Global shortcut to summon a mini chat window anytime, without switching apps.') },
              ].map((f, i) => (
                <div className="ql-feature" key={i}>
                  <div className="ql-feature-icon">{f.icon}</div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="ql-section ql-section-white">
          <div className="ql-container">
            <h2 className="ql-section-title">{t('快速上手', 'Get Started')}</h2>
            <p className="ql-section-desc">
              {t('三步开启你的智能桌面体验', 'Three steps to your smart desktop experience')}
            </p>
            <div className="ql-steps">
              {[
                { num: '1', title: t('下载安装', 'Download & Install'), desc: t('选择适合你系统的版本，下载并完成安装。', 'Choose the version for your system, download and install.') },
                { num: '2', title: t('配置 AI 服务', 'Configure AI'), desc: t('选择 AI 服务商，输入 API Key 或登录账号即可使用。', 'Select an AI provider, enter your API Key or log in to start.') },
                { num: '3', title: t('开始使用', 'Start Using'), desc: t('与 AI 对话、优化系统、探索 Q 应用生态。', 'Chat with AI, optimize your system, and explore Q-Apps.') },
              ].map((s) => (
                <div className="ql-step" key={s.num}>
                  <div className="ql-step-num">{s.num}</div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="ql-section">
          <div className="ql-container">
            <h2 className="ql-section-title">{t('常见问题', 'FAQ')}</h2>
            <p className="ql-section-desc">
              {t('关于轻灵助手，你可能想知道的', 'What you might want to know about QingBot')}
            </p>
            <div className="ql-faq-list">
              {[
                { q: t('支持哪些操作系统？', 'Which operating systems are supported?'), a: t('目前支持 Windows 10/11 和 macOS 12 及以上版本。', 'Currently supports Windows 10/11 and macOS 12 or later.') },
                { q: t('需要付费吗？', 'Is it free?'), a: t('轻灵助手本身免费使用。AI 对话功能需要配置 AI 服务商的 API Key，相关费用由各服务商收取；也可登录账号使用我们提供的免费额度。', 'QingBot itself is free. AI chat requires an API Key from AI providers (fees charged by them), or you can log in to use our free quota.') },
                { q: t('API Key 安全吗？', 'Is my API Key safe?'), a: t('完全安全。API Key 仅存储在你的本地设备上，不会上传到任何服务器。所有 AI 请求直接从你的设备发送到 AI 服务商。', 'Completely safe. API Keys are stored only on your local device and never uploaded. All AI requests go directly from your device to the AI provider.') },
                { q: t('什么是 Q 应用？', 'What are Q-Apps?'), a: t('Q 应用是轻灵助手的扩展应用生态。你可以通过 AI 对话快速创建自定义工具界面，也可以从 Q 应用广场下载其他用户分享的应用。', 'Q-Apps are the extension ecosystem of QingBot. You can quickly create custom tool interfaces through AI chat, or download apps shared by other users from the Q-App Store.') },
                { q: t('如何更新应用？', 'How to update?'), a: t('应用内会自动检测新版本并提示更新，你也可以从官网下载最新版本手动安装。', 'The app automatically detects new versions and prompts for updates. You can also download the latest version from the website.') },
              ].map((item, i) => (
                <details className="ql-faq-item" key={i}>
                  <summary>{item.q}</summary>
                  <div className="ql-faq-answer">{item.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Download CTA */}
        <section className="ql-section ql-section-white">
          <div className="ql-container" style={{ textAlign: 'center' }}>
            <h2 className="ql-section-title">{t('立即下载', 'Download Now')}</h2>
            <p className="ql-section-desc">
              {t('免费下载，即刻体验智能桌面助手', 'Free download — experience your smart desktop assistant today')}
            </p>
            <div className="ql-hero-actions">
              <a href="" className="ql-btn ql-btn-primary">
                <svg className="ql-download-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 12l-.94-1.06L0 13h3V12zm18 0v1h3l-2.06-2.06L21 12zM12 0C8.1 0 4.56 1.83 2.18 4.74L3.6 6.03C5.65 3.52 8.64 2 12 2s6.35 1.52 8.4 4.03l1.42-1.29C19.44 1.83 15.9 0 12 0zM12 22c3.9 0 7.44-1.83 9.82-4.74l-1.42-1.29C18.35 18.48 15.36 20 12 20s-6.35-1.52-8.4-4.03l-1.42 1.29C4.56 20.17 8.1 22 12 22z"/><rect x="0" y="11" width="24" height="2" rx="1"/><path d="M11 2h2v20h-2z"/></svg>
                {t('下载 Windows 版', 'Download for Windows')}
              </a>
              <a href="" className="ql-btn ql-btn-secondary">
                <svg className="ql-download-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
                {t('下载 macOS 版', 'Download for macOS')}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="ql-footer">
        <div className="ql-footer-inner">
          <div>
            <div className="ql-footer-brand">
              <div className="ql-brand-logo" style={{ width: 28, height: 28, fontSize: 15 }}>Q</div>
              <span className="ql-brand-name">{t('轻灵助手', 'QingBot')}</span>
            </div>
            <p className="ql-footer-company">{t('蜂元科技(郑州)有限责任公司', 'HoneyMeta Technology (Zhengzhou) Co., Ltd.')}</p>
            <p className="ql-footer-copyright">&copy; {new Date().getFullYear()} {t('蜂元科技(郑州)有限责任公司 版权所有', 'HoneyMeta Technology. All rights reserved.')}</p>
          </div>
          <div className="ql-footer-links">
            <div className="ql-footer-col">
              <h4>{t('产品', 'Product')}</h4>
              <Link to="/qling">{t('首页', 'Home')}</Link>
              <Link to="/qling/support">{t('技术支持', 'Support')}</Link>
            </div>
            <div className="ql-footer-col">
              <h4>{t('法律', 'Legal')}</h4>
              <Link to="/qling/privacy">{t('隐私政策', 'Privacy Policy')}</Link>
              <Link to="/qling/terms">{t('用户协议', 'Terms of Service')}</Link>
            </div>
            <div className="ql-footer-col">
              <h4>{t('关于', 'About')}</h4>
              <Link to="/qling/about">{t('关于我们', 'About Us')}</Link>
              <a href="mailto:dev@honeymeta.com">dev@honeymeta.com</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default QlingPage;
