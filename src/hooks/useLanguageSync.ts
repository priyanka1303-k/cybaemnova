import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/i18n';

/**
 * Hook to sync language preference:
 * - Sets document dir (RTL/LTR) and lang attribute
 * - Syncs with user profile preferred_language when available
 * - Persisted via i18next LanguageDetector (localStorage)
 */
export const useLanguageSync = (profileLanguage?: string | null) => {
  const { i18n } = useTranslation();

  // Sync document direction on language change
  useEffect(() => {
    const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === i18n.language);
    if (langConfig) {
      document.documentElement.dir = langConfig.dir;
      document.documentElement.lang = langConfig.code;
    }
  }, [i18n.language]);

  // When profile has a language preference, apply it on mount
  useEffect(() => {
    if (profileLanguage && profileLanguage !== i18n.language) {
      const isSupported = SUPPORTED_LANGUAGES.some(l => l.code === profileLanguage);
      if (isSupported) {
        i18n.changeLanguage(profileLanguage);
      }
    }
  }, [profileLanguage, i18n]);

  return {
    currentLanguage: i18n.language,
    changeLanguage: (lang: string) => {
      i18n.changeLanguage(lang);
      const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === lang);
      if (langConfig) {
        document.documentElement.dir = langConfig.dir;
        document.documentElement.lang = lang;
      }
    },
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
};
