/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'nvh_lang';

const LanguageContext = createContext(null);

function readInitialLang() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    // ignore storage access errors
  }
  return 'en';
}

function lookupTranslation(lang, key) {
  const dict = translations[lang] || translations.en;
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) {
    return dict[key];
  }
  if (translations.en && Object.prototype.hasOwnProperty.call(translations.en, key)) {
    return translations.en[key];
  }
  return key;
}

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(readInitialLang);
  const isRtl = lang === 'ar';

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = isRtl ? 'rtl' : 'ltr';
    if (isRtl) {
      root.classList.add('font-arabic', 'rtl');
    } else {
      root.classList.remove('font-arabic', 'rtl');
    }
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, isRtl]);

  const setLang = useCallback((nextLang) => {
    if (nextLang === 'ar' || nextLang === 'en') {
      setLangState(nextLang);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const t = useCallback(
    (enOrKey, arText) => {
      if (arText !== undefined) {
        return lang === 'ar' ? arText : enOrKey;
      }
      if (typeof enOrKey !== 'string') return '';
      return lookupTranslation(lang, enOrKey);
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, isRtl, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
};

export default LanguageContext;
