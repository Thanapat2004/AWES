import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { DashboardAnnouncements } from '@/components/announcements/dashboard-announcements';
import { windowSummary } from '@/components/evaluation/period-window';
import { PersonPhoto } from '@/components/person-photo';
import { ChartCard, StageLegend } from '@/components/supervisor/chart-kit';
import { StatusDonut } from '@/components/supervisor/status-donut';
import { DepartmentTable } from '@/components/supervisor/department-table';
import {
    DepartmentStackChart,
    ResultLevelChart,
    SchoolStatusBar,
    SubmissionRateChart,
} from '@/components/supervisor/status-charts';
import { formatThaiDate, formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import SupervisorEvaluationController from '@/actions/App/Http/Controllers/Supervisor/EvaluationController';
import { dashboard } from '@/routes/supervisor';
import type { SupervisorDashboardProps } from '@/types/supervisor-dashboard';
import { useTranslation } from 'react-i18next';

const selectClass =
    'h-10 rounded-lg border bg-card px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

export default function SupervisorDashboard(props: SupervisorDashboardProps) {
    const {
        periods,
        selectedPeriodId,
        departmentOptions,
        selectedDepartment,
        totals,
        departments,
    } = props;
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);

    // Filters live in the query string; the old charts fade while the new data loads.
    const applyFilters = (next: {
        period?: number | null;
        department?: string | null;
    }) => {
        const query = {
            period: next.period !== undefined ? next.period : selectedPeriodId,
            department:
                next.department !== undefined
                    ? next.department
                    : selectedDepartment,
        };
        router.get(
            dashboard({
                query: {
                    period: query.period ?? undefined,
                    department: query.department ?? undefined,
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setLoading(true),
                onFinish: () => setLoading(false),
            },
        );
    };

    const reviewedTotal = Object.values(props.resultLevels).reduce(
        (sum, n) => sum + n,
        0,
    );

    return (
        <>
            <Head title={t('ภาพรวม (MIS)')} />

            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div>
                    <h1 className="page-title text-2xl font-semibold">
                        {t('ภาพรวมการประเมินผลการปฏิบัติงาน')}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t('ข้อมูลจากระบบ · นับเฉพาะครูผู้รับการประเมิน {{n}} คน', {
                            n: totals.total,
                        })}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                    <select
                        aria-label={t('รอบการประเมิน')}
                        value={selectedPeriodId ?? ''}
                        onChange={(e) =>
                            applyFilters({
                                period: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                            })
                        }
                        className={selectClass}
                    >
                        {periods.length === 0 && (
                            <option value="">{t('ยังไม่มีรอบการประเมิน')}</option>
                        )}
                        {periods.map((p) => (
                            <option key={p.id} value={p.id}>
                                {t('รอบ: {{name}} ({{start}} – {{end}})', {
                                    name: p.name,
                                    start: formatThaiDate(p.startDate),
                                    end: formatThaiDate(p.endDate),
                                })}
                                {p.isCurrent && ' · '}
                                {p.isCurrent && t('ปัจจุบัน')}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label={t('กลุ่มสาระ')}
                        value={selectedDepartment ?? ''}
                        onChange={(e) =>
                            applyFilters({ department: e.target.value || null })
                        }
                        className={selectClass}
                    >
                        <option value="">{t('ทุกกลุ่มสาระ')}</option>
                        {departmentOptions.map((d) => (
                            <option key={d.slug} value={d.slug}>
                                {t(d.name)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {props.window && <WindowBanner window={props.window} />}
            <DashboardAnnouncements data={props.announcements} />

            <div
                className={cn(
                    'space-y-6 transition-opacity',
                    loading && 'opacity-50',
                )}
                aria-busy={loading}
            >
                <ChartCard
                    title={t('สถานะแบบประเมินทั้งโรงเรียน')}
                    aside={<StageLegend />}
                >
                    <div className="mt-3">
                        <SchoolStatusBar totals={totals} />
                    </div>
                </ChartCard>

                <div className="grid gap-6 xl:grid-cols-2">
                    <ChartCard
                        title={t('อัตราการส่งรายกลุ่มสาระ')}
                        aside={
                            <span className="text-xs text-muted-foreground">
                                {t('ส่งแล้ว + ประเมินแล้ว ÷ ครูในกลุ่ม')}
                            </span>
                        }
                        note={t(
                            'เรียงลำดับจากอัตราการส่งน้อยไปมาก · เส้นประ = เป้าหมาย {{target}}% · คลิกที่แถบเพื่อดูเฉพาะกลุ่มนั้น',
                            { target: props.targetPercent },
                        )}
                    >
                        <SubmissionRateChart
                            rows={departments}
                            target={props.targetPercent}
                            onSelect={(slug) =>
                                applyFilters({ department: slug })
                            }
                        />
                    </ChartCard>
                    <ChartCard
                        title={t('สถานะรายกลุ่มสาระ (จำนวนคน)')}
                        aside={<StageLegend />}
                        note={t(
                            'วางเมาส์หรือกดแป้น Tab ที่แถบเพื่อแสดงตัวเลข · ความยาวแถบ = จำนวนครูในกลุ่ม',
                        )}
                    >
                        <DepartmentStackChart
                            rows={departments}
                            onSelect={(slug) =>
                                applyFilters({ department: slug })
                            }
                        />
                    </ChartCard>
                </div>

                <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-[340px_minmax(0,1fr)_400px]">
                    <ChartCard
                        title={t('สัดส่วนสถานะแบบประเมิน')}
                        note={t(
                            'ครูผู้รับการประเมินทั้งหมด {{n}} คน · เลือกสถานะหรือคลิกที่ชิ้นวงกลม',
                            { n: totals.total },
                        )}
                    >
                        <StatusDonut totals={totals} />
                    </ChartCard>
                    <ChartCard
                        title={t('ระดับผลการประเมิน')}
                        aside={
                            <span className="text-sm text-muted-foreground">
                                {t('ประเมินแล้ว {{n}} คน', { n: reviewedTotal })}
                                {props.averageSupervisorScore !== null && (
                                    <>
                                        {' '}
                                        · {t('คะแนนเฉลี่ย')}{' '}
                                        <b className="text-foreground">
                                            {props.averageSupervisorScore.toFixed(
                                                2,
                                            )}
                                        </b>
                                    </>
                                )}
                            </span>
                        }
                    >
                        <div className="mt-3">
                            <ResultLevelChart levels={props.resultLevels} />
                        </div>
                    </ChartCard>
                    <PendingQueue {...props} />
                </div>

                <DepartmentTable
                    title={t('สรุปรายกลุ่มสาระ')}
                    meta={[
                        t('{{n}} กลุ่มสาระ', { n: departments.length }),
                        t('รายละเอียดตัวเลขของกราฟด้านบน · คลิกที่แถวเพื่อดูเฉพาะกลุ่มนั้น'),
                    ]}
                    rows={departments}
                    totals={totals}
                    target={props.targetPercent}
                    filtered={selectedDepartment !== null}
                    onSelect={(slug) => applyFilters({ department: slug })}
                />
            </div>
        </>
    );
}

/** "นางสาวสมศรี ใจดี" → "สมศรี" (for the photo's initial) */
const firstNameOf = (fullName: string) =>
    (fullName.split(' ')[0] ?? '').replace(
        /^(นางสาว|นาง|นาย|ว่าที่ ?ร\.?ต\.?)/,
        '',
    );

function PendingQueue({
    pending,
    pendingTotal,
    canEvaluate,
    selectedPeriodId,
}: SupervisorDashboardProps) {
    const { t } = useTranslation();

    return (
        <section className="h-fit overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-4">
                <h2 className="text-lg font-semibold">
                    {t('ส่งแล้ว รอการประเมิน')}
                </h2>
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950">
                    {t('{{n}} รายการ', { n: pendingTotal })}
                </span>
            </div>
            {pending.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                    {t('ไม่มีแบบประเมินที่รอการประเมิน')}
                </p>
            ) : (
                <ul className="divide-y">
                    {pending.map((item) => (
                        <li
                            key={item.evaluationId}
                            className="flex items-center gap-3 px-5 py-3"
                        >
                            <PersonPhoto
                                src={item.avatarUrl}
                                name={item.teacherName}
                                firstName={firstNameOf(item.teacherName)}
                                size={32}
                            />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold">
                                    {item.teacherName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {[
                                        item.department && t(item.department),
                                        item.academicStanding &&
                                            t(item.academicStanding),
                                        item.selfScore !== null &&
                                            t('ตนเอง {{score}}', {
                                                score: item.selfScore.toFixed(
                                                    2,
                                                ),
                                            }),
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                                <p
                                    className={cn(
                                        'text-xs',
                                        item.waitingDays >= 7
                                            ? 'font-semibold text-destructive'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {item.waitingDays === 0
                                        ? t('ส่งเมื่อวันนี้')
                                        : t('ส่งเมื่อ {{n}} วันที่แล้ว', {
                                              n: item.waitingDays,
                                          })}
                                </p>
                            </div>
                            <Link
                                href={SupervisorEvaluationController.show(
                                    item.evaluationId,
                                )}
                                className={cn(
                                    'rounded-lg px-3 py-1.5 text-sm whitespace-nowrap',
                                    canEvaluate
                                        ? 'bg-primary text-primary-foreground'
                                        : 'border text-muted-foreground',
                                )}
                            >
                                {canEvaluate ? t('ประเมิน') : t('ดูรายละเอียด')}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
            <Link
                href={SupervisorEvaluationController.index({
                    query: {
                        status: 'submitted',
                        period: selectedPeriodId ?? undefined,
                    },
                })}
                className="block border-t py-3 text-center text-sm text-primary hover:bg-muted"
            >
                {t('ดูทั้งหมด →')}
            </Link>
        </section>
    );
}

function WindowBanner({
    window: w,
}: {
    window: NonNullable<SupervisorDashboardProps['window']>;
}) {
    const { t } = useTranslation();
    const summary = windowSummary(w);

    return (
        <div
            className={cn(
                'mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border px-4 py-3 text-sm',
                summary.tone === 'error'
                    ? 'border-amber-500 bg-amber-400 text-amber-950'
                    : 'bg-card',
            )}
        >
            <span className="font-semibold">
                {t('รอบ {{name}}: ครู{{headline}}', {
                    name: w.name,
                    headline: summary.headline,
                })}
            </span>
            {summary.detail && w.accepting && (
                <span className="text-muted-foreground">{summary.detail}</span>
            )}
            {w.reviewClosesAt && (
                <span>
                    {t('กำหนดการประเมินแล้วเสร็จภายใน {{date}}', {
                        date: formatThaiDateTime(w.reviewClosesAt),
                    })}
                </span>
            )}
        </div>
    );
}
