import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { Card, FieldError } from '@/components/evaluation/fields';
import {
    component1Score,
    component2Score,
    component3Score,
    fmt,
    hasSupervisorScores,
    part1Score,
    part2Score,
    resultLevel,
    totalScore,
} from '@/lib/evaluation-scoring';

export function ScoreSummary() {
    const { t } = useTranslation();
    const { state, form } = useEvaluation();
    const supervised = hasSupervisorScores(state);
    const sup = (n: number) => (supervised ? fmt(n) : '—');
    const total = totalScore(state, form);

    const rows = [
        {
            name: 'องค์ประกอบที่ 1 ประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง',
            detail: t('ตอนที่ 1 {{p1}}/60 · ตอนที่ 2 {{p2}}/20', {
                p1: part1Score(state),
                p2: fmt(part2Score(state, form)),
            }),
            full: 80,
            self: component1Score(state, form),
            supervisor: component1Score(state, form, 'supervisor'),
        },
        {
            name: 'องค์ประกอบที่ 2 การมีส่วนร่วมในการพัฒนาการศึกษา',
            full: 10,
            self: component2Score(state),
            supervisor: component2Score(state, 'supervisor'),
        },
        {
            name: 'องค์ประกอบที่ 3 การปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ',
            full: 10,
            self: component3Score(state),
            supervisor: component3Score(state, 'supervisor'),
        },
    ];

    return (
        <Card title={t('ส่วนที่ 2 : สรุปผลการประเมิน')}>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-muted text-xs text-secondary-foreground">
                        <tr>
                            <th className="p-3 text-left">
                                {t('องค์ประกอบการประเมิน')}
                            </th>
                            <th className="p-3">{t('คะแนนเต็ม')}</th>
                            <th className="p-3">{t('ประเมินตนเอง')}</th>
                            <th className="p-3">{t('ผู้บังคับบัญชา')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((row) => (
                            <tr key={row.name}>
                                <td className="p-3">
                                    {t(row.name)}
                                    {row.detail && (
                                        <p className="text-xs text-muted-foreground">
                                            {row.detail}
                                        </p>
                                    )}
                                </td>
                                <td className="p-3 text-center">{row.full}</td>
                                <td className="p-3 text-center font-semibold">
                                    {fmt(row.self)}
                                </td>
                                <td className="p-3 text-center">
                                    {sup(row.supervisor)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-accent font-bold">
                            <td className="p-3">{t('คะแนนรวม')}</td>
                            <td className="p-3 text-center">100</td>
                            <td className="p-3 text-center text-lg text-primary">
                                {fmt(total)}
                            </td>
                            <td className="p-3 text-center">
                                {sup(totalScore(state, form, 'supervisor'))}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            <p className="mt-3 text-sm">
                {t('ระดับผลประเมิน (ตนเอง):')}{' '}
                <b className="text-primary">{t(resultLevel(total))}</b>{' '}
                <span className="text-xs text-muted-foreground">
                    {t(
                        '(ดีเด่น ≥90 · ดีมาก 80–89.99 · ดี 70–79.99 · พอใช้ 60–69.99 · ปรับปรุง ≤59.99)',
                    )}
                </span>
            </p>
        </Card>
    );
}

export function StepSummary({
    certified,
    onCertifiedChange,
}: {
    certified: boolean;
    onCertifiedChange: (value: boolean) => void;
}) {
    const { t } = useTranslation();

    return (
        <div className="space-y-4">
            <ScoreSummary />
            <Card title={t('ส่วนที่ 3.1 : ผลการประเมินตนเอง')}>
                <label
                    className="flex items-start gap-3 text-sm"
                    data-error-for="certify"
                >
                    <input
                        type="checkbox"
                        checked={certified}
                        onChange={(e) => onCertifiedChange(e.target.checked)}
                        className="mt-1 size-4 accent-primary"
                    />
                    {t('ข้าพเจ้าขอรับรองว่าได้ประเมินตนเองตรงตามความเป็นจริง')}
                </label>
                <FieldError name="certify" />
                <p className="mt-2 text-xs text-muted-foreground">
                    {t(
                        'เมื่อกด "ส่งแบบประเมิน" ระบบจะบันทึกวันที่ลงนามเป็นวันนี้ และจะแก้ไขไม่ได้จนกว่าผู้บังคับบัญชาส่งกลับ',
                    )}
                </p>
            </Card>
        </div>
    );
}
