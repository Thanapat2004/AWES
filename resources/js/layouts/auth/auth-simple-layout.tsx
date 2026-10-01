import { Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLogoIcon from '@/components/app-logo-icon';
import { LanguageSwitcher, LocaleSync } from '@/components/language-switcher';
import { displayYear } from '@/i18n';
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
}: AuthLayoutProps) {
    const { t } = useTranslation();
    const { school, currentTerm, brand, locale } = usePage().props;
    const year = displayYear();

    return (
        <div className="flex min-h-svh flex-col bg-[#f5f7fb] text-foreground">
            <LocaleSync />
            <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
                <Link href={home()} className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
                        {school.initials}
                    </span>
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
                <div className="flex items-center gap-2">
                    {currentTerm && (
                        <span className="hidden rounded-full border bg-card px-4 py-1.5 text-sm font-medium text-muted-foreground shadow-xs sm:inline">
                            {currentTerm}
                        </span>
                    )}
                    <LanguageSwitcher className="bg-card shadow-xs" />
                </div>
            </header>

            <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
                <div className="w-full max-w-[440px] rounded-3xl border bg-card px-6 py-8 shadow-[0_20px_60px_-30px_rgba(19,27,46,0.25)] sm:px-9">
                    <div className="mb-6 flex flex-col items-center gap-3 text-center">
                        <AppLogoIcon className="size-7" />
                        <div className="space-y-1.5">
                            <h1 className="text-base font-bold text-balance text-primary sm:text-lg">
                                {title ? t(title) : brand.full}
                            </h1>
                            {!title && (
                                <p className="text-xs font-medium tracking-wide text-muted-foreground">
                                    {brand.name_en} ({brand.acronym})
                                </p>
                            )}
                            {description && (
                                <p className="text-sm text-balance text-muted-foreground">
                                    {t(description)}
                                </p>
                            )}
                        </div>
                    </div>
                    {children}
                </div>

                <p className="mt-6 max-w-[440px] text-center text-sm text-muted-foreground">
                    {t('หากลืมรหัสผ่านหรือเข้าใช้งานไม่ได้ กรุณาติดต่อ')}
                    <span className="block font-medium text-primary">
                        {school.support_name}
                    </span>
                    {school.support_phone && (
                        <span className="mt-0.5 block text-xs">
                            {t('โทร. {{phone}} ในวันและเวลาราชการ', {
                                phone: school.support_phone,
                            })}
                        </span>
                    )}
                </p>
            </main>

            <footer className="border-t bg-card/60 px-4 py-5 text-center text-sm text-muted-foreground sm:px-8">
                © {year} {school.name} {school.address}
            </footer>
        </div>
    );
}
