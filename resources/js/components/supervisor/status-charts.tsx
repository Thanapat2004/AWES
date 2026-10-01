import { TriangleAlert } from 'lucide-react';
import {
    ChartTooltip,
    OVERALL,
    STAGES,
    VIZ,
    pct,
    stageCount,
    useChartTooltip,
} from '@/components/supervisor/chart-kit';
import type {
    DepartmentRow,
    ResultLevel,
    StatusCounts,
} from '@/types/supervisor-dashboard';
import { useTranslation } from 'react-i18next';

const f1 = (n: number) => n.toFixed(1);

/* Label column width shared by G2 and G3 (narrower on phones; names truncate with …). */
const LABEL_W = '[--lw:7.5rem] sm:[--lw:11rem]';

/** G1 — whole-school status, one 100% bar split into the 4 stages. */
export function SchoolStatusBar({ totals }: { totals: StatusCounts }) {
    const { t } = useTranslation();
    const { tip, bind } = useChartTooltip();

    if (totals.total === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                {t('ยังไม่มีข้อมูลครูในตัวกรองนี้')}
            </p>
        );
    }

    return (
        <>
            <div
                className="flex h-10 gap-[2px] overflow-hidden rounded"
                role="list"
                aria-label={t('สถานะแบบประเมินทั้งโรงเรียน')}
            >
                {STAGES.map((stage) => {
                    const n = stageCount(totals, stage.key);
                    const share = pct(n, totals.total);

                    if (n === 0) {
                        return null;
                    }

                    return (
                        <div
                            key={stage.key}
                            role="listitem"
                            aria-label={t('{{label}} {{n}} คน ({{share}}%)', {
                                label: t(stage.label),
                                n,
                                share: f1(share),
                            })}
                            {...bind(t(stage.label), [
                                {
                                    label: t('จำนวน'),
                                    value: t('{{n}} คน', { n }),
                                },
                                {
                                    label: t('สัดส่วน'),
                                    value: `${f1(share)}%`,
                                },
                            ])}
                            style={{
                                width: `${share}%`,
                                background: stage.color,
                                color: stage.text,
                            }}
                            className="flex items-center justify-center overflow-hidden text-xs font-semibold whitespace-nowrap outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                        >
                            {share >= 12
                                ? t('{{n}} คน ({{share}}%)', {
                                      n,
                                      share: share.toFixed(0),
                                  })
                                : share >= 3
                                  ? n
                                  : ''}
                        </div>
                    );
                })}
            </div>
            <ChartTooltip tip={tip} />
        </>
    );
}

/** G2 — submission rate per department, single-hue bars + dashed target line. */
export function SubmissionRateChart({
    rows,
    target,
    onSelect,
}: {
    rows: DepartmentRow[];
    target: number;
    onSelect: (slug: string) => void;
}) {
    const { t } = useTranslation();
    const { tip, bind } = useChartTooltip();
    const ticks = [0, 25, 50, 75, 100];

    return (
        <div className={`relative ${LABEL_W} pt-5 pr-[7.5rem] pl-[var(--lw)]`}>
            <span
                className="absolute top-0 -translate-x-1/2 text-[0.7rem] font-semibold whitespace-nowrap"
                style={{
                    left: `calc(var(--lw) + (100% - var(--lw) - 7.5rem) * ${target / 100})`,
                    color: VIZ.target,
                }}
            >
                {t('เป้าหมาย {{target}}%', { target })}
            </span>
            <div className="relative">
                <div
                    className="pointer-events-none absolute inset-0"
                    aria-hidden
                >
                    {ticks.map((tick) => (
                        <div
                            key={tick}
                            className="absolute inset-y-0"
                            style={{
                                left: `${tick}%`,
                                borderLeft: `1px solid ${VIZ.grid}`,
                            }}
                        />
                    ))}
                    <div
                        className="absolute inset-y-0"
                        style={{
                            left: `${target}%`,
                            borderLeft: `2px dashed ${VIZ.target}`,
                        }}
                    />
                </div>
                <ul className="relative space-y-2">
                    {rows.map((row) => {
                        const low = row.submissionRate < 50;

                        return (
                            <li key={row.slug} className="relative h-7">
                                <button
                                    type="button"
                                    onClick={() => onSelect(row.slug)}
                                    aria-label={[
                                        t('{{name}} อัตราการส่ง {{rate}}%', {
                                            name: t(row.name),
                                            rate: f1(row.submissionRate),
                                        }),
                                        low ? t('ต้องติดตาม') : null,
                                        '—',
                                        t('ดูเฉพาะกลุ่มนี้'),
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                    {...bind(t(row.name), [
                                        {
                                            label: t('อัตราการส่ง'),
                                            value: `${f1(row.submissionRate)}%`,
                                        },
                                        {
                                            label: t('ส่งแล้ว'),
                                            value: t('{{n}} / {{total}} คน', {
                                                n: row.submitted + row.reviewed,
                                                total: row.total,
                                            }),
                                        },
                                        {
                                            label: t('สถานะภาพรวม'),
                                            value: t(
                                                OVERALL[row.overall].label,
                                            ),
                                        },
                                    ])}
                                    className="absolute inset-0 w-full cursor-pointer rounded outline-none hover:bg-black/[0.03] focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    <span className="absolute top-1 left-[calc(var(--lw)*-1)] w-[calc(var(--lw)-0.5rem)] truncate text-right text-sm">
                                        {t(row.name)}
                                    </span>
                                    <span
                                        className="absolute top-1.5 left-0 h-4"
                                        style={{
                                            width: `${Math.max(row.submissionRate, 0.5)}%`,
                                            background: VIZ.bar,
                                            borderRadius: '0 4px 4px 0',
                                        }}
                                    />
                                    <span
                                        className="absolute top-0.5 rounded bg-card px-1 py-0.5 text-sm font-semibold whitespace-nowrap tabular-nums"
                                        style={{
                                            left: `calc(${row.submissionRate}% + 2px)`,
                                        }}
                                    >
                                        {f1(row.submissionRate)}%
                                        {low && (
                                            <span
                                                className="ml-1 inline-flex items-center gap-0.5 text-xs font-semibold"
                                                style={{ color: VIZ.critical }}
                                            >
                                                <TriangleAlert
                                                    className="size-3.5"
                                                    aria-hidden
                                                />
                                                {t('ต้องติดตาม')}
                                            </span>
                                        )}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
            <div
                className="relative mt-1 h-5 text-[0.7rem]"
                style={{ color: VIZ.muted }}
                aria-hidden
            >
                {ticks.map((tick) => (
                    <span
                        key={tick}
                        className="absolute -translate-x-1/2 tabular-nums"
                        style={{ left: `${tick}%` }}
                    >
                        {tick}%
                    </span>
                ))}
            </div>
            <ChartTooltip tip={tip} />
        </div>
    );
}

/** G3 — status per department as stacked bars; bar length = number of teachers. */
export function DepartmentStackChart({
    rows,
    onSelect,
}: {
    rows: DepartmentRow[];
    onSelect: (slug: string) => void;
}) {
    const { t } = useTranslation();
    const { tip, bind } = useChartTooltip();
    const max = Math.max(1, ...rows.map((r) => r.total));

    return (
        <>
            <ul className={`${LABEL_W} space-y-2`}>
                {rows.map((row) => (
                    <li key={row.slug}>
                        <button
                            type="button"
                            onClick={() => onSelect(row.slug)}
                            aria-label={[
                                `${t(row.name)}:`,
                                STAGES.map(
                                    (s) =>
                                        `${t(s.label)} ${stageCount(row, s.key)}`,
                                ).join(', ') + ',',
                                t('รวม {{n}} คน', { n: row.total }),
                                '—',
                                t('ดูเฉพาะกลุ่มนี้'),
                            ].join(' ')}
                            {...bind(t(row.name), [
                                ...STAGES.map((s) => ({
                                    label: t(s.label),
                                    value: t('{{n}} คน', {
                                        n: stageCount(row, s.key),
                                    }),
                                    color: s.color,
                                })),
                                {
                                    label: t('รวม'),
                                    value: t('{{n}} คน', { n: row.total }),
                                },
                            ])}
                            className="flex h-7 w-full cursor-pointer items-center gap-2 rounded text-left outline-none hover:bg-black/[0.03] focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <span className="w-[calc(var(--lw)-0.5rem)] shrink-0 truncate text-right text-sm">
                                {t(row.name)}
                            </span>
                            <span className="flex min-w-0 flex-1 items-center gap-2">
                                <span
                                    className="flex h-5 gap-[2px] overflow-hidden rounded"
                                    style={{
                                        width: `calc((100% - 3.5rem) * ${row.total / max})`,
                                    }}
                                >
                                    {STAGES.map((stage) => {
                                        const n = stageCount(row, stage.key);

                                        return n > 0 ? (
                                            <span
                                                key={stage.key}
                                                className="flex items-center justify-center overflow-hidden text-xs font-semibold"
                                                style={{
                                                    flex: n,
                                                    background: stage.color,
                                                    color: stage.text,
                                                }}
                                            >
                                                {n / max >= 0.08 ? n : ''}
                                            </span>
                                        ) : null;
                                    })}
                                </span>
                                <span
                                    className="text-xs whitespace-nowrap tabular-nums"
                                    style={{ color: VIZ.ink2 }}
                                >
                                    {t('{{n}} คน', { n: row.total })}
                                </span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            <ChartTooltip tip={tip} />
        </>
    );
}

/** G4 — result levels, single-hue vertical bars with the count on top. */
export function ResultLevelChart({
    levels,
}: {
    levels: Record<ResultLevel, number>;
}) {
    const { t } = useTranslation();
    const { tip, bind } = useChartTooltip();
    const entries = Object.entries(levels) as [ResultLevel, number][];
    const total = entries.reduce((sum, [, n]) => sum + n, 0);
    const max = Math.max(1, ...entries.map(([, n]) => n));

    if (total === 0) {
        return (
            <p className="py-10 text-center text-sm text-muted-foreground">
                {t('ยังไม่มีผลการประเมินที่ยืนยันแล้วในรอบนี้')}
            </p>
        );
    }

    return (
        <>
            <div
                className="flex h-56 items-end gap-4 border-b px-2 sm:gap-6 sm:px-4"
                style={{ borderColor: VIZ.axis }}
            >
                {entries.map(([level, n]) => (
                    <div
                        key={level}
                        aria-label={t('{{label}} {{n}} คน', {
                            label: t(level),
                            n,
                        })}
                        {...bind(t(level), [
                            { label: t('จำนวน'), value: t('{{n}} คน', { n }) },
                            {
                                label: t('สัดส่วน'),
                                value: `${f1(pct(n, total))}%`,
                            },
                        ])}
                        className="flex h-full flex-1 flex-col items-center justify-end rounded-t outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <span className="mb-1 text-sm font-semibold tabular-nums">
                            {t('{{n}} คน', { n })}
                        </span>
                        <span
                            className="w-full max-w-16"
                            style={{
                                height: `${(n / max) * 85}%`,
                                minHeight: n ? 4 : 0,
                                background: VIZ.bar,
                                borderRadius: '4px 4px 0 0',
                            }}
                        />
                    </div>
                ))}
            </div>
            <div
                className="flex gap-4 px-2 pt-2 text-sm sm:gap-6 sm:px-4"
                style={{ color: VIZ.ink2 }}
            >
                {entries.map(([level]) => (
                    <span key={level} className="flex-1 text-center">
                        {t(level)}
                    </span>
                ))}
            </div>
            <ChartTooltip tip={tip} />
        </>
    );
}
