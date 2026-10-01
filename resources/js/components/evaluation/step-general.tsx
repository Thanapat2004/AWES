import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import {
    Card,
    ChipToggle,
    Field,
    FieldError,
    NumberInput,
    TextInput,
    inputClass,
} from '@/components/evaluation/fields';

/** Stored values (sent to the server) — the label is t(value). */
// i18n-ignore
const GRADES = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];

const LEAVES = [
    { key: 'sick', label: 'ลาป่วย' },
    { key: 'personal', label: 'ลากิจ' },
    { key: 'other', label: 'ลาอื่น ๆ' },
] as const;

export function totalLeaveDays(g: {
    sick_leave_days: string | number | null;
    personal_leave_days: string | number | null;
    other_leave_days: string | number | null;
}) {
    return (
        Number(g.sick_leave_days ?? 0) +
        Number(g.personal_leave_days ?? 0) +
        Number(g.other_leave_days ?? 0)
    );
}

export function StepGeneral() {
    const { t } = useTranslation();
    const {
        state,
        update,
        readOnly,
        teacher,
        affiliation,
        evaluatorName,
        errors,
    } = useEvaluation();
    const g = state.general;

    return (
        <Card
            title={t('ส่วนที่ 1 : ข้อมูลของผู้รับการประเมิน')}
            description={t('ข้อมูลดึงจากประวัติครูและรอบก่อน แก้ไขได้ก่อนส่ง')}
        >
            <div className="grid gap-4 md:grid-cols-2">
                <Field label={t('ชื่อผู้รับการประเมิน')}>
                    <input
                        disabled
                        value={teacher.fullName}
                        className={inputClass}
                    />
                </Field>
                <Field label={t('วิทยฐานะ / อันดับ')}>
                    <input
                        disabled
                        value={
                            [
                                teacher.academicStanding &&
                                    t(teacher.academicStanding),
                                teacher.academicRank &&
                                    `(${t(teacher.academicRank)})`,
                            ]
                                .filter(Boolean)
                                .join(' ') || '—'
                        }
                        className={inputClass}
                    />
                </Field>
                <Field label={t('ตำแหน่ง')} name="general.position_at_eval">
                    <TextInput
                        value={g.position_at_eval}
                        invalid={Boolean(errors['general.position_at_eval'])}
                        onChange={(v) =>
                            update((d) => void (d.general.position_at_eval = v))
                        }
                    />
                </Field>
                <Field label={t('เงินเดือน (บาท)')}>
                    <NumberInput
                        value={g.salary}
                        step={0.01}
                        onChange={(v) =>
                            update((d) => void (d.general.salary = v))
                        }
                    />
                </Field>
                <Field label={t('สถานศึกษา')} name="general.school_name">
                    <TextInput
                        value={g.school_name}
                        invalid={Boolean(errors['general.school_name'])}
                        onChange={(v) =>
                            update((d) => void (d.general.school_name = v))
                        }
                    />
                </Field>
                <Field label={t('สังกัด', { context: 'agency' })}>
                    <input
                        disabled
                        value={affiliation}
                        className={inputClass}
                    />
                </Field>
                <div
                    className="text-sm md:col-span-2"
                    data-error-for={
                        errors['general.grade_levels']
                            ? 'general.grade_levels'
                            : undefined
                    }
                >
                    <p className="mb-1 font-medium text-secondary-foreground">
                        {t('สอนระดับชั้น')}
                    </p>
                    <ChipToggle
                        options={Object.fromEntries(
                            GRADES.map((grade) => [grade, t(grade)]),
                        )}
                        value={g.grade_levels}
                        onChange={(v) =>
                            update((d) => void (d.general.grade_levels = v))
                        }
                    />
                    <FieldError name="general.grade_levels" />
                </div>
                <div
                    className="text-sm md:col-span-2"
                    data-error-for={
                        errors['general.subjects']
                            ? 'general.subjects'
                            : undefined
                    }
                >
                    <p className="mb-1 font-medium text-secondary-foreground">
                        {t('วิชาที่สอน (ชื่อวิชา + รหัสวิชา)')}
                    </p>
                    <div className="space-y-2">
                        {g.subjects.map((subject, i) => (
                            <div key={i} className="flex gap-2">
                                <div className="flex-1">
                                    <TextInput
                                        value={subject.name}
                                        placeholder={t('ชื่อวิชา')}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.general.subjects[
                                                        i
                                                    ].name = v),
                                            )
                                        }
                                    />
                                </div>
                                <div className="w-32">
                                    <TextInput
                                        value={subject.code}
                                        placeholder={t('รหัสวิชา')}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.general.subjects[
                                                        i
                                                    ].code = v),
                                            )
                                        }
                                    />
                                </div>
                                {!readOnly && (
                                    <button
                                        type="button"
                                        aria-label={t('ลบวิชา')}
                                        onClick={() =>
                                            update(
                                                (d) =>
                                                    void d.general.subjects.splice(
                                                        i,
                                                        1,
                                                    ),
                                            )
                                        }
                                        className="rounded-lg px-2 text-muted-foreground hover:bg-error-container hover:text-destructive"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                        {!readOnly && (
                            <button
                                type="button"
                                onClick={() =>
                                    update(
                                        (d) =>
                                            void d.general.subjects.push({
                                                name: '',
                                                code: '',
                                            }),
                                    )
                                }
                                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                            >
                                <Plus className="size-4" /> {t('เพิ่มวิชา')}
                            </button>
                        )}
                    </div>
                    <FieldError name="general.subjects" />
                </div>
                <Field
                    label={t('ชั่วโมงการสอน (ชั่วโมง/สัปดาห์)')}
                    name="general.teaching_hours_per_week"
                >
                    <NumberInput
                        value={g.teaching_hours_per_week}
                        step={0.5}
                        invalid={Boolean(
                            errors['general.teaching_hours_per_week'],
                        )}
                        onChange={(v) =>
                            update(
                                (d) =>
                                    void (d.general.teaching_hours_per_week =
                                        v),
                            )
                        }
                    />
                </Field>
                <Field label={t('ผู้ประเมิน')}>
                    <input
                        disabled
                        value={evaluatorName ?? t('— (ผู้บังคับบัญชาจะรับเรื่องหลังส่ง)')}
                        className={inputClass}
                    />
                </Field>
            </div>

            <h3 className="mt-6 mb-2 font-semibold">
                {t('จำนวนวันลาในรอบการประเมิน')}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                    {t('(รวม {{days}} วัน)', { days: totalLeaveDays(g) })}
                </span>
            </h3>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                    <thead className="bg-muted text-xs text-secondary-foreground">
                        <tr>
                            <th className="p-2 text-left">{t('ประเภท')}</th>
                            <th className="w-28 p-2">{t('ครั้ง')}</th>
                            <th className="w-28 p-2">{t('วัน')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {LEAVES.map(({ key, label }) => (
                            <tr key={key}>
                                <td className="p-2">
                                    <div className="flex items-center gap-2">
                                        <span className="shrink-0">
                                            {t(label)}
                                        </span>
                                        {key === 'other' && (
                                            <TextInput
                                                value={g.other_leave_type}
                                                placeholder={t('ระบุประเภท')}
                                                onChange={(v) =>
                                                    update(
                                                        (d) =>
                                                            void (d.general.other_leave_type =
                                                                v),
                                                    )
                                                }
                                            />
                                        )}
                                    </div>
                                </td>
                                <td className="p-2">
                                    <NumberInput
                                        value={g[`${key}_leave_times`]}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.general[
                                                        `${key}_leave_times`
                                                    ] = v ?? 0),
                                            )
                                        }
                                    />
                                </td>
                                <td className="p-2">
                                    <NumberInput
                                        value={g[`${key}_leave_days`]}
                                        step={0.5}
                                        onChange={(v) =>
                                            update(
                                                (d) =>
                                                    void (d.general[
                                                        `${key}_leave_days`
                                                    ] = v ?? 0),
                                            )
                                        }
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
}
