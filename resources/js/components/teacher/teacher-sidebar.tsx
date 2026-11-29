import { Link, router, usePage } from '@inertiajs/react';
import {
    CalendarDays,
    CalendarRange,
    ChartColumnBig,
    ClipboardCheck,
    Contact,
    CirclePlus,
    ClipboardList,
    FileCheck2,
    Inbox,
    KeyRound,
    LayoutDashboard,
    LayoutTemplate,
    LogOut,
    MessageSquareText,
    Megaphone,
    Network,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppLogoIcon from '@/components/app-logo-icon';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { index as adminAnnouncements } from '@/routes/admin/announcements';
import { index as adminMessages } from '@/routes/admin/messages';
import { index as contactIndex } from '@/routes/contact';
import { index as adminPeriods } from '@/routes/admin/periods';
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as announcementsIndex } from '@/routes/announcements';
import { index as adminUsers } from '@/routes/admin/users';
import {
    calendar,
    dashboard as misDashboard,
    directory,
    orgChart,
} from '@/routes/supervisor';
import { index as reviewIndex } from '@/routes/supervisor/evaluations';
import {
    calendar as teacherCalendar,
    dashboard,
    department as myDepartment,
} from '@/routes/teacher';
import { index as evaluationsIndex } from '@/routes/teacher/evaluations';
import { edit as passwordEdit } from '@/routes/teacher/password';
import { index as sarIndex } from '@/routes/teacher/sar';
import type { NavItem } from '@/types';

type SidebarItem = NavItem & { icon: LucideIcon };

const TEACHER_NAV: SidebarItem[] = [
    { title: 'ภาพรวม', href: dashboard(), icon: LayoutDashboard },
    { title: 'แบบประเมินของฉัน', href: evaluationsIndex(), icon: ClipboardList },
    { title: 'กลุ่มสาระ', href: myDepartment(), icon: Network },
    { title: 'ปฏิทิน', href: teacherCalendar(), icon: CalendarDays },
    { title: 'รายงาน SAR', href: sarIndex(), icon: FileCheck2 },
];

const SUPERVISOR_NAV: SidebarItem[] = [
    { title: 'ภาพรวม (MIS)', href: misDashboard(), icon: ChartColumnBig },
    { title: 'แบบประเมินครู', href: reviewIndex(), icon: ClipboardCheck },
    { title: 'ปฏิทิน', href: calendar(), icon: CalendarDays },
    { title: 'ทำเนียบบุคลากร', href: directory(), icon: Contact },
    { title: 'แผนผังองค์กร', href: orgChart(), icon: Network },
    { title: 'ประกาศ', href: announcementsIndex(), icon: Megaphone },
];

/** docs/admin.md §11 — admin menu; items are added as each admin page is built */
const ADMIN_NAV: SidebarItem[] = [
    { title: 'ภาพรวมผู้ดูแลระบบ', href: adminDashboard(), icon: ShieldCheck },
    { title: 'ผู้ใช้งาน', href: adminUsers(), icon: Users },
    { title: 'รอบการประเมิน', href: adminPeriods(), icon: CalendarRange },
    { title: 'จัดการประกาศ', href: adminAnnouncements(), icon: Megaphone },
    {
        title: 'เทมเพลต SAR',
        href: '/admin/sar-templates',
        icon: LayoutTemplate,
    },
    { title: 'ข้อความจากผู้ใช้', href: adminMessages(), icon: Inbox },
];

/** the admin inbox item carries the "new messages" badge */
const ADMIN_INBOX = ADMIN_NAV[ADMIN_NAV.length - 1];

/** Tool pages reached from the tool cards on ภาพรวมผู้ดูแลระบบ — the overview item stays highlighted there. */
const ADMIN_TOOL_PATHS = ['/admin/database', '/admin/logs'];

export function TeacherSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const { t } = useTranslation();
    const { currentUrl, isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const { props } = usePage();
    const role = String(props.auth.role ?? '');
    const isAdmin = role === 'admin';
    const mainNav =
        role === 'supervisor' || isAdmin ? SUPERVISOR_NAV : TEACHER_NAV;
    const pendingReviews = Number(props.auth.pendingReviews ?? 0);
    const contactUnread = Number(props.auth.contactUnread ?? 0);
    const newMessages = Number(props.auth.newMessages ?? 0);
    const evaluationCta = props.evaluationCta as
        | { url: string; method: 'get' | 'post' }
        | null
        | undefined;

    return (
        <div className="flex h-full flex-col gap-2 bg-muted px-4 py-6">
            <div className="mb-6 flex items-center gap-3 px-2">
                <AppLogoIcon className="size-12" />
                <div className="min-w-0">
                    <p className="text-base leading-tight font-bold">
                        {props.brand.line1}
                    </p>
                    <p className="text-sm font-semibold text-muted-foreground">
                        {props.brand.line2}
                    </p>
                </div>
            </div>

            {isAdmin && (
                <nav className="mb-4 flex flex-col gap-1 border-b pb-4">
                    {ADMIN_NAV.map((item, i) => (
                        <SidebarLink
                            key={item.title}
                            item={item}
                            active={
                                i === 0
                                    ? isCurrentUrl(item.href) ||
                                      ADMIN_TOOL_PATHS.some((path) =>
                                          currentUrl.startsWith(path),
                                      )
                                    : isCurrentOrParentUrl(item.href)
                            }
                            badge={
                                item === ADMIN_INBOX ? newMessages : undefined
                            }
                            badgeLabel={'ข้อความใหม่ {{n}} รายการ'}
                            onClick={onNavigate}
                        />
                    ))}
                </nav>
            )}

            <nav className="flex flex-col gap-1">
                {isAdmin && (
                    <p className="px-4 pb-1 text-xs font-semibold text-muted-foreground">
                        {t('หน้าผู้บริหาร (เรียกดูเท่านั้น)')}
                    </p>
                )}
                {mainNav.map((item) => (
                    <SidebarLink
                        key={item.title}
                        item={item}
                        active={isCurrentOrParentUrl(item.href)}
                        badge={
                            item.href === SUPERVISOR_NAV[1].href
                                ? pendingReviews
                                : undefined
                        }
                        onClick={onNavigate}
                    />
                ))}
            </nav>

            {evaluationCta && (
                <Link
                    href={evaluationCta.url}
                    method={evaluationCta.method}
                    as={evaluationCta.method === 'post' ? 'button' : 'a'}
                    onClick={onNavigate}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-4 font-semibold text-primary-foreground transition-transform active:scale-95"
                >
                    <CirclePlus className="size-5" />
                    {t('ทำแบบประเมินรอบนี้')}
                </Link>
            )}

            <div className="mt-auto flex flex-col gap-1 border-t pt-4">
                {!isAdmin && (
                    <SidebarLink
                        item={{
                            title: 'ติดต่อผู้ดูแลระบบ',
                            href: contactIndex(),
                            icon: MessageSquareText,
                        }}
                        active={isCurrentUrl(contactIndex())}
                        badge={contactUnread}
                        badgeLabel={'คำตอบใหม่ {{n}} รายการ'}
                        // opening the page marks replies as read — a hover prefetch must not
                        prefetch={false}
                        onClick={onNavigate}
                    />
                )}
                <SidebarLink
                    item={{
                        title: 'เปลี่ยนรหัสผ่าน',
                        href: passwordEdit(),
                        icon: KeyRound,
                    }}
                    active={isCurrentUrl(passwordEdit())}
                    onClick={onNavigate}
                />
                <Link
                    href={logout()}
                    as="button"
                    onClick={() => {
                        onNavigate?.();
                        router.flushAll();
                    }}
                    className="flex items-center gap-4 rounded-lg px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-error-container"
                >
                    <LogOut className="size-5" />
                    {t('ออกจากระบบ')}
                </Link>
            </div>
        </div>
    );
}

function SidebarLink({
    item,
    active,
    badge,
    badgeLabel = 'รอประเมิน {{n}} รายการ',
    prefetch = true,
    onClick,
}: {
    item: NavItem & { icon: LucideIcon };
    active: boolean;
    /** e.g. evaluations waiting for review */
    badge?: number;
    /** screen-reader text of the badge (Thai key with {{n}}) */
    badgeLabel?: string;
    prefetch?: boolean;
    onClick?: () => void;
}) {
    const { t } = useTranslation();
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={onClick}
            prefetch={prefetch}
            className={cn(
                'flex items-center gap-4 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                active
                    ? 'bg-primary-container font-semibold text-on-primary-container'
                    : 'text-muted-foreground hover:bg-accent',
            )}
        >
            <Icon className="size-5" />
            {t(item.title)}
            {badge !== undefined && badge > 0 && (
                <span
                    className="ml-auto rounded-full bg-amber-400 px-2 text-xs font-semibold text-amber-950"
                    aria-label={t(badgeLabel, { n: badge })}
                >
                    {badge}
                </span>
            )}
        </Link>
    );
}
