import { Link } from 'react-router-dom';
import { useLang } from './useLang';
import './QlingPages.css';

function QlingSupportPage() {
  const { t } = useLang();

  return (
    <div className="ql-page">
      <header className="ql-header">
        <div className="ql-header-inner">
          <Link to="/qling" className="ql-brand">
            <div className="ql-brand-logo">Q</div>
            <span className="ql-brand-name">{t('轻灵助手', 'QingBot')}</span>
          </Link>
          <nav className="ql-nav">
            <Link to="/qling" className="ql-nav-link">{t('首页', 'Home')}</Link>
            <Link to="/qling/about" className="ql-nav-link">{t('关于我们', 'About')}</Link>
          </nav>
        </div>
      </header>

      <main className="ql-main">
        <div className="ql-container">
          <h1 className="ql-page-title">{t('技术支持', 'Support')}</h1>
          <p className="ql-page-desc">{t(
            '如果您在使用轻灵助手时遇到任何问题，我们随时为您提供帮助。',
            'If you encounter any issues while using QingBot, we are here to help.'
          )}</p>

          <div className="ql-card-grid">
            <div className="ql-card">
              <div className="ql-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
              </div>
              <h3>{t('邮件支持', 'Email Support')}</h3>
              <p>{t(
                '发送邮件至我们的技术支持邮箱，我们将在 24 小时内回复。',
                'Send an email to our support team. We will reply within 24 hours.'
              )}</p>
              <a href="mailto:dev@honeymeta.com" className="ql-link">dev@honeymeta.com →</a>
            </div>
            <div className="ql-card">
              <div className="ql-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <h3>{t('常见问题', 'FAQ')}</h3>
              <p>{t(
                '查看下方常见问题列表，快速找到您需要的答案。',
                'Check the FAQ list below to quickly find the answers you need.'
              )}</p>
              <a href="#faq" className="ql-link">{t('查看 FAQ →', 'View FAQ →')}</a>
            </div>
            <div className="ql-card">
              <div className="ql-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              </div>
              <h3>{t('应用内反馈', 'In-App Feedback')}</h3>
              <p>{t(
                '在应用设置页面中提交反馈，直接向我们报告问题或提出建议。',
                'Submit feedback in the app settings page to report issues or make suggestions directly.'
              )}</p>
            </div>
          </div>

          <section className="ql-faq" id="faq">
            <h2 className="ql-section-title">{t('常见问题', 'FAQ')}</h2>
            <div className="ql-faq-list">
              {[
                { q: t('如何配置 AI 服务？', 'How to configure AI services?'), a: t('打开设置页面，在「模型服务」中选择 AI 服务商（如 OpenAI、Gemini 等），输入对应的 API Key 即可。API Key 仅存储在本地。', 'Open Settings, select an AI provider (e.g., OpenAI, Gemini) in "Model Services", and enter the corresponding API Key. Keys are stored locally only.') },
                { q: t('支持哪些 AI 服务商？', 'Which AI providers are supported?'), a: t('目前支持 OpenAI、Google Gemini、DeepSeek、Anthropic Claude、Groq、Mistral、xAI、Perplexity、Together AI 以及本地 Ollama 等。', 'Currently supports OpenAI, Google Gemini, DeepSeek, Anthropic Claude, Groq, Mistral, xAI, Perplexity, Together AI, and local Ollama.') },
                { q: t('如何使用一键召唤功能？', 'How to use Quick Summon?'), a: t('在设置中配置快捷键（默认 Alt+O），按下快捷键即可随时呼出迷你对话窗口，无需切换到主窗口。', 'Configure the shortcut in Settings (default Alt+O). Press the shortcut to summon the mini chat window anytime without switching to the main window.') },
                { q: t('Q 应用如何创建？', 'How to create Q-Apps?'), a: t('点击主页的「创建」按钮，选择创建方式（AI 对话生成、上传 HTML 或自定义 AI 逻辑），按照引导即可完成创建。', 'Click the "Create" button on the home page, choose a creation method (AI chat generation, upload HTML, or custom AI logic), and follow the guide.') },
                { q: t('应用无法启动怎么办？', 'What if the app won\'t start?'), a: t('请尝试以管理员身份运行，或检查系统是否满足最低要求（Windows 10+ / macOS 12+）。如问题持续，请通过邮件联系我们。', 'Try running as administrator, or check if your system meets minimum requirements (Windows 10+ / macOS 12+). If the issue persists, contact us via email.') },
                { q: t('如何更新到最新版本？', 'How to update to the latest version?'), a: t('应用会自动检测新版本并提示更新。您也可以从官网下载最新安装包覆盖安装。', 'The app automatically detects new versions and prompts for updates. You can also download the latest installer from the website.') },
              ].map((item, i) => (
                <details className="ql-faq-item" key={i}>
                  <summary>{item.q}</summary>
                  <div className="ql-faq-answer">{item.a}</div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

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

export default QlingSupportPage;
