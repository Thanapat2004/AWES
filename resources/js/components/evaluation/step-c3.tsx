import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { Card } from '@/components/evaluation/fields';
import {
    LevelPicker,
    SupervisorLevel,
} from '@/components/evaluation/level-picker';
import { LevelLegend } from '@/components/evaluation/step-part1';
import { levelLabels } from '@/lib/level-hints';
import { component3Raw, component3Score, fmt } from '@/lib/evaluation-scoring';

export function StepC3() {
    const { t } = useTranslation();
    const { state, update, form } = useEvaluation();

    return (
        <Card
            title={t(
                'องค์ประกอบที่ 3 : การปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ',
            )}
            description={t(
                '10 รายการ · คะแนน 1–4 · คะแนนประเมิน = คะแนนรวม ÷ 4 (เต็ม 10) · ไม่ต้องแนบหลักฐาน',
            )}
        >
            <LevelLegend labels={form.levels_4} />
            <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-muted text-xs text-secondary-foreground">
                        <tr>
                            <th className="w-12 p-2">{t('ที่')}</th>
                            <th className="p-2 text-left">
                                {t('รายการประเมิน')}
                            </th>
                            <th className="w-48 p-2">{t('ตนเอง (1–4)')}</th>
                            <th className="p-2">{t('ผู้บังคับบัญชา')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {state.c3.items.map((item, i) => (
                            <tr key={item.no}>
                                <td className="p-2 text-center">{item.no}</td>
                                <td className="p-2">{form.c3[item.no]}</td>
                                <td className="p-2">
                                    <div className="flex justify-center">
                                        <LevelPicker
                                            name={`c3.items.${i}.self`}
                                            ariaLabel={t(
                                                'องค์ประกอบที่ 3 ข้อ {{no}}',
                                                {
                                                    no: item.no,
                                                },
                                            )}
                                            value={item.self}
                                            labels={levelLabels(
                                                form.level_hints?.c3,
                                                (l) => l,
                                            )}
                                            onChange={(level) =>
                                                update(
                                                    (d) =>
                                                        void (d.c3.items[
                                                            i
                                                        ].self = level),
                                                )
                                            }
                                        />
                                    </div>
                                </td>
                                <td className="p-2">
                                    <div className="flex justify-center">
                                        <SupervisorLevel
                                            compact
                                            value={item.supervisor}
                                            self={item.self}
                                            name={`c3.items.${i}.supervisor`}
                                            labels={levelLabels(
                                                form.level_hints?.c3,
                                                (l) => l,
                                            )}
                                            onChange={(level) =>
                                                update(
                                                    (d) =>
                                                        void (d.c3.items[
                                                            i
                                                        ].supervisor = level),
                                                )
                                            }
                                        />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="bg-accent font-semibold">
                            <td />
                            <td className="p-2">
                                {t('คะแนนรวม / แปลงเป็นฐาน 10')}
                            </td>
                            <td className="p-2 text-center">
                                {component3Raw(state)} / 40 →{' '}
                                <span className="text-primary">
                                    {fmt(component3Score(state))}
                                </span>
                            </td>
                            <td className="p-2 text-center">
                                {state.c3.items.some(
                                    (i) => i.supervisor !== null,
                                )
                                    ? fmt(component3Score(state, 'supervisor'))
                                    : '—'}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Card>
    );
}
