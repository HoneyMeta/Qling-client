import { Link } from 'react-router-dom';
import { useLang } from './useLang';
import './QlingPages.css';

function QlingAboutPage() {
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
            <Link to="/qling/support" className="ql-nav-link">{t('技术支持', 'Support')}</Link>
          </nav>
        </div>
      </header>

      <main className="ql-main">
        <section className="ql-about-hero">
          <h1>{t('关于我们', 'About Us')}</h1>
          <p>{t(
            '蜂元科技(郑州)有限责任公司致力于通过人工智能技术，为用户提供智能化的桌面工具与高效的工作体验。',
            'HoneyMeta Technology (Zhengzhou) Co., Ltd. is dedicated to providing intelligent desktop tools and efficient work experiences through AI technology.'
          )}</p>
        </section>

        <div className="ql-about-section">
          <h2>{t('我们的使命', 'Our Mission')}</h2>
          <p>{t(
            '我们相信，AI 技术应该让每个人的日常工作变得更简单、更高效。轻灵助手正是基于这一理念而诞生的——通过将前沿的 AI 能力与实用的系统工具相结合，为每一位桌面用户提供触手可及的智能体验。',
            'We believe AI technology should make everyone\'s daily work simpler and more efficient. QingBot was born from this vision — combining cutting-edge AI capabilities with practical system tools to deliver accessible intelligent experiences for every desktop user.'
          )}</p>
          <p>{t(
            '我们的目标是打造一个开放的桌面 AI 生态，让用户不仅能使用 AI 对话，还能通过 Q 应用平台创建和分享自己的智能工具。',
            'Our goal is to build an open desktop AI ecosystem where users can not only chat with AI, but also create and share their own intelligent tools through the Q-App platform.'
          )}</p>
        </div>

        <div className="ql-section ql-section-white">
          <div className="ql-container">
            <h2 className="ql-section-title">{t('我们的价值观', 'Our Values')}</h2>
            <p className="ql-section-desc">{t('以用户为中心，以技术为驱动，以安全为底线', 'User-centered, technology-driven, security-first')}</p>
            <div className="ql-about-values">
              <div className="ql-about-value">
                <h3>{t('用户至上', 'Users First')}</h3>
                <p>{t(
                  '始终以用户需求为核心，持续优化产品体验，确保每一个功能都能真正帮助到用户。',
                  'Always prioritize user needs, continuously optimize the product experience, and ensure every feature truly helps users.'
                )}</p>
              </div>
              <div className="ql-about-value">
                <h3>{t('技术驱动', 'Tech-Driven')}</h3>
                <p>{t(
                  '深耕人工智能技术，将前沿的 AI 能力转化为实用的桌面工具，让技术服务于人。',
                  'Deep expertise in AI technology, transforming cutting-edge AI capabilities into practical desktop tools that serve people.'
                )}</p>
              </div>
              <div className="ql-about-value">
                <h3>{t('隐私保护', 'Privacy Protection')}</h3>
                <p>{t(
                  '严格遵守数据保护法规，API Key 本地存储，确保用户数据的安全与隐私。',
                  'Strict compliance with data protection regulations. API Keys stored locally to ensure user data security and privacy.'
                )}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="ql-about-section">
          <h2>{t('联系我们', 'Contact Us')}</h2>
          <p>{t(
            '如果您有任何问题、建议或合作意向，欢迎通过以下方式联系我们：',
            'If you have any questions, suggestions, or partnership inquiries, feel free to contact us:'
          )}</p>
          <p>{t('邮箱', 'Email')}：<a href="mailto:dev@honeymeta.com">dev@honeymeta.com</a></p>
          <p>{t('公司', 'Company')}：{t('蜂元科技(郑州)有限责任公司', 'HoneyMeta Technology (Zhengzhou) Co., Ltd.')}</p>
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

export default QlingAboutPage;
