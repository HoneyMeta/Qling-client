import { Link } from 'react-router-dom';
import { useLang } from './useLang';
import './QlingPages.css';

function PrivacyZh() {
  return (
    <>
      <p>蜂元科技(郑州)有限责任公司（以下简称"我们"）非常重视您的隐私保护。本隐私政策旨在向您说明我们如何收集、使用、存储和保护您的个人信息。请您在使用「轻灵助手」应用（以下简称"本应用"）前仔细阅读本政策。</p>
      <h2>一、我们收集的信息</h2>
      <p>为了向您提供服务，我们可能会收集以下信息：</p>
      <ul>
        <li><strong>账号信息</strong>：邮箱地址、用户名等注册信息（仅在您选择注册账号时收集）。</li>
        <li><strong>设备信息</strong>：操作系统类型和版本，用于提供兼容的服务。</li>
        <li><strong>应用使用数据</strong>：应用崩溃报告和基本使用统计，用于改善服务质量。</li>
        <li><strong>用户创建内容</strong>：您创建的 Q 应用数据（仅在您选择发布到广场时上传）。</li>
      </ul>
      <h2>二、我们不收集的信息</h2>
      <p>我们特别强调以下信息不会被收集或上传：</p>
      <ul>
        <li><strong>API Key</strong>：您配置的所有 AI 服务商 API Key 仅存储在本地设备上。</li>
        <li><strong>AI 对话内容</strong>：您与 AI 的对话直接发送到您选择的 AI 服务商，我们不经手也不存储。</li>
        <li><strong>系统文件数据</strong>：磁盘清理、内存优化等功能的操作数据仅在本地处理。</li>
      </ul>
      <h2>三、信息的使用</h2>
      <p>我们收集的信息将用于以下目的：</p>
      <ul>
        <li>提供、维护和改善本应用的核心功能。</li>
        <li>提供账号登录和 Q 应用广场服务。</li>
        <li>分析应用使用情况，优化用户体验。</li>
        <li>保障账号安全，防止欺诈行为。</li>
      </ul>
      <h2>四、信息的存储与保护</h2>
      <p>您的个人信息存储在安全的服务器上，我们采取了行业标准的安全措施来保护您的数据。本应用的核心设计原则是本地优先——大部分数据（包括 API Key、对话记录、应用配置）均存储在您的本地设备上。</p>
      <h2>五、第三方服务</h2>
      <p>本应用支持接入多家第三方 AI 服务商（如 OpenAI、Google、Anthropic 等）。当您使用这些服务时，您的对话数据将直接发送到对应的服务商，受其隐私政策约束。我们建议您阅读相关服务商的隐私政策。</p>
      <h2>六、您的权利</h2>
      <p>您对您的个人信息享有以下权利：</p>
      <ul>
        <li>访问、更正您的个人信息。</li>
        <li>删除您的账号及相关数据。</li>
        <li>随时卸载应用以清除所有本地数据。</li>
      </ul>
      <h2>七、政策更新</h2>
      <p>我们可能会不时更新本隐私政策。更新后的政策将在本页面发布。</p>
      <h2>八、联系我们</h2>
      <p>如果您对本隐私政策有任何疑问或建议，请通过以下方式联系我们：</p>
      <p>邮箱：<a href="mailto:dev@honeymeta.com">dev@honeymeta.com</a></p>
      <p>公司：蜂元科技(郑州)有限责任公司</p>
    </>
  );
}

function PrivacyEn() {
  return (
    <>
      <p>HoneyMeta Technology (Zhengzhou) Co., Ltd. ("we") takes your privacy seriously. This Privacy Policy explains how we collect, use, store, and protect your personal information. Please read this policy carefully before using QingBot ("the Application").</p>
      <h2>1. Information We Collect</h2>
      <p>To provide our services, we may collect the following information:</p>
      <ul>
        <li><strong>Account Information</strong>: Email address, username, and other registration details (only when you choose to create an account).</li>
        <li><strong>Device Information</strong>: Operating system type and version, used to provide compatible services.</li>
        <li><strong>Usage Data</strong>: Crash reports and basic usage statistics to improve service quality.</li>
        <li><strong>User-Created Content</strong>: Q-App data you create (uploaded only when you choose to publish to the Store).</li>
      </ul>
      <h2>2. Information We Do NOT Collect</h2>
      <p>We specifically emphasize that the following information is never collected or uploaded:</p>
      <ul>
        <li><strong>API Keys</strong>: All AI provider API Keys you configure are stored only on your local device.</li>
        <li><strong>AI Conversations</strong>: Your conversations with AI are sent directly to your chosen AI provider. We do not intercept or store them.</li>
        <li><strong>System File Data</strong>: Data from disk cleanup, memory optimization, and similar features is processed locally only.</li>
      </ul>
      <h2>3. How We Use Information</h2>
      <p>The information we collect is used for the following purposes:</p>
      <ul>
        <li>Providing, maintaining, and improving the core features of the Application.</li>
        <li>Providing account login and Q-App Store services.</li>
        <li>Analyzing usage patterns to optimize user experience.</li>
        <li>Ensuring account security and preventing fraud.</li>
      </ul>
      <h2>4. Data Storage and Protection</h2>
      <p>Your personal information is stored on secure servers with industry-standard security measures. The core design principle of this Application is local-first — most data (including API Keys, chat history, and app configurations) is stored on your local device.</p>
      <h2>5. Third-Party Services</h2>
      <p>This Application supports integration with multiple third-party AI providers (such as OpenAI, Google, Anthropic, etc.). When you use these services, your conversation data is sent directly to the respective provider and is subject to their privacy policies. We recommend reviewing the privacy policies of the providers you use.</p>
      <h2>6. Your Rights</h2>
      <p>You have the following rights regarding your personal information:</p>
      <ul>
        <li>Access and correct your personal information.</li>
        <li>Delete your account and associated data.</li>
        <li>Uninstall the Application at any time to remove all local data.</li>
      </ul>
      <h2>7. Policy Updates</h2>
      <p>We may update this Privacy Policy from time to time. Updated policies will be posted on this page.</p>
      <h2>8. Contact Us</h2>
      <p>If you have any questions or suggestions about this Privacy Policy, please contact us:</p>
      <p>Email: <a href="mailto:dev@honeymeta.com">dev@honeymeta.com</a></p>
      <p>Company: HoneyMeta Technology (Zhengzhou) Co., Ltd.</p>
    </>
  );
}

function QlingPrivacyPage() {
  const { lang, t } = useLang();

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
        <section className="ql-legal-hero">
          <h1>{t('隐私政策', 'Privacy Policy')}</h1>
          <p className="ql-legal-date">{t(
            '更新日期：2026 年 2 月 8 日 \u00a0|\u00a0 生效日期：2026 年 2 月 8 日',
            'Updated: February 8, 2026 \u00a0|\u00a0 Effective: February 8, 2026'
          )}</p>
        </section>

        <div className="ql-legal">
          {lang === 'zh' ? <PrivacyZh /> : <PrivacyEn />}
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

export default QlingPrivacyPage;
