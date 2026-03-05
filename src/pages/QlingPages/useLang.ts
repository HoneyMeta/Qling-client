import { useState, useEffect } from 'react';

type Lang = 'zh' | 'en';

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem('language');
    if (saved) return saved.startsWith('zh') ? 'zh' : 'en';
  } catch {}
  const nav = navigator.language || (navigator as any).userLanguage || '';
  return nav.startsWith('zh') ? 'zh' : 'en';
}

export function useLang() {
  const [lang, setLang] = useState<Lang>(detectLang);

  useEffect(() => {
    const handler = () => setLang(detectLang());
    window.addEventListener('language-changed', handler);
    return () => window.removeEventListener('language-changed', handler);
  }, []);

  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  return { lang, t };
}
