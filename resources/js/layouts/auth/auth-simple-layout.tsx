import { Link, usePage } from '@inertiajs/react';
import { LifeBuoy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppLogoIcon from '@/components/app-logo-icon';
import { LanguageSwitcher, LocaleSync } from '@/components/language-switcher';
import { SystemFooter } from '@/components/system-footer';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/**
 * Sign-in pages: school bar on top, the form in a centred card, school address at the bottom.
 * School details come from config('awes.school'); the term chip from the current academic year.
 */
export default function AuthSimpleLayout({
    children,
    title,
    description,
    wide = false,
}: AuthLayoutProps) {
    const { t } = useTranslation();
    const { school, currentTerm, brand, locale } = usePage().props;

    return (
        <div className="flex min-h-svh flex-col bg-[#f5f6f8] text-foreground">
            <LocaleSync />
            <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
                <Link href={home()} className="flex items-center gap-3">
                    <AppLogoIcon className="size-10" />
                    <span className="leading-tight">
                        <span className="block font-semibold">
                            {school.name}
                        </span>
                        {locale === 'th' && (
                            <span className="block text-xs tracking-wide text-muted-foreground">
                                {school.name_en}
                            </span>
                        )}
                    </span>
                </Link>
                <div className="flex items-center gap-3">
                    {currentTerm && (
                        <span className="hidden text-sm font-medium text-muted-foreground sm:inline">
                            {currentTerm}
                        </span>
                    )}
                    <LanguageSwitcher className="rounded-none bg-card" />
                </div>
            </header>

            {/* Microsoft-style sign-in (square): white card, soft shadow, left-aligned, roomy padding */}
            <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:py-16">
                <div
                    className={
                        wide
                            ? 'w-full max-w-4xl rounded-none bg-card px-7 py-8 shadow-[0_2px_6px_rgba(0,0,0,0.12),0_8px_24px_-12px_rgba(0,0,0,0.18)] sm:px-12 sm:py-10'
                            : 'w-full max-w-[440px] rounded-none bg-card px-7 py-9 shadow-[0_2px_6px_rgba(0,0,0,0.12),0_8px_24px_-12px_rgba(0,0,0,0.18)] sm:px-11 sm:py-11'
                    }
                >
                    <div
                        className={
                            wide
                                ? 'flex flex-col items-center gap-3 text-center'
                                : 'flex items-center gap-3'
                        }
                    >
                        <AppLogoIcon className={wide ? 'size-14' : 'size-11'} />
                        <div className="min-w-0 leading-tight">
                            <p
                                className={
                                    wide
                                        ? 'text-base font-semibold'
                                        : 'text-sm font-semibold'
                                }
                            >
                                {brand.full}
                            </p>
                            <p className="mt-0.5 text-[0.7rem] tracking-wide text-muted-foreground">
                                {brand.name_en} ({brand.acronym})
                            </p>
                        </div>
                    </div>

                    <h1
                        className={
                            wide
                                ? 'mt-6 text-center text-2xl font-semibold text-foreground sm:text-3xl'
                                : 'mt-8 text-2xl font-semibold text-foreground'
                        }
                    >
                        {title ? t(title) : t('เข้าสู่ระบบ')}
                    </h1>
                    {description && (
                        <p className="mt-2 text-sm text-muted-foreground">
                            {t(description)}
                        </p>
                    )}

                    <div className="mt-6">{children}</div>
                </div>

                {/* like Microsoft's "Sign-in options" card: help for people who cannot sign in */}
                {!wide && (
                    <div className="mt-5 flex w-full max-w-[440px] items-start gap-4 rounded-none bg-card px-7 py-5 shadow-[0_2px_6px_rgba(0,0,0,0.12)] sm:px-11">
                        <LifeBuoy className="mt-0.5 size-6 shrink-0 text-primary" />
                        <p className="text-sm text-muted-foreground">
                            {t('หากลืมรหัสผ่านหรือไม่สามารถเข้าใช้งานได้ กรุณาติดต่อ')}
                            <span className="mt-1 block font-semibold text-foreground">
                                {school.support_name}
                            </span>
                            {school.support_email && (
                                <a
                                    href={`mailto:${school.support_email}`}
                                    className="mt-0.5 inline-block font-medium text-primary hover:underline"
                                >
                                    {school.support_email}
                                </a>
                            )}
                        </p>
                    </div>
                )}
            </main>

            <SystemFooter />
        </div>
    );
}
