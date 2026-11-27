import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { StatusBadge } from '@/components/teacher/status-badge';
import { fmt, totalScore } from '@/lib/evaluation-scoring';
import { formatThaiDate } from '@/lib/thai-date';

export function EvaluationHeader() {
    const { t } = useTranslation();
    const { form, period, evaluation, state } = useEvaluation();

    return (
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
                <p className="text-sm text-muted-foreground">{form.title}</p>
                <h1 className="page-title text-2xl font-semibold">
                    {form.subtitle}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t(
                        'รอบการประเมิน {{name}} ({{start}} – {{end}}) · ปีการศึกษา {{year}}',
                        {
                            name: period.name,
                            start: formatThaiDate(period.startDate),
                            end: formatThaiDate(period.endDate),
                            year: period.academicYear,
                        },
                    )}
                </p>
            </div>
            <div className="flex items-center gap-4">
                <StatusBadge status={evaluation.status} />
                <div className="text-right">
                    <p className="text-xs text-muted-foreground">
                        {t('คะแนนประเมินตนเอง')}
                    </p>
                    <p>
                        <span className="text-3xl font-bold text-primary">
                            {fmt(totalScore(state, form))}
                        </span>
                        <span className="text-muted-foreground"> / 100</span>
                    </p>
                </div>
            </div>
        </div>
    );
}
