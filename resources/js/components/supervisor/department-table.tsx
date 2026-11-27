import { ChevronRight } from 'lucide-react';
import {
    OverallBadge,
    STAGES,
    VIZ,
    pct,
    stageCount,
} from '@/components/supervisor/chart-kit';
import { TablePanel } from '@/components/table-panel';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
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
    title,
    meta,
}: {
    rows: DepartmentRow[];
    totals: StatusCounts;
    target: number;
    onSelect: (slug: string) => void;
    filtered: boolean;
    /** when given, the table renders as its own TablePanel (title + "fact • fact" line) */
    title?: string;
    meta?: (string | null | false | undefined)[];
}) {
    const { t } = useTranslation();

    const table = (
        <Table className="min-w-[760px]">
            <TableHeader>
                <TableRow>
                    <TableHead>{t('กลุ่มสาระ')}</TableHead>
                    <TableHead>{t('สถานะแบบประเมิน (คน)')}</TableHead>
                    <TableHead className="text-center">
                        {t('ส่งแล้ว / ครูทั้งหมด')}
                    </TableHead>
                    <TableHead className="w-48">
                        {t('อัตราการส่ง (เป้า {{target}}%)', { target })}
                    </TableHead>
                    <TableHead>{t('สถานะภาพรวม')}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((row) => (
                    <TableRow
                        key={row.slug}
                        tabIndex={0}
                        onClick={() => onSelect(row.slug)}
                        onKeyDown={(e) =>
                            e.key === 'Enter' && onSelect(row.slug)
                        }
                        className="cursor-pointer outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                        aria-label={t('{{name}} — ดูเฉพาะกลุ่มนี้', {
                            name: t(row.name),
                        })}
                    >
                        <TableCell className="font-semibold">
                            {t(row.name)}
                        </TableCell>
                        <TableCell>
                            <StageBreakdown row={row} />
                        </TableCell>
                        <TableCell className="text-center tabular-nums">
                            <b className="text-base">
                                {row.submitted + row.reviewed}
                            </b>
                            <span className="text-muted-foreground">
                                {' '}
                                / {row.total}
                            </span>
                        </TableCell>
                        <TableCell>
                            <RateBar
                                rate={row.submissionRate}
                                target={target}
                            />
                        </TableCell>
                        <TableCell>
                            <span className="flex items-center justify-between gap-2">
                                <OverallBadge row={row} />
                                <ChevronRight
                                    className="size-4 text-muted-foreground"
                                    aria-hidden
                                />
                            </span>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
            <tfoot className="border-t bg-muted/50 font-semibold">
                <tr>
                    <TableCell>
                        {filtered ? t('รวม') : t('รวมทั้งโรงเรียน')}
                    </TableCell>
                    <TableCell>
                        <StageBreakdown row={totals} />
                    </TableCell>
                    <TableCell className="text-center tabular-nums">
                        <b className="text-base">
                            {totals.submitted + totals.reviewed}
                        </b>
                        <span className="font-normal text-muted-foreground">
                            {' '}
                            / {totals.total}
                        </span>
                    </TableCell>
                    <TableCell>
                        <RateBar rate={totals.submissionRate} target={target} />
                    </TableCell>
                    <TableCell />
                </tr>
            </tfoot>
        </Table>
    );

    if (title === undefined) {
        return table;
    }

    return (
        <TablePanel
            title={title}
            meta={meta ?? [t('{{n}} กลุ่มสาระ', { n: rows.length })]}
        >
            {table}
        </TablePanel>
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
            <div className="relative h-2.5 flex-1 rounded-full bg-muted">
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
