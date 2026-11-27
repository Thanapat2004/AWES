import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import zh from '@/locales/zh.json';

/**
 * Screen language (docs/i18n.md). Thai is the source text: keys are the Thai strings themselves, so a
 * missing translation falls back to Thai. The server decides the language (cookie `locale`, page prop
 * `locale`); app.tsx applies it with applyLocale() before every render — also during SSR, where there is no
 * `document` — and LocaleSync keeps <html lang> in step.
 */
export const LOCALES = ['th', 'en', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

// browser only: <html lang> from the server avoids a flash before the page props are read
const initial =
    typeof document === 'undefined'
        ? 'th'
        : document.documentElement.lang.slice(0, 2);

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

/** Switch to the page's language before rendering (resources are bundled, so this is synchronous). */
export function applyLocale(locale: unknown): void {
    const lng = (LOCALES as readonly unknown[]).includes(locale)
        ? (locale as Locale)
        : 'th';

    if (i18n.language !== lng) {
        void i18n.changeLanguage(lng);
    }
}

/** Intl locale for dates and numbers: Thai keeps the Buddhist calendar, the others use Gregorian. */
export function intlLocale(lng: string = i18n.language): string {
    return lng === 'en' ? 'en-GB' : lng === 'zh' ? 'zh-CN' : 'th-TH';
}

export default i18n;

/** This year as the school writes it: Buddhist era in Thai (2569), Gregorian otherwise. */
export function displayYear(date: Date = new Date()): number {
    return date.getFullYear() + (i18n.language === 'th' ? 543 : 0);
}
