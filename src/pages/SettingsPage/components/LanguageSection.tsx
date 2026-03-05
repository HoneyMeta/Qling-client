// 语言设置区块

import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { i18n, t } from '../../../utils';
import type { Language } from '../../../utils';

const LANGUAGES: { code: Language; name: string; nativeName: string }[] = [
  { code: 'zh-CN', name: '简体中文', nativeName: '简体中文' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
];

export function LanguageSection() {
  const [currentLang, setCurrentLang] = useState<Language>(i18n.currentLanguage);

  useEffect(() => {
    setCurrentLang(i18n.currentLanguage);
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    i18n.setLanguage(lang);
  };

  return (
    <div className="language-section">
      <div className="settings-section">
        <h3 className="section-title">{t('language_settings') || '语言设置'}</h3>

        <div className="language-grid">
          {LANGUAGES.map(lang => (
            <div
              key={lang.code}
              className={`language-card ${currentLang === lang.code ? 'active' : ''}`}
              onClick={() => handleLanguageChange(lang.code)}
            >
              <span className="language-native">{lang.nativeName}</span>
              <span className="language-name">{lang.name}</span>
              {currentLang === lang.code && (
                <span className="language-check">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .language-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 12px;
        }

        .language-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 20px;
          background: #f8f9fa;
          border: 2px solid transparent;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;
        }

        .language-card:hover {
          background: #f0f0f0;
        }

        .language-card.active {
          border-color: #6366F1;
          background: rgba(99, 102, 241, 0.08);
        }

        .language-native {
          font-size: 18px;
          font-weight: 600;
          color: #333;
        }

        .language-name {
          font-size: 13px;
          color: #888;
        }

        .language-check {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 20px;
          height: 20px;
          background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
        }
      `}</style>
    </div>
  );
}

export default LanguageSection;
