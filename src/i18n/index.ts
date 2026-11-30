import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { ar } from './locales/ar';
import { en } from './locales/en';
import { formatNumber } from './format';

export type Lang = 'ar' | 'en';
export const LANGUAGES: Lang[] = ['ar', 'en'];

/** New key (added with the English version). Absent means Arabic, so existing users see no change. */
export const LANGUAGE_STORAGE_KEY = 'alhamd_language';

function readStoredLanguage(): Lang {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function dirFor(lang: Lang): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr';
}

function applyDocumentLanguage(lang: Lang) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = dirFor(lang);
  root.classList.toggle('lang-en', lang === 'en');
  root.classList.toggle('lang-ar', lang === 'ar');
  document.title = i18n.t('app.documentTitle');
}

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en }
  },
  lng: readStoredLanguage(),
  // A missing English key falls back to Arabic so nothing renders blank;
  // the English screen test fails on any Arabic it finds outside a lang="ar" block.
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
  returnNull: false
});

// `{{count, num}}` and `{{value, num}}` in messages: Arabic-Indic digits in Arabic, Western digits in English.
i18n.services.formatter?.add('num', (value, lng) => formatNumber(value as number, (lng as Lang) || currentLang()));

applyDocumentLanguage(currentLang());
i18n.on('languageChanged', (lng) => applyDocumentLanguage(lng as Lang));

export function currentLang(): Lang {
  return i18n.language === 'en' ? 'en' : 'ar';
}

export function setLanguage(lang: Lang) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Private mode: the choice lasts for this session only.
  }
  void i18n.changeLanguage(lang);
}

/**
 * The translation function plus the current language and text direction.
 * Every component that shows UI text calls this, so it re-renders when the language changes.
 */
export function useLang() {
  const { t, i18n: instance } = useTranslation();
  const lang: Lang = instance.language === 'en' ? 'en' : 'ar';
  return { t, lang, dir: dirFor(lang), isAr: lang === 'ar', isEn: lang === 'en' };
}

/**
 * Props for an element that holds Arabic sacred or source text (Qur'an, hadith,
 * adhkar, the reviewed Arabic content). It stays Arabic and right-to-left in
 * every UI language.
 */
export const AR_TEXT = { lang: 'ar', dir: 'rtl' } as const;

export default i18n;
