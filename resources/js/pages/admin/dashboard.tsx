import { Head, Link } from '@inertiajs/react';
import {
    CalendarRange,
    KeyRound,
    Megaphone,
    UserCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminToolsPanel } from '@/components/admin/admin-tools';
import type { AdminTools } from '@/components/admin/admin-tools';
import { PeriodStateBadge } from '@/components/admin/period-state';
import { windowSummary } from '@/components/evaluation/period-window';
import { cn } from '@/lib/utils';
import { index as announcementsIndex } from '@/routes/admin/announcements';
import {
    index as periodsIndex,
    show as periodShow,
} from '@/routes/admin/periods';
import { index as usersIndex } from '@/routes/admin/users';
import type { PeriodWindow } from '@/types/teacher-dashboard';

type Props = {
    users: { total: number; active: number; mustChangePassword: number };
    period:
        | (PeriodWindow & {
              id: number;
              name: string;
              evaluatees: number;
              submitted: number;
              reviewed: number;
          })
        | null;
    announcements: number;
    tools: AdminTools;
};

/**
 * Admin overview (docs/admin.md §11). สถานะระบบ · ฐานข้อมูล · Log live here as tool cards instead of
 * separate menu items.
 */
export default function AdminDashboard({
    users,
    period,
    announcements,
    tools,
}: Props) {
    const { t } = useTranslation();
    const summary = period ? windowSummary(period) : null;
    const rate =
        period && period.evaluatees > 0
            ? Math.round((period.submitted / period.evaluatees) * 100)
            : 0;

    return (
        <>
            <Head title={t('ภาพรวมผู้ดูแลระบบ')} />

            <div className="mb-6">
                <h1 className="page-title text-2xl font-semibold">
                    {t('ภาพรวมผู้ดูแลระบบ')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {t('จัดการผู้ใช้ รอบการประเมิน ประกาศ และเครื่องมือดูแลระบบ')}
                </p>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard
                    icon={Users}
                    label={t('ผู้ใช้ทั้งหมด')}
                    value={users.total}
                    href={usersIndex().url}
                />
                <StatCard
                    icon={UserCheck}
                    label={t('เปิดใช้งาน')}
                    value={users.active}
                    href={usersIndex({ query: { status: 'active' } }).url}
                />
                <StatCard
                    icon={KeyRound}
                    label={t('ต้องเปลี่ยนรหัสผ่าน')}
                    value={users.mustChangePassword}
                    href={usersIndex({ query: { status: 'must_change' } }).url}
                />
            </div>

            <div className="mb-8 grid gap-4 lg:grid-cols-2">
                <Panel
                    icon={CalendarRange}
                    title={t('รอบที่เปิดอยู่')}
                    href={
                        period ? periodShow(period.id).url : periodsIndex().url
                    }
                >
                    {period && summary ? (
                        <>
                            <p className="flex flex-wrap items-center gap-2 font-semibold">
                                {period.name}{' '}
                                <PeriodStateBadge state={period.state} />
                            </p>
                            <p
                                className={cn(
                                    'text-sm',
                                    summary.tone === 'error' &&
                                        'font-semibold text-amber-700',
                                )}
                            >
                                {summary.headline} {summary.detail}
                            </p>
                            <div
                                className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
                                role="img"
                                aria-label={t('ส่งแล้ว {{rate}}%', { rate })}
                            >
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${rate}%` }}
                                />
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t(
                                    'ส่งแล้ว {{submitted}}/{{total}} ({{rate}}%) · ประเมินแล้ว {{reviewed}}',
                                    {
                                        submitted: period.submitted,
                                        total: period.evaluatees,
                                        rate,
                                        reviewed: period.reviewed,
                                    },
                                )}
                            </p>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            {t('ไม่มีรอบที่เปิดอยู่ในปีการศึกษาปัจจุบัน')}
                        </p>
                    )}
                </Panel>
                <Panel
                    icon={Megaphone}
                    title={t('ประกาศที่เผยแพร่อยู่')}
                    href={announcementsIndex().url}
                >
                    <p className="text-3xl font-bold">{announcements}</p>
                    <p className="text-xs text-muted-foreground">
                        {t('ประกาศที่แสดงต่อครูและผู้บริหารในขณะนี้')}
                    </p>
                </Panel>
            </div>

            <AdminToolsPanel tools={tools} />
        </>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    href,
}: {
    icon: LucideIcon;
    label: string;
    value: number;
    href: string;
}) {
    return (
        <Link
            href={href}
            className="flex items-center gap-4 rounded-xl border bg-card p-5 hover:border-primary/40"
        >
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
                <Icon className="size-5" />
            </div>
            <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-2xl font-bold">
                    {value.toLocaleString('th-TH')}
                </p>
            </div>
        </Link>
    );
}

function Panel({
    icon: Icon,
    title,
    href,
    children,
}: {
    icon: LucideIcon;
    title: string;
    href: string;
    children: ReactNode;
}) {
    const { t } = useTranslation();
    return (
        <section className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-semibold">
                    <Icon className="size-4 text-primary" /> {title}
                </h2>
                <Link
                    href={href}
                    className="text-xs font-medium text-primary hover:underline"
                >
                    {t('ดูทั้งหมด')}
                </Link>
            </div>
            {children}
        </section>
    );
}
