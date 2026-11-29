import { Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { displayYear } from '@/i18n';
import { manual } from '@/routes';

/**
 * Footer มาตรฐานของระบบ ใช้ร่วมกันทุกหน้า (ทั้งหน้าเข้าสู่ระบบและหน้าภายในระบบ)
 */
export function SystemFooter() {
    const { t } = useTranslation();
    const { school, brand, auth } = usePage().props;
    const year = displayYear();
    const isSignedIn = Boolean(auth?.user);
    const role = auth?.user?.role;
    const canContact =
        isSignedIn && (role === 'teacher' || role === 'supervisor');

    return (
        <footer className="border-t border-border bg-card text-sm text-muted-foreground print:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                <div className="min-w-0 leading-snug">
                    <p className="font-semibold text-foreground">
                        {brand.full}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        © {year} {school.name} {school.address}
                    </p>
                </div>

                <div className="flex flex-col gap-1.5 text-xs sm:flex-row sm:items-center sm:gap-6 lg:text-right">
                    {isSignedIn && (
                        <nav
                            aria-label={t('ลิงก์ท้ายหน้า')}
                            className="flex flex-wrap items-center gap-4 font-medium text-foreground"
                        >
                            <Link
                                href={manual()}
                                className="hover:text-primary hover:underline"
                            >
                                {t('คู่มือการใช้งาน')}
                            </Link>
                            {canContact && (
                                <Link
                                    href="/contact"
                                    className="hover:text-primary hover:underline"
                                >
                                    {t('ติดต่อผู้ดูแลระบบ')}
                                </Link>
                            )}
                        </nav>
                    )}

                    <div className="leading-snug">
                        {school.support_name && (
                            <p className="font-medium text-foreground">
                                {school.support_name}
                            </p>
                        )}
                        {school.support_email && (
                            <p>
                                {t('อีเมลติดต่อ:')}{' '}
                                <a
                                    href={`mailto:${school.support_email}`}
                                    className="font-medium text-primary hover:underline"
                                >
                                    {school.support_email}
                                </a>
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </footer>
    );
}
