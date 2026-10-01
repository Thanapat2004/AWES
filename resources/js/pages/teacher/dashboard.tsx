import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Award,
    CalendarDays,
    Check,
    Info,
    ListChecks,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DashboardAnnouncements } from '@/components/announcements/dashboard-announcements';
import { windowSummary } from '@/components/evaluation/period-window';
import { DutiesCard } from '@/components/teacher/duties-card';
import { ProfileCard } from '@/components/teacher/profile-card';
import { StatCard } from '@/components/teacher/stat-card';
import { WorkItemTable } from '@/components/teacher/work-item-table';
import { cn } from '@/lib/utils';
import { parseDue } from '@/lib/thai-date';
import type {
    TeacherDashboardProps,
    WorkItem,
    WorkItemStatus,
} from '@/types/teacher-dashboard';

type Tab = 'todo' | 'submitted' | 'history';

const TAB_STATUSES: Record<Exclude<Tab, 'history'>, WorkItemStatus[]> = {
    todo: [
        'expired',
        'not_started',
        'draft',
        'not_submitted',
        'overdue',
        'returned',
    ],
    // everything handed in — waiting for review or already reviewed
    submitted: ['submitted', 'pending', 'reviewed'],
};

const TABS: { key: Tab; label: string; empty: string }[] = [
    { key: 'todo', label: 'ต้องดำเนินการ', empty: 'ไม่มีรายการที่ต้องดำเนินการ' },
    { key: 'submitted', label: 'ส่งแล้ว', empty: 'ยังไม่มีรายการที่ส่งแล้ว' },
    { key: 'history', label: 'ประวัติ', empty: 'ยังไม่มีประวัติ' },
];

/** Overdue first, then nearest deadline; items without a deadline last. */
function byDueDate(a: WorkItem, b: WorkItem): number {
    const time = (item: WorkItem) =>
        item.dueAt === null
            ? Number.POSITIVE_INFINITY
            : parseDue(item.dueAt, item.dueHasTime).getTime();

    return time(a) - time(b);
}

export default function TeacherDashboard({
    profile,
    duties,
    newResult,
    currentPeriod,
    stats,
    items,
    history,
    announcements,
}: TeacherDashboardProps) {
    const { t } = useTranslation();
    const periodWindow = currentPeriod ? windowSummary(currentPeriod) : null;
    const [tab, setTab] = useState<Tab>('todo');
    const [search, setSearch] = useState('');

    const lists: Record<Tab, WorkItem[]> = {
        todo: items
            .filter((i) => TAB_STATUSES.todo.includes(i.status))
            .sort(byDueDate),
        // a handed-in item shows in both ส่งแล้ว and ประวัติ
        submitted: [...items, ...history]
            .filter((i) => TAB_STATUSES.submitted.includes(i.status))
            .sort(byDueDate),
        history: [
            ...items.filter((i) => TAB_STATUSES.submitted.includes(i.status)),
            ...history,
        ],
    };

    const needle = search.trim().toLowerCase();
    const visible = needle
        ? lists[tab].filter((i) =>
              `${i.title} ${i.subtitle}`.toLowerCase().includes(needle),
          )
        : lists[tab];
    const counts = {
        notSubmitted: items.filter((i) =>
            ['expired', 'not_started', 'not_submitted', 'overdue'].includes(
                i.status,
            ),
        ).length,
        draft: items.filter((i) => ['draft', 'returned'].includes(i.status))
            .length,
    };

    const percent = Math.round(
        (stats.componentsDone / stats.componentsTotal) * 100,
    );

    return (
        <>
            <Head title={t('ภาพรวม')} />

            <ProfileCard profile={profile} />

            {newResult && (
                <Link
                    href={newResult.url}
                    className="mb-8 flex flex-col gap-3 rounded-xl border-2 border-green-600 bg-green-50 p-5 text-green-950 transition-colors hover:bg-green-100 sm:flex-row sm:items-center sm:justify-between"
                >
                    <span className="flex items-center gap-3">
                        <Award className="size-8 shrink-0 text-green-700" />
                        <span>
                            <span className="block text-lg font-semibold">
                                {t('ผลการประเมิน {{period}} ออกแล้ว', {
                                    period: newResult.periodName,
                                })}
                                {newResult.resultLevel && (
                                    <>
                                        {' — '}
                                        {t('ระดับ{{level}}', {
                                            level: t(newResult.resultLevel),
                                        })}
                                    </>
                                )}
                            </span>
                            <span className="block text-sm">
                                {t(
                                    'กดเพื่ออ่านผลและความเห็นของผู้บังคับบัญชา (การเปิดอ่านถือเป็นการรับทราบผล)',
                                )}
                            </span>
                        </span>
                    </span>
                    <span className="shrink-0 rounded-lg bg-green-700 px-5 py-2.5 text-center font-medium text-white">
                        {t('อ่านผลการประเมิน')} →
                    </span>
                </Link>
            )}

            <DashboardAnnouncements data={announcements} autoOpen />

            <div className="mb-6 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                <div>
                    <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold">
                        {t('ภาพรวมแบบประเมินและภาระงาน')}
                        {currentPeriod && (
                            <span className="rounded-full border border-primary/30 bg-primary/5 px-3 py-0.5 text-sm font-semibold text-primary">
                                {t('รอบประเมิน{{name}} / {{year}}', {
                                    name: currentPeriod.name,
                                    year: currentPeriod.academicYear.split(
                                        '/',
                                    )[0],
                                })}
                            </span>
                        )}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            'ตรวจสอบสถานะแบบประเมินผลการปฏิบัติงานและภาระงานประจำปีการศึกษา',
                        )}
                    </p>
                </div>
                {currentPeriod && periodWindow && (
                    <span
                        className={cn(
                            'inline-flex w-fit items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold',
                            currentPeriod.accepting
                                ? periodWindow.tone === 'error'
                                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-red-200 bg-red-50 text-red-700',
                        )}
                    >
                        <span
                            className={cn(
                                'size-2 rounded-full',
                                currentPeriod.accepting
                                    ? periodWindow.tone === 'error'
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500'
                                    : 'bg-red-500',
                            )}
                            aria-hidden
                        />
                        {currentPeriod.accepting
                            ? t('เปิดรับแบบประเมิน · {{headline}}', {
                                  headline: periodWindow.headline,
                              })
                            : t('ปิดรับแบบประเมินตามกำหนดการแล้ว')}
                    </span>
                )}
            </div>

            <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                <StatCard
                    label={t('รอบประเมินปัจจุบัน')}
                    icon={CalendarDays}
                    tone="primary"
                    value={periodWindow ? periodWindow.headline : '—'}
                    badge={
                        currentPeriod && !currentPeriod.accepting ? (
                            <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-sm font-semibold text-red-700">
                                {t('สิ้นสุดกำหนด')}
                            </span>
                        ) : periodWindow?.tone === 'error' ? (
                            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-sm font-semibold text-amber-800">
                                {t('ใกล้ปิดรับ')}
                            </span>
                        ) : null
                    }
                    footer={[
                        currentPeriod
                            ? currentPeriod.accepting
                                ? (periodWindow?.detail ?? t('เปิดรับแบบประเมิน'))
                                : t('หมดเวลาส่งแบบประเมิน — ติดต่อผู้ดูแลระบบ')
                            : t('ยังไม่เปิดรอบประเมิน'),
                    ]}
                >
                    <p className="text-sm text-muted-foreground">
                        {currentPeriod
                            ? t('{{name}} · ปีการศึกษา {{year}}', {
                                  name: currentPeriod.name,
                                  year: currentPeriod.academicYear,
                              })
                            : t('ยังไม่มีรอบการประเมิน')}
                    </p>
                    {currentPeriod?.notice && (
                        <p className="mt-1 text-sm text-foreground">
                            {currentPeriod.notice}
                        </p>
                    )}
                </StatCard>

                <StatCard
                    label={t('เลยกำหนด')}
                    icon={AlertTriangle}
                    tone="error"
                    value={
                        <>
                            {stats.overdueCount}
                            <span className="ml-2 text-base font-medium text-muted-foreground">
                                {t('รายการ', { context: 'unit' })}
                            </span>
                        </>
                    }
                    footer={[
                        t('รายการที่ต้องดำเนินการ'),
                        <span className="rounded-md bg-muted px-2 py-0.5 font-semibold text-foreground">
                            {t('{{n}} รายการ', { n: lists.todo.length })}
                        </span>,
                    ]}
                >
                    {stats.overdueCount > 0 ? (
                        <button
                            type="button"
                            onClick={() => setTab('todo')}
                            className="flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline"
                        >
                            <AlertTriangle className="size-4" />
                            {t('มีงานเลยกำหนด — ดูรายการที่ค้าง')}
                        </button>
                    ) : (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                            <Check className="size-4" />
                            {t('ไม่มีงานค้างส่งที่เกินเวลา')}
                        </p>
                    )}
                </StatCard>

                <StatCard
                    label={t('ความคืบหน้าแบบประเมิน')}
                    icon={ListChecks}
                    tone="neutral"
                    value={`${stats.componentsDone}/${stats.componentsTotal}`}
                    aside={
                        <span className="text-sm font-semibold text-muted-foreground">
                            {t('สำเร็จแล้ว {{percent}}%', { percent })}
                        </span>
                    }
                    footer={[
                        t('ยังไม่ส่ง {{n}} รายการ', { n: counts.notSubmitted }),
                        t('แบบร่าง {{n}} รายการ', { n: counts.draft }),
                    ]}
                >
                    <div className="mt-2 h-2 w-full rounded-full bg-surface-container">
                        <div
                            className="h-2 rounded-full bg-primary transition-all"
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                </StatCard>
            </div>

            <div className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
                <div className="flex flex-col justify-between gap-4 border-b px-6 py-4 xl:flex-row xl:items-center">
                    <h4 className="flex items-center gap-3 text-xl font-semibold">
                        {t('รายการที่ต้องดำเนินการ')}
                        <span className="rounded-full border bg-muted px-3 py-0.5 text-sm font-medium text-muted-foreground">
                            {t('{{n}} งานต้องทำ', { n: lists.todo.length })}
                        </span>
                    </h4>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div
                            role="tablist"
                            className="flex overflow-x-auto rounded-xl border bg-muted p-1"
                        >
                            {TABS.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === item.key}
                                    onClick={() => setTab(item.key)}
                                    className={cn(
                                        'rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-all',
                                        tab === item.key
                                            ? 'bg-card text-primary shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {t(item.label)} ({lists[item.key].length})
                                </button>
                            ))}
                        </div>
                        <label className="relative">
                            <span className="sr-only">{t('ค้นหารายการ')}</span>
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('ค้นหาชื่อรายการ...')}
                                className="h-10 w-full rounded-xl border bg-card pr-3 pl-9 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 sm:w-56"
                            />
                        </label>
                    </div>
                </div>

                <WorkItemTable
                    key={tab}
                    items={visible}
                    emptyText={
                        search
                            ? t('ไม่พบรายการที่ค้นหา')
                            : t(TABS.find((item) => item.key === tab)!.empty)
                    }
                />
            </div>

            {currentPeriod && !currentPeriod.accepting && (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/5 px-5 py-4 text-sm">
                    <Info className="size-5 shrink-0 text-primary" />
                    <span>
                        <span className="font-semibold">
                            {t('ต้องการขอขยายเวลาส่งแบบประเมิน?')}
                        </span>{' '}
                        <span className="text-muted-foreground">
                            {t(
                                'ติดต่อผู้ดูแลระบบของโรงเรียน เพื่อขอขยายเวลาเป็นรายบุคคล',
                            )}
                        </span>
                    </span>
                </div>
            )}

            {duties && <DutiesCard duties={duties} />}
        </>
    );
}
