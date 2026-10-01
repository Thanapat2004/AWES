import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import zh from '@/locales/zh.json';

/**
 * Screen language (docs/i18n.md). Thai is the source text: keys are the Thai strings themselves, so a
 * missing translation falls back to Thai. The server decides the language (cookie `locale`) and renders
 * it into <html lang>, which is read here before the first render; LocaleSync follows later changes.
 */
export const LOCALES = ['th', 'en', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

const initial = document.documentElement.lang.slice(0, 2);

void i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, zh: { translation: zh } },
    lng: (LOCALES as readonly string[]).includes(initial) ? initial : 'th',
    fallbackLng: false,
    keySeparator: false,
    nsSeparator: false,
    returnNull: false,
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
});

/** Intl locale for dates and numbers: Thai keeps the Buddhist calendar, the others use Gregorian. */
export function intlLocale(lng: string = i18n.language): string {
    return lng === 'en' ? 'en-GB' : lng === 'zh' ? 'zh-CN' : 'th-TH';
}

export default i18n;

/** This year as the school writes it: Buddhist era in Thai (2569), Gregorian otherwise. */
export function displayYear(date: Date = new Date()): number {
    return date.getFullYear() + (i18n.language === 'th' ? 543 : 0);
}
