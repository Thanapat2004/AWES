import { Link, usePage } from '@inertiajs/react';
import { BookOpen, CircleHelp, Menu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/language-switcher';
import i18n from '@/i18n';
import { PersonPhoto } from '@/components/person-photo';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { manual } from '@/routes';
import { guide } from '@/routes/teacher';
import type { TeacherSummary } from '@/types/teacher-dashboard';

export { thaiInitial } from '@/components/person-photo';

/** "ครู ชำนาญการพิเศษ · เทคโนโลยี" — DB vocabulary, shown in the screen language. */
export function subtitleOf(teacher: TeacherSummary): string {
    const role = [teacher.position, teacher.academicStanding]
        .filter((v): v is string => Boolean(v))
        .map((v) => i18n.t(v))
        .join(' ');

    return [role, teacher.department ? i18n.t(teacher.department) : null]
        .filter(Boolean)
        .join(' · ');
}

type Props = {
    title: string;
    onMenuClick: () => void;
};

export function TeacherTopbar({ title, onMenuClick }: Props) {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const teacher = auth.teacher;
    const { isCurrentUrl } = useCurrentUrl();
    const links = [
        { href: manual(), icon: CircleHelp, label: 'คู่มือการใช้งาน' },
        { href: guide(), icon: BookOpen, label: 'คู่มือการประเมิน' },
    ];

    return (
        <header className="sticky top-(--bar-h,0px) z-40 flex h-16 w-full items-center justify-between border-b bg-background px-4 lg:px-6 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label={t('เปิดเมนู')}
                    className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-muted lg:hidden"
                >
                    <Menu className="size-5" />
                </button>
                <h2 className="line-clamp-2 min-w-0 text-base leading-tight font-bold text-primary sm:text-xl">
                    {title}
                </h2>
                {auth.role === 'admin' && (
                    <span className="rounded-full bg-primary-container px-3 py-0.5 text-xs font-semibold text-on-primary-container">
                        {t('ผู้ดูแลระบบ')}
                    </span>
                )}
            </div>

            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                <LanguageSwitcher />
                <nav aria-label={t('คู่มือ')} className="flex items-center gap-2">
                    {links.map(({ href, icon: Icon, label }) => (
                        <Link
                            key={label}
                            href={href}
                            aria-label={t(label)}
                            aria-current={
                                isCurrentUrl(href) ? 'page' : undefined
                            }
                            className={cn(
                                'flex items-center gap-2 rounded-lg border border-primary/30 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10',
                                isCurrentUrl(href) && 'bg-primary/10',
                            )}
                        >
                            <Icon className="size-4" />
                            <span className="hidden md:inline">{t(label)}</span>
                        </Link>
                    ))}
                </nav>
                <div className="flex items-center gap-3 text-left">
                    <div className="hidden text-right sm:block">
                        <p className="text-sm font-bold">
                            {teacher?.fullName ?? auth.user.name}
                        </p>
                        {teacher && (
                            <p className="text-xs font-semibold text-muted-foreground">
                                {subtitleOf(teacher)}
                            </p>
                        )}
                    </div>
                    <PersonPhoto
                        src={teacher?.avatarUrl}
                        name={teacher?.fullName ?? auth.user.name}
                        firstName={teacher?.firstName ?? auth.user.name}
                        size={40}
                        className="border-2 border-primary/20"
                    />
                </div>
            </div>
        </header>
    );
}
