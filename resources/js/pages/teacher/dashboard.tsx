import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Award,
    CalendarDays,
    Check,
    Info,
    ListChecks,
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

            <ProfileCard
                profile={profile}
                duties={duties}
                facts={{
                    term: currentPeriod?.academicYear ?? null,
                    roundName: currentPeriod?.name ?? null,
                    evaluationStatus:
                        items.find((i) => i.type === 'evaluation')?.status ??
                        null,
                }}
            />

            {newResult && (
                <Link
                    href={newResult.url}
                    className="mb-8 flex flex-col gap-3 rounded-xl border-2 border-green-600 bg-green-50 p-5 text-green-950 transition-colors hover:bg-green-100 sm:flex-row sm:items-center sm:justify-between"
                >
                    <span className="flex items-center gap-3">
                        <Award className="size-8 shrink-0 text-green-700" />
                        <span>
                            <span className="block text-lg font-semibold">
                                {t('ประกาศผลการประเมิน {{period}} แล้ว', {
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
                                    'คลิกเพื่ออ่านผลและความเห็นของผู้บังคับบัญชา (การเปิดอ่านถือเป็นการรับทราบผล)',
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
                    <h1 className="page-title text-2xl font-bold">
                        {t('ภาพรวมแบบประเมินและภาระงาน')}
                    </h1>
                    {currentPeriod && (
                        <p className="mt-2 font-semibold text-primary">
                            {t('รอบประเมิน{{name}} / {{year}}', {
                                name: currentPeriod.name,
                                year: currentPeriod.academicYear.split('/')[0],
                            })}
                        </p>
                    )}
                    <p className="mt-1 text-sm text-muted-foreground">
                        {t(
                            'ตรวจสอบสถานะแบบประเมินผลการปฏิบัติงานและภาระงานประจำปีการศึกษา',
                        )}
                    </p>
                </div>
                {currentPeriod && periodWindow && (
                    <span
                        className={cn(
                            'inline-flex w-fit items-center gap-2 text-sm font-semibold',
                            currentPeriod.accepting
                                ? periodWindow.tone === 'error'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                                : 'text-red-700',
                        )}
                    >
                        <span
                            className={cn(
                                'size-2 rounded-full',
                                currentPeriod.accepting
                                    ? periodWindow.tone === 'error'
                                        ? 'bg-amber-600'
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
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700">
                                <span
                                    aria-hidden
                                    className="size-2 rounded-full bg-current"
                                />
                                {t('สิ้นสุดกำหนด')}
                            </span>
                        ) : periodWindow?.tone === 'error' ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                                <span
                                    aria-hidden
                                    className="size-2 rounded-full bg-current"
                                />
                                {t('ใกล้ปิดรับ')}
                            </span>
                        ) : null
                    }
                    footer={[
                        currentPeriod
                            ? currentPeriod.accepting
                                ? (periodWindow?.detail ?? t('เปิดรับแบบประเมิน'))
                                : t('หมดเวลาส่งแบบประเมิน — ติดต่อผู้ดูแลระบบ')
                            : t('ยังไม่เปิดรอบการประเมิน'),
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
                            {t('มีงานเลยกำหนด — กรุณาตรวจสอบรายการที่ค้าง')}
                        </button>
                    ) : (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                            <Check className="size-4" />
                            {t('ไม่มีงานค้างส่งที่เกินกำหนด')}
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
                            {t('ดำเนินการแล้ว {{percent}}%', { percent })}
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

            <WorkItemTable
                key={tab}
                items={visible}
                title={t('รายการที่ต้องดำเนินการ')}
                meta={[t('ต้องดำเนินการ {{n}} รายการ', { n: lists.todo.length })]}
                search={{
                    value: search,
                    onChange: setSearch,
                    placeholder: t('ค้นหาชื่อรายการ...'),
                }}
                toolbar={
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
                }
                emptyText={
                    search
                        ? t('ไม่พบรายการที่ค้นหา')
                        : t(TABS.find((item) => item.key === tab)!.empty)
                }
            />

            {currentPeriod && !currentPeriod.accepting && (
                <div className="mt-6 flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/5 px-5 py-4 text-sm">
                    <Info className="size-5 shrink-0 text-primary" />
                    <span>
                        <span className="font-semibold">
                            {t('ต้องการขอขยายเวลาส่งแบบประเมิน?')}
                        </span>{' '}
                        <span className="text-muted-foreground">
                            {t(
                                'กรุณาติดต่อผู้ดูแลระบบของโรงเรียนเพื่อขอขยายเวลาเป็นรายบุคคล',
                            )}
                        </span>
                    </span>
                </div>
            )}

            {duties && <DutiesCard duties={duties} />}
        </>
    );
}
