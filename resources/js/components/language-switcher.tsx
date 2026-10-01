import { router, usePage } from '@inertiajs/react';
import { Check, Languages } from 'lucide-react';
import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import i18n from '@/i18n';
import { cn } from '@/lib/utils';
import { update as updateLocale } from '@/routes/locale';

/** Keeps i18next and <html lang> in step with the server's `locale` prop (docs/i18n.md). */
export function LocaleSync() {
    const { locale } = usePage().props;

    useLayoutEffect(() => {
        if (i18n.language !== locale) {
            void i18n.changeLanguage(locale);
        }

        document.documentElement.lang = locale;
    }, [locale]);

    return null;
}

/** Short label on the button: ไทย / EN / 中文 */
// i18n-ignore — each language is named in its own script
const SHORT: Record<string, string> = { th: 'ไทย', en: 'EN', zh: '中文' };

/** ภาษา — th / en / zh; the choice is stored in a cookie by the server, so it works before sign-in too. */
export function LanguageSwitcher({ className }: { className?: string }) {
    const { t } = useTranslation();
    const { locale, locales } = usePage().props;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={t('เปลี่ยนภาษา')}
                className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground',
                    className,
                )}
            >
                <Languages className="size-4" />
                <span>{SHORT[locale] ?? locale}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
                {Object.entries(locales).map(([code, label]) => (
                    <DropdownMenuItem
                        key={code}
                        lang={code}
                        onSelect={() => {
                            if (code === locale) {
                                return;
                            }

                            // full reload afterwards: the React Compiler memoises values such as formatted dates
                            // that don't visibly depend on the language, so a soft re-render would leave them stale
                            router.post(
                                updateLocale().url,
                                { locale: code },
                                { onSuccess: () => window.location.reload() },
                            );
                        }}
                        className="justify-between gap-4"
                    >
                        {label}
                        {code === locale && (
                            <Check className="size-4 text-primary" />
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
