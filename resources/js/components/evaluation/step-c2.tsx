import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AssignedRolesCard } from '@/components/evaluation/assigned-roles';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { EvidenceField } from '@/components/evaluation/evidence-field';
import {
    Card,
    ChipToggle,
    Field,
    NumberInput,
    TextArea,
    TextInput,
} from '@/components/evaluation/fields';
import {
    LevelPicker,
    SupervisorLevel,
} from '@/components/evaluation/level-picker';
import { totalLeaveDays } from '@/components/evaluation/step-general';
import { AddButton, RemoveButton } from '@/components/evaluation/step-part2';
import { component2Score, fmt, suggestC2Level } from '@/lib/evaluation-scoring';
import { levelLabels } from '@/lib/level-hints';

export function StepC2() {
    const { t } = useTranslation();
    const { state, update, form, readOnly, errors } = useEvaluation();
    const c2 = state.c2;
    const duty = c2.daily_duty;
    const suggestion = suggestC2Level(c2.completion_percent, form);
    const dutyPercent =
        duty.assigned_times && duty.assigned_times > 0
            ? Math.round(((duty.done_times ?? 0) / duty.assigned_times) * 100)
            : null;
    const c2Labels = levelLabels(form.level_hints?.c2, (l) => l * 2);

    return (
        <div className="space-y-4">
            <Card
                title={t('องค์ประกอบที่ 2 : การมีส่วนร่วมในการพัฒนาการศึกษา')}
                description={t(
                    '{{title}} · ระดับ 1–5 × ค่าน้ำหนัก 2 = เต็ม 10 คะแนน',
                    { title: form.c2.title },
                )}
            >
                <div className="space-y-4">
                    {/* ก) การมาทำงาน – ลา – มาสาย */}
                    <CollapsibleCard
                        title={t('ก) การมาทำงาน – ลา – มาสาย')}
                        subtitle={t('(08.00 – 16.30 น.)')}
                        defaultOpen
                    >
                        <div className="grid grid-cols-3 gap-3">
                            <div className="text-sm">
                                <p className="mb-1 font-medium text-secondary-foreground">
                                    {t('วันลา (จากส่วนที่ 1)')}
                                </p>
                                <p className="flex h-10 items-center text-lg font-semibold">
                                    {totalLeaveDays(state.general)}
                                </p>
                            </div>
                            <Field label={t('มาสายหลัง 08.00 น. (ครั้ง)')}>
                                <NumberInput
                                    value={state.general.late_count}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.general.late_count =
                                                    v ?? 0),
                                        )
                                    }
                                />
                            </Field>
                            <Field label={t('กลับก่อน 16.30 น. (ครั้ง)')}>
                                <NumberInput
                                    value={c2.attendance.early_leave_count}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.attendance.early_leave_count =
                                                    v ?? 0),
                                        )
                                    }
                                />
                            </Field>
                        </div>
                        <div className="mt-3">
                            <TextArea
                                value={c2.attendance.note}
                                placeholder={t('หมายเหตุ (ถ้ามี)')}
                                onChange={(v) =>
                                    update(
                                        (d) => void (d.c2.attendance.note = v),
                                    )
                                }
                            />
                        </div>
                    </CollapsibleCard>

                    {/* ข) ครูเวรประจำวัน */}
                    <CollapsibleCard
                        title={t('ข) ครูเวรประจำวัน (จ–ศ)')}
                        defaultOpen
                    >
                        <p className="mb-1 text-sm font-medium text-secondary-foreground">
                            {t('จุดเวร')}
                        </p>
                        <ChipToggle
                            options={form.c2.duty_points}
                            value={duty.points}
                            onChange={(v) =>
                                update((d) => void (d.c2.daily_duty.points = v))
                            }
                        />
                        {duty.points.includes('other') && (
                            <div className="mt-2">
                                <TextInput
                                    value={duty.other_point}
                                    placeholder={t('ระบุจุดเวร')}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.daily_duty.other_point =
                                                    v),
                                        )
                                    }
                                />
                            </div>
                        )}
                        <p className="mt-3 mb-1 text-sm font-medium text-secondary-foreground">
                            {t('วันที่เข้าเวร')}
                        </p>
                        <ChipToggle
                            options={form.c2.duty_days}
                            value={duty.days}
                            onChange={(v) =>
                                update((d) => void (d.c2.daily_duty.days = v))
                            }
                        />
                        <div className="mt-3 grid grid-cols-2 gap-3">
                            <Field label={t('ได้รับมอบหมาย (ครั้ง)')}>
                                <NumberInput
                                    value={duty.assigned_times}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.daily_duty.assigned_times =
                                                    v),
                                        )
                                    }
                                />
                            </Field>
                            <Field label={t('ปฏิบัติจริง (ครั้ง)')}>
                                <NumberInput
                                    value={duty.done_times}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.daily_duty.done_times =
                                                    v),
                                        )
                                    }
                                />
                            </Field>
                        </div>
                        {dutyPercent !== null && (
                            <p className="mt-2 text-sm">
                                {t('ปฏิบัติเวร {{done}}/{{assigned}} =', {
                                    done: duty.done_times ?? 0,
                                    assigned: duty.assigned_times,
                                })}{' '}
                                <b className="text-primary">{dutyPercent}%</b>
                            </p>
                        )}
                        <div className="mt-3">
                            <EvidenceField
                                name="c2.daily_duty.evidence"
                                hint={t(
                                    'คำสั่งแต่งตั้งครูเวร (ไม่บังคับ) — ลากไฟล์มาวาง หรือ',
                                )}
                                files={duty.evidence}
                                onChange={(files) =>
                                    update(
                                        (d) =>
                                            void (d.c2.daily_duty.evidence =
                                                files),
                                    )
                                }
                            />
                        </div>
                    </CollapsibleCard>
                </div>
            </Card>

            <AssignedRolesCard />

            {/* ค) การปฏิบัติหน้าที่ที่ได้รับมอบหมาย */}
            <Card title={t('ค) การปฏิบัติหน้าที่ที่ได้รับมอบหมาย')}>
                <div className="mb-3 flex flex-wrap gap-3 text-xs">
                    <span className="rounded-full bg-green-100 px-3 py-1 font-semibold text-green-700">
                        ✓ {t('หัวหน้างาน 2 งานขึ้นไป (2 งาน)')}
                    </span>
                    <span className="rounded-full bg-muted px-3 py-1 text-muted-foreground">
                        ☐ {t('รองหัวหน้างาน 2 งานขึ้นไป (1 งาน)')}
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted text-xs text-secondary-foreground">
                            <tr>
                                <th className="p-2 text-left">
                                    {t('งาน (จาก sub_tasks)')}
                                </th>
                                <th className="p-2 text-left">{t('ตำแหน่ง')}</th>
                                <th className="p-2 text-left">
                                    {t('คำสั่งแต่งตั้ง')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {c2.assigned_roles.map((role, i) => (
                                <tr key={i}>
                                    <td className="p-2">{role.title}</td>
                                    <td className="p-2">
                                        <span
                                            className={cn(
                                                'rounded px-2 py-0.5 text-xs font-medium',
                                                role.role === 'head'
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'bg-muted text-muted-foreground',
                                            )}
                                        >
                                            {role.role === 'head'
                                                ? t('หัวหน้างาน')
                                                : t('รองหัวหน้างาน')}
                                        </span>
                                    </td>
                                    <td className="p-2">
                                        {role.evidence.length > 0 ? (
                                            <span className="text-primary">
                                                {role.evidence[0].name}
                                            </span>
                                        ) : (
                                            <span className="text-error rounded bg-error-container px-2 py-0.5 text-xs">
                                                {t('ต้องแนบ')}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-3">
                    <EvidenceField
                        name="c2.assigned_roles.evidence"
                        files={[]}
                        onChange={() => {}}
                    />
                </div>
                {!readOnly && (
                    <AddButton
                        label={t('เพิ่มงาน')}
                        onClick={() => {
                            // This would need backend support
                        }}
                    />
                )}
            </Card>

            {/* ง) พัฒนาคุณประโยชน์ให้กับองค์กร */}
            <Card title={t('ง) พัฒนาคุณประโยชน์ให้กับองค์กร')}>
                {c2.contributions.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        {t('ยังไม่มีรายการ (ไม่บังคับ)')}
                    </p>
                )}
                <div className="space-y-3">
                    {c2.contributions.map((item, i) => (
                        <div
                            key={i}
                            className="grid gap-3 rounded-lg border p-4 md:grid-cols-[2fr_2fr_auto] md:items-start"
                        >
                            <div className="space-y-2">
                                <TextInput
                                    value={item.title}
                                    placeholder={t('ชื่อผลงาน / กิจกรรม')}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.contributions[
                                                    i
                                                ].title = v),
                                        )
                                    }
                                />
                                <TextArea
                                    value={item.detail}
                                    placeholder={t('รายละเอียดสั้น ๆ')}
                                    onChange={(v) =>
                                        update(
                                            (d) =>
                                                void (d.c2.contributions[
                                                    i
                                                ].detail = v),
                                        )
                                    }
                                />
                            </div>
                            <EvidenceField
                                name={`c2.contributions.${i}.evidence`}
                                files={item.evidence}
                                onChange={(files) =>
                                    update(
                                        (d) =>
                                            void (d.c2.contributions[
                                                i
                                            ].evidence = files),
                                    )
                                }
                            />
                            {!readOnly && (
                                <RemoveButton
                                    onClick={() =>
                                        update(
                                            (d) =>
                                                void d.c2.contributions.splice(
                                                    i,
                                                    1,
                                                ),
                                        )
                                    }
                                />
                            )}
                        </div>
                    ))}
                </div>
                {!readOnly && (
                    <AddButton
                        label={t('เพิ่มรายการ')}
                        onClick={() =>
                            update(
                                (d) =>
                                    void d.c2.contributions.push({
                                        title: '',
                                        detail: '',
                                        evidence: [],
                                    }),
                            )
                        }
                    />
                )}
            </Card>

            {/* ระดับการประเมินตนเอง */}
            <Card>
                <div className="grid gap-4 md:grid-cols-[1fr_2fr] md:items-end">
                    <Field label={t('ร้อยละงานที่ได้รับมอบหมายแล้วเสร็จ')}>
                        <NumberInput
                            value={c2.completion_percent}
                            max={100}
                            step={0.01}
                            onChange={(v) =>
                                update((d) => {
                                    d.c2.completion_percent = v;
                                    const level = suggestC2Level(v, form);
                                    if (level !== null) {
                                        d.c2.self = level;
                                    }
                                })
                            }
                        />
                    </Field>
                    <div className="text-sm">
                        <p className="mb-1 font-medium text-secondary-foreground">
                            {t('ระดับการประเมินตนเอง')}
                            {suggestion !== null && (
                                <>
                                    {' '}
                                    ({t('ระบบแนะนำ:')} <b>{suggestion}</b>)
                                </>
                            )}
                        </p>
                        <LevelPicker
                            name="c2.self"
                            ariaLabel={t('ระดับองค์ประกอบที่ 2')}
                            max={5}
                            value={c2.self}
                            labels={c2Labels}
                            onChange={(level) =>
                                update((d) => void (d.c2.self = level))
                            }
                        />
                        {errors['c2.self'] && (
                            <p className="mt-1 text-xs text-destructive">
                                {errors['c2.self']}
                            </p>
                        )}
                    </div>
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <p className="text-sm">
                        {t('คะแนนที่ได้ (ตนเอง) = ระดับ × 2 =')}{' '}
                        <b className="text-primary">
                            {fmt(component2Score(state))}
                        </b>{' '}
                        / 10
                        {c2.supervisor !== null && (
                            <span className="text-muted-foreground">
                                {' '}
                                · {t('ผู้บังคับบัญชา')}{' '}
                                {fmt(component2Score(state, 'supervisor'))} / 10
                            </span>
                        )}
                    </p>
                    <SupervisorLevel
                        value={c2.supervisor}
                        self={c2.self}
                        name="c2.supervisor"
                        max={5}
                        labels={c2Labels}
                        onChange={(level) =>
                            update((d) => void (d.c2.supervisor = level))
                        }
                    />
                </div>
            </Card>
        </div>
    );
}

function CollapsibleCard({
    title,
    subtitle,
    children,
    defaultOpen = false,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <details open={open} className="group rounded-lg border bg-card">
            <summary
                onClick={(e) => {
                    e.preventDefault();
                    setOpen(!open);
                }}
                className="flex cursor-pointer list-none items-center justify-between gap-4 p-4"
            >
                <div>
                    <h3 className="font-semibold">{title}</h3>
                    {subtitle && (
                        <p className="text-sm text-muted-foreground">
                            {subtitle}
                        </p>
                    )}
                </div>
                {open ? (
                    <ChevronDown className="size-5 text-muted-foreground" />
                ) : (
                    <ChevronRight className="size-5 text-muted-foreground" />
                )}
            </summary>
            <div className="animate-slide-down px-4 pb-4">{children}</div>
        </details>
    );
}

import { cn } from '@/lib/utils';
