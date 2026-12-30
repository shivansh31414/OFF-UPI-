import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { AppLanguage } from '../domain/model/models';
import en from './en.json';
import hi from './hi.json';
import pa from './pa.json';

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
  pa: { translation: pa },
} as const;

export function initI18n(initialLanguage: AppLanguage = 'en'): typeof i18n {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
    });
  } else if (i18n.language !== initialLanguage) {
    void i18n.changeLanguage(initialLanguage);
  }
  return i18n;
}

export async function changeAppLanguage(language: AppLanguage): Promise<void> {
  if (!i18n.isInitialized) {
    initI18n(language);
    return;
  }
  await i18n.changeLanguage(language);
}

export default i18n;
