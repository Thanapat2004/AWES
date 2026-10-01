import { Head, Link } from '@inertiajs/react';
import { ExportButtons } from '@/components/evaluation/export-download';
import { exportMethod } from '@/routes/teacher/evaluations';
import { CirclePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import EvaluationController from '@/actions/App/Http/Controllers/Teacher/EvaluationController';
import { StatusBadge } from '@/components/teacher/status-badge';
import { formatThaiDate } from '@/lib/thai-date';

type Row = {
    id: number;
    periodName: string;
    academicYear: string;
    startDate: string;
    endDate: string;
    status: 'draft' | 'returned' | 'submitted' | 'reviewed';
    /** past the deadline — the continue / resubmit button is disabled */
    locked: boolean;
    totalSelf: string | null;
    totalSupervisor: string | null;
    resultLevel: string | null;
};

type Props = {
    evaluations: Row[];
    currentPeriod: {
        name: string;
        accepting: boolean;
        startDate: string;
        endDate: string;
    } | null;
    canStart: boolean;
};

export default function EvaluationsIndex({
    evaluations,
    currentPeriod,
    canStart,
}: Props) {
    const { t } = useTranslation();

    return (
        <>
            <Head title={t('แบบประเมินของฉัน')} />
            <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {t('แบบประเมินของฉัน')}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {currentPeriod
                            ? t('รอบปัจจุบัน: {{name}} ({{start}} – {{end}})', {
                                  name: currentPeriod.name,
                                  start: formatThaiDate(
                                      currentPeriod.startDate,
                                  ),
                                  end: formatThaiDate(currentPeriod.endDate),
                              })
                            : t('ยังไม่เปิดรอบการประเมิน')}
                    </p>
                    {currentPeriod && !currentPeriod.accepting && (
                        <p className="mt-1 text-sm font-medium text-destructive">
                            {t(
                                'หมดเวลาส่งแบบประเมินแล้ว — ติดต่อผู้ดูแลระบบเพื่อขอขยายเวลา',
                            )}
                        </p>
                    )}
                </div>
                {canStart && (
                    <Link
                        href={EvaluationController.store()}
                        as="button"
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground transition-transform active:scale-95"
                    >
                        <CirclePlus className="size-5" /> {t('ทำแบบประเมินรอบนี้')}
                    </Link>
                )}
            </div>

            <div className="overflow-hidden rounded-xl border bg-card">
                {evaluations.length === 0 ? (
                    <p className="px-6 py-16 text-center text-muted-foreground">
                        {t('ยังไม่มีแบบประเมิน')}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted text-xs font-semibold text-secondary-foreground">
                                <tr>
                                    <th className="px-6 py-4">
                                        {t('รอบการประเมิน')}
                                    </th>
                                    <th className="px-6 py-4">{t('สถานะ')}</th>
                                    <th className="px-6 py-4 text-right">
                                        {t('คะแนนตนเอง')}
                                    </th>
                                    <th className="px-6 py-4 text-right">
                                        {t('ผู้บังคับบัญชา')}
                                    </th>
                                    <th className="px-6 py-4 text-right">
                                        {t('การจัดการ')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {evaluations.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-muted/50"
                                    >
                                        <td className="px-6 py-4">
                                            <p className="font-semibold">
                                                {t(
                                                    '{{name}} · ปีการศึกษา {{year}}',
                                                    {
                                                        name: row.periodName,
                                                        year: row.academicYear,
                                                    },
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatThaiDate(row.startDate)}{' '}
                                                – {formatThaiDate(row.endDate)}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <StatusBadge
                                                status={
                                                    row.locked
                                                        ? 'expired'
                                                        : row.status
                                                }
                                            />
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {row.totalSelf ?? '—'}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {row.totalSupervisor ?? '—'}
                                            {row.resultLevel && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {t(row.resultLevel)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right whitespace-nowrap">
                                            {row.status === 'reviewed' && (
                                                <ExportButtons
                                                    compact
                                                    className="mr-2 align-middle"
                                                    href={(format) =>
                                                        exportMethod({
                                                            evaluation: row.id,
                                                            format,
                                                        }).url
                                                    }
                                                />
                                            )}
                                            {row.locked ? (
                                                <span
                                                    role="button"
                                                    aria-disabled="true"
                                                    title={t(
                                                        'หมดเวลาส่งแบบประเมิน — ติดต่อผู้ดูแลระบบเพื่อขอขยายเวลา',
                                                    )}
                                                    className="cursor-not-allowed rounded bg-primary/35 px-4 py-1.5 text-primary-foreground"
                                                >
                                                    {row.status === 'returned'
                                                        ? t('แก้ไขส่งใหม่')
                                                        : t('ทำต่อ')}
                                                </span>
                                            ) : (
                                                <Link
                                                    href={
                                                        [
                                                            'draft',
                                                            'returned',
                                                        ].includes(row.status)
                                                            ? EvaluationController.edit(
                                                                  row.id,
                                                              )
                                                            : EvaluationController.show(
                                                                  row.id,
                                                              )
                                                    }
                                                    className={
                                                        [
                                                            'draft',
                                                            'returned',
                                                        ].includes(row.status)
                                                            ? 'rounded bg-primary px-4 py-1.5 text-primary-foreground'
                                                            : 'rounded border px-4 py-1.5 text-muted-foreground hover:bg-surface-container'
                                                    }
                                                >
                                                    {row.status === 'returned'
                                                        ? t('แก้ไขส่งใหม่')
                                                        : row.status === 'draft'
                                                          ? t('ทำต่อ')
                                                          : t('รายละเอียด')}
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}
