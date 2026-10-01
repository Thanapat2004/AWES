import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { EvidenceField } from '@/components/evaluation/evidence-field';
import {
    Card,
    Field,
    NumberInput,
    TextInput,
    inputClass,
} from '@/components/evaluation/fields';
import {
    LevelPicker,
    SupervisorLevel,
} from '@/components/evaluation/level-picker';
import { LevelLegend } from '@/components/evaluation/step-part1';
import { levelLabels } from '@/lib/level-hints';
import { fmt, part2Raw, part2Score } from '@/lib/evaluation-scoring';
import { cn } from '@/lib/utils';

export function StepPart2() {
    const { t } = useTranslation();
    const { state, update, form, period, readOnly, errors } = useEvaluation();
    const p2 = state.c1.part2;
    const a = p2.achievement;
    const percent =
        a.students_total && a.students_total > 0
            ? ((a.students_level3_up ?? 0) / a.students_total) * 100
            : null;
    const met = percent !== null && percent >= period.targetPercent;
    const counts = Object.keys(form.excellence_levels).map(
        (level) =>
            [
                level,
                p2.excellence_works.filter((w) => w.level === level).length,
            ] as const,
    );

    return (
        <div className="space-y-4">
            <Card
                title={t(
                    'องค์ประกอบที่ 1 ตอนที่ 2 : ประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียน',
                )}
                description={t(
                    '3 รายการ · ฐาน 40 คะแนน → แปลงเป็น 20 คะแนน (× 20 ÷ 40)',
                )}
            >
                <Field
                    label={
                        <>
                            {t('ชื่อประเด็นท้าทาย (ตามข้อตกลง PA)')}{' '}
                            <span className="text-destructive">
                                * {t('จำเป็น')}
                            </span>
                        </>
                    }
                    name="c1.part2.challenge_title"
                >
                    <TextInput
                        value={p2.challenge_title}
                        invalid={Boolean(errors['c1.part2.challenge_title'])}
                        onChange={(v) =>
                            update((d) => void (d.c1.part2.challenge_title = v))
                        }
                    />
                </Field>
                <div className="mt-3">
                    <LevelLegend labels={form.levels_4} />
                </div>
            </Card>

            {Object.entries(form.part2).map(([key, item]) => {
                const answer = p2.items[key];
                const points = ((answer.self ?? 0) * item.full_score) / 4;

                return (
                    <Card key={key}>
                        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                            <div className="flex-1">
                                <p className="font-semibold">
                                    {item.title}{' '}
                                    <span className="text-xs font-normal text-muted-foreground">
                                        (
                                        {t(
                                            '{{full}} คะแนน · ระดับ 4/3/2/1 = {{points}}',
                                            {
                                                full: item.full_score,
                                                points: [1, 0.75, 0.5, 0.25]
                                                    .map(
                                                        (x) =>
                                                            x * item.full_score,
                                                    )
                                                    .join(' / '),
                                            },
                                        )}
                                        )
                                    </span>
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {item.description}
                                </p>
                            </div>
                            <div className="flex items-start gap-4">
                                <div>
                                    <p className="mb-1 text-xs text-muted-foreground">
                                        {t('ตนเอง')}
                                    </p>
                                    <LevelPicker
                                        name={`c1.part2.items.${key}.self`}
                                        ariaLabel={item.title}
                                        value={answer.self}
                                        labels={levelLabels(
                                            form.level_hints?.c1_part2,
                                            (l) => (l * item.full_score) / 4,
                                        )}
                                        onChange={(level) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.items[
                                                        key
                                                    ].self = level),
                                            )
                                        }
                                    />
                                </div>
                                <SupervisorLevel
                                    value={answer.supervisor}
                                    self={answer.self}
                                    name={`c1.part2.items.${key}.supervisor`}
                                    labels={levelLabels(
                                        form.level_hints?.c1_part2,
                                        (l) => (l * item.full_score) / 4,
                                    )}
                                    onChange={(level) =>
                                        update(
                                            (d) =>
                                                void (d.c1.part2.items[
                                                    key
                                                ].supervisor = level),
                                        )
                                    }
                                />
                                <p className="w-16 pt-6 text-right text-sm">
                                    <b className="text-primary">{points}</b>/
                                    {item.full_score}
                                </p>
                            </div>
                        </div>
                        <div className="mt-3">
                            <EvidenceField
                                name={`c1.part2.items.${key}.evidence`}
                                files={answer.evidence}
                                onChange={(files) =>
                                    update(
                                        (d) =>
                                            void (d.c1.part2.items[
                                                key
                                            ].evidence = files),
                                    )
                                }
                            />
                        </div>
                    </Card>
                );
            })}

            <div className="flex justify-between rounded-xl bg-accent p-4 text-sm">
                <span>
                    {t('คะแนนรวม')} <b>{part2Raw(state, form)}</b> / 40 →{' '}
                    {t('แปลงเป็น (× 20 ÷ 40)')}
                </span>
                <b className="text-lg text-primary">
                    {fmt(part2Score(state, form))} / 20
                </b>
            </div>

            <Card
                title={
                    <>
                        {t('ข้อมูลประกอบ ก) ผลสัมฤทธิ์ทางการเรียน')}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                            {t('(ประกอบข้อ 2.1 เชิงปริมาณ)')}
                        </span>
                    </>
                }
                aside={
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        {t('ค่าเป้าหมายสถานศึกษา: ระดับ 3 ขึ้นไป ร้อยละ {{percent}}', {
                            percent: period.targetPercent,
                        })}
                    </span>
                }
            >
                <div className="grid gap-4 md:grid-cols-3">
                    <Field
                        label={t('จำนวนนักเรียนทั้งหมดที่สอน')}
                        name="c1.part2.achievement.students_total"
                    >
                        <NumberInput
                            value={a.students_total}
                            invalid={Boolean(
                                errors['c1.part2.achievement.students_total'],
                            )}
                            onChange={(v) =>
                                update(
                                    (d) =>
                                        void (d.c1.part2.achievement.students_total =
                                            v),
                                )
                            }
                        />
                    </Field>
                    <Field
                        label={t('นักเรียนที่ได้ระดับ 3 ขึ้นไป')}
                        name="c1.part2.achievement.students_level3_up"
                    >
                        <NumberInput
                            value={a.students_level3_up}
                            max={a.students_total ?? undefined}
                            onChange={(v) =>
                                update(
                                    (d) =>
                                        void (d.c1.part2.achievement.students_level3_up =
                                            v),
                                )
                            }
                        />
                    </Field>
                    <div className="text-sm">
                        <p className="mb-1 font-medium text-secondary-foreground">
                            {t('ร้อยละที่ได้')}
                        </p>
                        <div className="flex h-10 items-center gap-3">
                            <span className="text-xl font-semibold">
                                {percent === null ? '—' : percent.toFixed(2)}
                            </span>
                            {percent !== null && (
                                <span
                                    className={cn(
                                        'rounded-full px-3 py-1 text-xs font-semibold',
                                        met
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-error-container text-destructive',
                                    )}
                                >
                                    {met ? t('บรรลุเป้าหมาย') : t('ต่ำกว่าเป้าหมาย')}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <div className="mt-4">
                    <EvidenceField
                        name="c1.part2.achievement.evidence"
                        required
                        hint={t('แนบ ปพ.5 / รายงานผลสัมฤทธิ์ — ลากไฟล์มาวาง หรือ')}
                        files={a.evidence}
                        onChange={(files) =>
                            update(
                                (d) =>
                                    void (d.c1.part2.achievement.evidence =
                                        files),
                            )
                        }
                    />
                </div>
            </Card>

            <Card
                title={
                    <>
                        {t(
                            'ข้อมูลประกอบ ข) ผลงานของครูที่เกิดจากการพัฒนานักเรียนสู่ความเป็นเลิศ',
                        )}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                            {t('(ประกอบข้อ 2.2 เชิงคุณภาพ)')}
                        </span>
                    </>
                }
                aside={
                    <div className="flex gap-2 text-xs">
                        {counts.map(([level, n]) => (
                            <span
                                key={level}
                                className="rounded-full bg-muted px-3 py-1"
                            >
                                {form.excellence_levels[level].replace(
                                    'ผลงานระดับ', // i18n-ignore
                                    '',
                                )}{' '}
                                {n}
                            </span>
                        ))}
                    </div>
                }
            >
                {p2.excellence_works.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        {t('ยังไม่มีผลงาน (ไม่บังคับ)')}
                    </p>
                )}
                <div className="space-y-3">
                    {p2.excellence_works.map((work, i) => (
                        <div key={i} className="rounded-lg border p-4">
                            <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
                                <Field
                                    label={t('ชื่อผลงาน / รางวัล')}
                                    name={`c1.part2.excellence_works.${i}.title`}
                                >
                                    <TextInput
                                        value={work.title}
                                        invalid={Boolean(
                                            errors[
                                                `c1.part2.excellence_works.${i}.title`
                                            ],
                                        )}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.excellence_works[
                                                        i
                                                    ].title = v),
                                            )
                                        }
                                    />
                                </Field>
                                <Field label={t('ระดับ')}>
                                    <select
                                        value={work.level}
                                        disabled={readOnly}
                                        onChange={(e) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.excellence_works[
                                                        i
                                                    ].level = e.target.value),
                                            )
                                        }
                                        className={inputClass}
                                    >
                                        {Object.entries(
                                            form.excellence_levels,
                                        ).map(([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label={t('วันที่ได้รับ')}>
                                    <input
                                        type="date"
                                        value={work.date ?? ''}
                                        disabled={readOnly}
                                        onChange={(e) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.excellence_works[
                                                        i
                                                    ].date =
                                                        e.target.value || null),
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </Field>
                            </div>
                            <div className="mt-3 grid gap-3 md:grid-cols-[2fr_2fr_auto] md:items-start">
                                <Field label={t('ชื่อนักเรียน')}>
                                    <TextInput
                                        value={work.students}
                                        placeholder={t('เช่น นาย ก, นาย ข')}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.excellence_works[
                                                        i
                                                    ].students = v),
                                            )
                                        }
                                    />
                                </Field>
                                <div className="text-sm">
                                    <p className="mb-1 font-medium text-secondary-foreground">
                                        {t('เกียรติบัตร')}
                                    </p>
                                    <EvidenceField
                                        name={`c1.part2.excellence_works.${i}.evidence`}
                                        required
                                        files={work.evidence}
                                        onChange={(files) =>
                                            update(
                                                (d) =>
                                                    void (d.c1.part2.excellence_works[
                                                        i
                                                    ].evidence = files),
                                            )
                                        }
                                    />
                                </div>
                                {!readOnly && (
                                    <RemoveButton
                                        onClick={() =>
                                            update(
                                                (d) =>
                                                    void d.c1.part2.excellence_works.splice(
                                                        i,
                                                        1,
                                                    ),
                                            )
                                        }
                                    />
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                {!readOnly && (
                    <AddButton
                        label={t('เพิ่มผลงาน')}
                        onClick={() =>
                            update(
                                (d) =>
                                    void d.c1.part2.excellence_works.push({
                                        title: '',
                                        level: 'national',
                                        date: null,
                                        students: '',
                                        evidence: [],
                                    }),
                            )
                        }
                    />
                )}
            </Card>
        </div>
    );
}

export function AddButton({
    label,
    onClick,
}: {
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
            <Plus className="size-4" /> {label}
        </button>
    );
}

export function RemoveButton({ onClick }: { onClick: () => void }) {
    const { t } = useTranslation();

    return (
        <button
            type="button"
            onClick={onClick}
            className="inline-flex items-center gap-1 self-end rounded-lg px-2 py-2 text-sm text-muted-foreground hover:bg-error-container hover:text-destructive"
        >
            <Trash2 className="size-4" /> {t('ลบ')}
        </button>
    );
}
