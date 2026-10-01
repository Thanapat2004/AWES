import { ChevronRight } from 'lucide-react';
import {
    OverallBadge,
    STAGES,
    VIZ,
    pct,
    stageCount,
} from '@/components/supervisor/chart-kit';
import { cn } from '@/lib/utils';
import type { DepartmentRow, StatusCounts } from '@/types/supervisor-dashboard';
import { useTranslation } from 'react-i18next';

/**
 * สรุปรายกลุ่มสาระ as a readable table: one row per department with the 4 stages
 * as labelled count chips + a thin stacked bar, submitted-of-total, and the rate.
 */
export function DepartmentTable({
    rows,
    totals,
    target,
    onSelect,
    filtered,
}: {
    rows: DepartmentRow[];
    totals: StatusCounts;
    target: number;
    onSelect: (slug: string) => void;
    filtered: boolean;
}) {
    const { t } = useTranslation();

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-separate border-spacing-y-2 text-sm">
                <thead className="text-left text-xs text-secondary-foreground">
                    <tr>
                        <th className="px-3 font-semibold">{t('กลุ่มสาระ')}</th>
                        <th className="px-3 font-semibold">
                            {t('สถานะแบบประเมิน (คน)')}
                        </th>
                        <th className="px-3 text-center font-semibold">
                            {t('ส่งแล้ว / ครูทั้งหมด')}
                        </th>
                        <th className="w-48 px-3 font-semibold">
                            {t('อัตราการส่ง (เป้า {{target}}%)', { target })}
                        </th>
                        <th className="px-3 font-semibold">
                            {t('สถานะภาพรวม')}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.slug}
                            tabIndex={0}
                            onClick={() => onSelect(row.slug)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' && onSelect(row.slug)
                            }
                            className="cursor-pointer bg-muted/60 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg"
                            aria-label={t('{{name}} — ดูเฉพาะกลุ่มนี้', {
                                name: t(row.name),
                            })}
                        >
                            <td className="px-3 py-3 font-semibold">
                                {t(row.name)}
                            </td>
                            <td className="px-3 py-3">
                                <StageBreakdown row={row} />
                            </td>
                            <td className="px-3 py-3 text-center tabular-nums">
                                <b className="text-base">
                                    {row.submitted + row.reviewed}
                                </b>
                                <span className="text-muted-foreground">
                                    {' '}
                                    / {row.total}
                                </span>
                            </td>
                            <td className="px-3 py-3">
                                <RateBar
                                    rate={row.submissionRate}
                                    target={target}
                                />
                            </td>
                            <td className="px-3 py-3">
                                <span className="flex items-center justify-between gap-2">
                                    <OverallBadge row={row} />
                                    <ChevronRight
                                        className="size-4 text-muted-foreground"
                                        aria-hidden
                                    />
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="bg-accent font-semibold [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg">
                        <td className="px-3 py-3">
                            {filtered ? t('รวม') : t('รวมทั้งโรงเรียน')}
                        </td>
                        <td className="px-3 py-3">
                            <StageBreakdown row={totals} />
                        </td>
                        <td className="px-3 py-3 text-center tabular-nums">
                            <b className="text-base">
                                {totals.submitted + totals.reviewed}
                            </b>
                            <span className="font-normal text-muted-foreground">
                                {' '}
                                / {totals.total}
                            </span>
                        </td>
                        <td className="px-3 py-3">
                            <RateBar
                                rate={totals.submissionRate}
                                target={target}
                            />
                        </td>
                        <td />
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}

function StageBreakdown({ row }: { row: StatusCounts }) {
    const { t } = useTranslation();

    return (
        <div className="space-y-1.5">
            <div
                className="flex h-2 gap-[2px] overflow-hidden rounded"
                aria-hidden
            >
                {STAGES.map((s) => {
                    const n = stageCount(row, s.key);

                    return n > 0 ? (
                        <span
                            key={s.key}
                            style={{ flex: n, background: s.color }}
                        />
                    ) : null;
                })}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                {STAGES.map((s) => (
                    <span
                        key={s.key}
                        className="flex items-center gap-1 whitespace-nowrap"
                    >
                        <span
                            className="inline-block size-2.5 rounded-sm"
                            style={{ background: s.color }}
                            aria-hidden
                        />
                        <span className="text-muted-foreground">
                            {/* i18n-ignore */}
                            {t(s.label.replace(' (ยังไม่ส่ง)', ''))}
                        </span>
                        <b className="tabular-nums">{stageCount(row, s.key)}</b>
                    </span>
                ))}
                {row.returned > 0 && (
                    <span className="text-muted-foreground">
                        {t('(ส่งกลับแก้ไข {{n}})', { n: row.returned })}
                    </span>
                )}
            </div>
        </div>
    );
}

function RateBar({ rate, target }: { rate: number; target: number }) {
    const low = rate < 50;

    return (
        <div className="flex items-center gap-2">
            <div className="relative h-2.5 flex-1 rounded-full bg-card">
                <div
                    className="h-full rounded-full"
                    style={{ width: `${pct(rate, 100)}%`, background: VIZ.bar }}
                />
                <div
                    className="absolute -inset-y-1"
                    style={{
                        left: `${target}%`,
                        borderLeft: `2px dashed ${VIZ.target}`,
                    }}
                    aria-hidden
                />
            </div>
            <span
                className={cn(
                    'w-14 text-right font-semibold tabular-nums',
                    low && 'text-destructive',
                )}
            >
                {rate.toFixed(1)}%
            </span>
        </div>
    );
}
