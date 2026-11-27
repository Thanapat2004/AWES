import { Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    ChevronDown,
    CircleHelp,
    Inbox,
    KeyRound,
    LogOut,
    Megaphone,
    Menu,
    MessageSquareText,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/language-switcher';
import i18n from '@/i18n';
import { PersonPhoto } from '@/components/person-photo';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { logout, manual } from '@/routes';
import { index as adminMessages } from '@/routes/admin/messages';
import { index as announcementsIndex } from '@/routes/announcements';
import { index as contactIndex } from '@/routes/contact';
import { edit as passwordEdit } from '@/routes/teacher/password';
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
    const { isCurrentUrl } = useCurrentUrl();
    const links = [
        { href: manual(), icon: CircleHelp, label: 'คู่มือการใช้งาน' },
        { href: guide(), icon: BookOpen, label: 'คู่มือการประเมิน' },
    ];

    return (
        <header className="sticky top-(--bar-h,0px) z-40 flex h-16 w-full items-center justify-between border-b bg-background/95 px-4 shadow-[var(--shadow-bar)] backdrop-blur lg:px-6 print:hidden">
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
                <ProfileMenu />
            </div>
        </header>
    );
}

/** Avatar + name in the topbar → ประกาศ · ติดต่อผู้ดูแลระบบ (ข้อความจากผู้ใช้ for admins) · เปลี่ยนรหัสผ่าน · ออกจากระบบ */
function ProfileMenu() {
    const { t } = useTranslation();
    const { auth } = usePage().props;
    const teacher = auth.teacher;
    const name = teacher?.fullName ?? auth.user.name;
    const isAdmin = auth.role === 'admin';
    const unread = Number(
        (isAdmin ? auth.newMessages : auth.contactUnread) ?? 0,
    );

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="flex items-center gap-3 rounded-xl px-2 py-1 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                aria-label={t('เมนูบัญชีผู้ใช้')}
            >
                <span className="hidden text-right sm:block">
                    <span className="block text-sm font-bold">{name}</span>
                    {teacher && (
                        <span className="block text-xs font-semibold text-muted-foreground">
                            {subtitleOf(teacher)}
                        </span>
                    )}
                </span>
                <span className="relative">
                    <PersonPhoto
                        src={teacher?.avatarUrl}
                        name={name}
                        firstName={teacher?.firstName ?? auth.user.name}
                        size={40}
                        className="border-2 border-primary/20"
                    />
                    {unread > 0 && (
                        <span
                            aria-hidden
                            className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-amber-400"
                        />
                    )}
                </span>
                <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="font-normal">
                    <span className="block truncate font-semibold">{name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                        {auth.user.email}
                    </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link
                        href={announcementsIndex()}
                        className="cursor-pointer"
                    >
                        <Megaphone /> {t('ประกาศ')}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link
                        href={isAdmin ? adminMessages() : contactIndex()}
                        // opening the contact page marks replies as read — no hover prefetch
                        prefetch={false}
                        className="cursor-pointer"
                    >
                        {isAdmin ? <Inbox /> : <MessageSquareText />}
                        {isAdmin ? t('ข้อความจากผู้ใช้') : t('ติดต่อผู้ดูแลระบบ')}
                        {unread > 0 && (
                            <span className="ml-auto rounded-full bg-amber-400 px-2 text-xs font-semibold text-amber-950">
                                {unread}
                            </span>
                        )}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href={passwordEdit()} className="cursor-pointer">
                        <KeyRound /> {t('เปลี่ยนรหัสผ่าน')}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild variant="destructive">
                    <Link
                        href={logout()}
                        as="button"
                        onClick={() => router.flushAll()}
                        className="w-full cursor-pointer"
                    >
                        <LogOut /> {t('ออกจากระบบ')}
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
