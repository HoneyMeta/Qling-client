// 登录弹窗组件

import { useState, useCallback, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { qlingAuth } from '../../services/QlingAuth';
import { t } from '../../utils/i18n';
import './LoginModal.css';

type TabType = 'login' | 'register' | 'forgot';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

// 密码强度检查
interface PasswordStrength {
  score: number; // 0-4
  label: string;
  color: string;
  tips: string[];
}

function checkPasswordStrength(password: string): PasswordStrength {
  const tips: string[] = [];
  let score = 0;

  if (password.length >= 8) {
    score++;
  } else {
    tips.push('至少8个字符');
  }

  if (/[a-z]/.test(password)) {
    score++;
  } else {
    tips.push('包含小写字母');
  }

  if (/[A-Z]/.test(password)) {
    score++;
  } else {
    tips.push('包含大写字母');
  }

  if (/[0-9]/.test(password)) {
    score++;
  } else {
    tips.push('包含数字');
  }

  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score++;
  }

  const labels = ['弱', '弱', '中', '强', '很强'];
  const colors = ['#EF4444', '#F59E0B', '#EAB308', '#22C55E', '#10B981'];

  return {
    score: Math.min(score, 4),
    label: labels[Math.min(score, 4)],
    color: colors[Math.min(score, 4)],
    tips: tips.slice(0, 3)
  };
}

export function LoginModal({ isOpen, onClose, onSuccess }: LoginModalProps) {
  const { login, register, resetPassword } = useAuth();
  const [currentTab, setCurrentTab] = useState<TabType>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // 登录表单
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // 注册表单
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerCode, setRegisterCode] = useState('');
  const [registerUsername, setRegisterUsername] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerPasswordConfirm, setRegisterPasswordConfirm] = useState('');

  // 忘记密码表单
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotPassword, setForgotPassword] = useState('');

  const [codeCountdown, setCodeCountdown] = useState(0);

  // 密码可见性
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showRegisterConfirm, setShowRegisterConfirm] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // 密码强度
  const registerPasswordStrength = useMemo(
    () => checkPasswordStrength(registerPassword),
    [registerPassword]
  );
  const forgotPasswordStrength = useMemo(
    () => checkPasswordStrength(forgotPassword),
    [forgotPassword]
  );

  const handleLogin = useCallback(async () => {
    if (!loginIdentifier || !loginPassword) {
      setError(t('form_incomplete'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await login(loginIdentifier, loginPassword);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(err.message || t('login_failed'));
    } finally {
      setIsLoading(false);
    }
  }, [loginIdentifier, loginPassword, login, onSuccess, onClose]);

  const handleRegister = useCallback(async () => {
    if (!registerEmail || !registerCode || !registerUsername || !registerPassword) {
      setError(t('form_incomplete'));
      return;
    }

    if (registerPassword !== registerPasswordConfirm) {
      setError(t('password_mismatch'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await register(registerEmail, registerUsername, registerPassword, registerCode);
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(err.message || t('register_failed'));
    } finally {
      setIsLoading(false);
    }
  }, [registerEmail, registerCode, registerUsername, registerPassword, registerPasswordConfirm, register, onSuccess, onClose]);

  const handleSendCode = useCallback(async (email: string, type: 'register' | 'forgot') => {
    if (!email) {
      setError(t('email_required'));
      return;
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(t('email_invalid'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 使用 qlingAuth 服务发送验证码
      const codeType = type === 'register' ? 'REGISTER' : 'PASSWORD_RESET';
      await qlingAuth.sendVerificationCode(email, codeType);

      // 开始倒计时
      setCodeCountdown(60);
      const timer = setInterval(() => {
        setCodeCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      setError(err.message || t('send_code_failed'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleResetPassword = useCallback(async () => {
    if (!forgotEmail || !forgotCode || !forgotPassword) {
      setError(t('form_incomplete'));
      return;
    }

    // 检查密码强度
    if (forgotPasswordStrength.score < 2) {
      setError(t('password_weak'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await resetPassword(forgotEmail, forgotCode, forgotPassword);
      // 重置成功，切换到登录页
      setCurrentTab('login');
      setForgotEmail('');
      setForgotCode('');
      setForgotPassword('');
      setError('');
      // 可以显示成功提示
    } catch (err: any) {
      setError(err.message || t('reset_failed'));
    } finally {
      setIsLoading(false);
    }
  }, [forgotEmail, forgotCode, forgotPassword, forgotPasswordStrength.score, resetPassword]);

  const switchTab = useCallback((tab: TabType) => {
    setCurrentTab(tab);
    setError('');
  }, []);

  if (!isOpen) return null;

  return (
    <div className="login-modal-overlay" onClick={onClose}>
      <div className="login-modal" onClick={e => e.stopPropagation()}>
        <div className="login-modal-gradient" />

        <button className="login-modal-close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="login-modal-header">
          <div className="login-logo">
            <img src="/src/assets/logo.png" alt="Logo" style={{ width: '56px', height: '56px', borderRadius: '12px' }} />
          </div>
          <h2>{currentTab === 'forgot' ? t('reset_password') : t('app_title')}</h2>
          <p className="login-subtitle">
            {currentTab === 'forgot' ? t('reset_subtitle') : t('login_subtitle')}
          </p>
        </div>

        <div className="login-modal-body">
          {currentTab !== 'forgot' && (
            <div className="login-tabs">
              <button
                className={`login-tab ${currentTab === 'login' ? 'active' : ''}`}
                onClick={() => switchTab('login')}
              >
                {t('login')}
              </button>
              <button
                className={`login-tab ${currentTab === 'register' ? 'active' : ''}`}
                onClick={() => switchTab('register')}
              >
                {t('register')}
              </button>
            </div>
          )}

          {/* 登录表单 */}
          {currentTab === 'login' && (
            <div className="login-form-container">
              <div className="form-group">
                <label className="form-label">{t('email_username_label')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={loginIdentifier}
                  onChange={e => setLoginIdentifier(e.target.value)}
                  placeholder={t('login_identifier_placeholder')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('password')}</label>
                <div className="password-input-wrapper">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    className="form-input"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    placeholder={t('password_placeholder')}
                  />
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                  >
                    {showLoginPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn-forgot-password" onClick={() => switchTab('forgot')}>
                  {t('forgot_password')}？
                </button>
              </div>
              {error && <p className="login-error">{error}</p>}
              <button
                className="btn-login-submit"
                onClick={handleLogin}
                disabled={isLoading}
              >
                {isLoading ? t('login_loading') : t('login')}
              </button>
            </div>
          )}

          {/* 注册表单 */}
          {currentTab === 'register' && (
            <div className="login-form-container">
              <div className="form-group">
                <label className="form-label">{t('email_address_label')}</label>
                <input
                  type="email"
                  className="form-input"
                  value={registerEmail}
                  onChange={e => setRegisterEmail(e.target.value)}
                  placeholder={t('email_placeholder')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('verification_code')}</label>
                <div className="code-input-wrapper">
                  <input
                    type="text"
                    className="form-input code-input"
                    value={registerCode}
                    onChange={e => setRegisterCode(e.target.value)}
                    placeholder={t('code_6_digits')}
                    maxLength={6}
                  />
                  <button
                    className="btn-send-code"
                    onClick={() => handleSendCode(registerEmail, 'register')}
                    disabled={codeCountdown > 0 || isLoading}
                  >
                    {codeCountdown > 0 ? `${codeCountdown}s` : t('get_code')}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">{t('username')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={registerUsername}
                  onChange={e => setRegisterUsername(e.target.value)}
                  placeholder={t('username_format')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('password')}</label>
                <div className="password-input-wrapper">
                  <input
                    type={showRegisterPassword ? 'text' : 'password'}
                    className="form-input"
                    value={registerPassword}
                    onChange={e => setRegisterPassword(e.target.value)}
                    placeholder={t('password_format')}
                  />
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                  >
                    {showRegisterPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
                {registerPassword && (
                  <div className="password-strength">
                    <div className="password-strength-bar">
                      <div
                        className="password-strength-fill"
                        style={{
                          width: `${(registerPasswordStrength.score / 4) * 100}%`,
                          backgroundColor: registerPasswordStrength.color
                        }}
                      />
                    </div>
                    <span className="password-strength-label" style={{ color: registerPasswordStrength.color }}>
                      {registerPasswordStrength.label}
                    </span>
                    {registerPasswordStrength.tips.length > 0 && (
                      <span className="password-strength-tips">
                        {t('password_strength_tips')}: {registerPasswordStrength.tips.join('、')}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">{t('confirm_password')}</label>
                <div className="password-input-wrapper">
                  <input
                    type={showRegisterConfirm ? 'text' : 'password'}
                    className="form-input"
                    value={registerPasswordConfirm}
                    onChange={e => setRegisterPasswordConfirm(e.target.value)}
                    placeholder={t('confirm_password_placeholder')}
                  />
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setShowRegisterConfirm(!showRegisterConfirm)}
                  >
                    {showRegisterConfirm ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
                {registerPasswordConfirm && registerPassword !== registerPasswordConfirm && (
                  <span className="password-mismatch">{t('password_mismatch')}</span>
                )}
              </div>
              {error && <p className="login-error">{error}</p>}
              <button
                className="btn-login-submit"
                onClick={handleRegister}
                disabled={isLoading}
              >
                {isLoading ? t('register_loading') : t('register')}
              </button>
            </div>
          )}

          {/* 忘记密码表单 */}
          {currentTab === 'forgot' && (
            <div className="login-form-container">
              <div className="form-group">
                <label className="form-label">{t('email_address_label')}</label>
                <input
                  type="email"
                  className="form-input"
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  placeholder={t('email_registered')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('verification_code')}</label>
                <div className="code-input-wrapper">
                  <input
                    type="text"
                    className="form-input code-input"
                    value={forgotCode}
                    onChange={e => setForgotCode(e.target.value)}
                    placeholder={t('code_6_digits')}
                    maxLength={6}
                  />
                  <button
                    className="btn-send-code"
                    onClick={() => handleSendCode(forgotEmail, 'forgot')}
                    disabled={codeCountdown > 0 || isLoading}
                  >
                    {codeCountdown > 0 ? `${codeCountdown}s` : t('get_code')}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">{t('new_password_label')}</label>
                <div className="password-input-wrapper">
                  <input
                    type={showForgotPassword ? 'text' : 'password'}
                    className="form-input"
                    value={forgotPassword}
                    onChange={e => setForgotPassword(e.target.value)}
                    placeholder={t('password_format')}
                  />
                  <button
                    type="button"
                    className="btn-toggle-password"
                    onClick={() => setShowForgotPassword(!showForgotPassword)}
                  >
                    {showForgotPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
                {forgotPassword && (
                  <div className="password-strength">
                    <div className="password-strength-bar">
                      <div
                        className="password-strength-fill"
                        style={{
                          width: `${(forgotPasswordStrength.score / 4) * 100}%`,
                          backgroundColor: forgotPasswordStrength.color
                        }}
                      />
                    </div>
                    <span className="password-strength-label" style={{ color: forgotPasswordStrength.color }}>
                      {forgotPasswordStrength.label}
                    </span>
                    {forgotPasswordStrength.tips.length > 0 && (
                      <span className="password-strength-tips">
                        {t('password_strength_tips')}: {forgotPasswordStrength.tips.join('、')}
                      </span>
                    )}
                  </div>
                )}
              </div>
              {error && <p className="login-error">{error}</p>}
              <button
                className="btn-login-submit"
                onClick={handleResetPassword}
                disabled={isLoading}
              >
                {isLoading ? t('reset_loading') : t('reset_password')}
              </button>
              <button className="btn-back-login" onClick={() => switchTab('login')}>
                {t('back_to_login')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginModal;
