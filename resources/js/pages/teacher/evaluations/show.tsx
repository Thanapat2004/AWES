import { ExportButtons } from '@/components/evaluation/export-download';
import { exportMethod } from '@/routes/teacher/evaluations';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EvaluationContext } from '@/components/evaluation/evaluation-context';
import { EvaluationHeader } from '@/components/evaluation/evaluation-header';
import { Card } from '@/components/evaluation/fields';
import { InstructionPanel } from '@/components/evaluation/instruction-panel';
import { StepC2 } from '@/components/evaluation/step-c2';
import { StepC3 } from '@/components/evaluation/step-c3';
import { StepGeneral } from '@/components/evaluation/step-general';
import { StepPart1 } from '@/components/evaluation/step-part1';
import { StepPart2 } from '@/components/evaluation/step-part2';
import { ScoreSummary } from '@/components/evaluation/step-summary';
import { formatThaiDate } from '@/lib/thai-date';
import { index as evaluationsIndex } from '@/routes/teacher/evaluations';
import type { EvaluationPageProps } from '@/types/evaluation';

type Props = EvaluationPageProps & {
    result: {
        total_self_score: string | null;
        total_supervisor_score: string | null;
        result_level: string | null;
        supervisor_comment: string | null;
        self_signed_date: string | null;
        supervisor_signed_date: string | null;
        acknowledged: boolean;
        acknowledged_date: string | null;
    } | null;
    /** true on the visit that recorded the acknowledgement */
    justAcknowledged: boolean;
};

const dateOnly = (value: string | null) =>
    value ? formatThaiDate(value.slice(0, 10)) : '—';

export default function ShowEvaluation(props: Props) {
    const { t } = useTranslation();
    const { result } = props;

    return (
        <EvaluationContext.Provider
            value={{
                ...props,
                update: () => undefined,
                readOnly: true,
                errors: {},
                saveNow: () => undefined,
            }}
        >
            <Head title={t('แบบประเมินผลการปฏิบัติงาน')} />
            <Link
                href={evaluationsIndex()}
                className="mb-4 inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
                <ArrowLeft className="size-4" /> {t('แบบประเมินของฉัน')}
            </Link>
            <EvaluationHeader />
            {props.evaluation.status === 'reviewed' && (
                <div className="-mt-2 mb-4 flex justify-end">
                    <ExportButtons
                        href={(format) =>
                            exportMethod({
                                evaluation: props.evaluation.id,
                                format,
                            }).url
                        }
                    />
                </div>
            )}
            <div className="space-y-4">
                <ScoreSummary />
                <InstructionPanel
                    sectionKey="result"
                    section={props.instructions.result}
                />
                <Card title={t('ส่วนที่ 3 : ผลการประเมิน')}>
                    <dl className="grid gap-3 text-sm md:grid-cols-2">
                        <div>
                            <dt className="text-muted-foreground">
                                {t('รับรองการประเมินตนเองเมื่อ')}
                            </dt>
                            <dd className="font-medium">
                                {dateOnly(result?.self_signed_date ?? null)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">
                                {t('ระดับผลการประเมิน (ผู้บังคับบัญชา)')}
                            </dt>
                            <dd className="font-medium">
                                {result?.result_level
                                    ? t(result.result_level)
                                    : t('รอผู้บังคับบัญชาประเมิน')}
                            </dd>
                        </div>
                        {result?.supervisor_comment && (
                            <div className="md:col-span-2">
                                <dt className="text-muted-foreground">
                                    {t('ความเห็นผู้บังคับบัญชา')}
                                </dt>
                                <dd>{result.supervisor_comment}</dd>
                            </div>
                        )}
                    </dl>
                    {props.evaluation.status === 'reviewed' && (
                        <div className="mt-4 border-t pt-4">
                            <p className="mb-2 text-sm font-semibold">
                                {t('ส่วนที่ 4 : การรับทราบผลการประเมิน')}
                            </p>
                            {result?.acknowledged && (
                                <p className="flex items-center gap-2 text-sm text-green-800">
                                    <CheckCircle2 className="size-5" />
                                    {props.justAcknowledged
                                        ? t(
                                              'ระบบบันทึกว่าคุณครูรับทราบผลการประเมินแล้ว (วันนี้)',
                                          )
                                        : t('รับทราบผลแล้ว เมื่อ {{date}}', {
                                              date: dateOnly(
                                                  result.acknowledged_date,
                                              ),
                                          })}
                                </p>
                            )}
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t(
                                    'การเปิดอ่านผลการประเมินครั้งแรกถือเป็นการรับทราบผล ระบบบันทึกวันที่ให้อัตโนมัติ',
                                )}
                            </p>
                        </div>
                    )}
                </Card>
                <StepGeneral />
                <StepPart1 />
                <StepPart2 />
                <StepC2 />
                <StepC3 />
            </div>
        </EvaluationContext.Provider>
    );
}
