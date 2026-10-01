import { Check, FileCheck2, RefreshCw, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { EvidenceField } from '@/components/evaluation/evidence-field';
import {
    Card,
    Field,
    FieldError,
    TextInput,
    inputClass,
} from '@/components/evaluation/fields';
import { AddButton, RemoveButton } from '@/components/evaluation/step-part2';
import { cn } from '@/lib/utils';
import type { AssignedRole } from '@/types/evaluation';

const rowKey = (row: AssignedRole) =>
    `${row.work_category_id}|${row.sub_task_id}|${row.role_title}`;

const blankRow = (): AssignedRole => ({
    work_category_id: null,
    sub_task_id: null,
    title: '',
    role: 'member',
    role_title: '',
    from_order: false,
    evidence: [],
});

/**
 * องค์ประกอบที่ 2 ข้อ ค) การปฏิบัติหน้าที่ที่ได้รับมอบหมาย.
 * Rows from the school's appointment order are filled in by the server and shown read-only
 * (one order file covers them all); the teacher can still add other duties by hand.
 */
export function AssignedRolesCard() {
    const { t } = useTranslation();
    const {
        state,
        update,
        form,
        readOnly,
        errors,
        workCategories,
        dutyOrder,
        teacher,
    } = useEvaluation();
    const rows = state.c2.assigned_roles;
    const roleLabels = form.c2.roles;
    const orderLabel = dutyOrder.orderNo
        ? t('คำสั่งที่ {{no}}', { no: dutyOrder.orderNo })
        : t('คำสั่งแต่งตั้ง');
    const hasOrderRows = rows.some((r) => r.from_order);

    const present = new Set(rows.filter((r) => r.from_order).map(rowKey));
    const missing = dutyOrder.rows.filter((r) => !present.has(rowKey(r)));

    const groupName = (id: number | null) =>
        workCategories.find((c) => c.id === id)?.name ?? null;
    const taskCode = (row: AssignedRole) =>
        workCategories
            .find((c) => c.id === row.work_category_id)
            ?.tasks.find((task) => task.id === row.sub_task_id)?.code ?? null;
    const roleCount = (role: string) =>
        rows.filter((r) => r.role === role).length;

    const setRow = (i: number, patch: Partial<AssignedRole>) =>
        update((d) => void Object.assign(d.c2.assigned_roles[i], patch));

    return (
        <Card
            title={t('ค) การปฏิบัติหน้าที่ที่ได้รับมอบหมาย')}
            aside={
                <div className="flex flex-wrap gap-2 text-xs">
                    {(['head', 'deputy'] as const).map((role) => {
                        const n = roleCount(role);

                        return (
                            <span
                                key={role}
                                className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-3 py-1',
                                    n >= 2
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-muted text-muted-foreground',
                                )}
                            >
                                {n >= 2 ? (
                                    <Check className="size-3.5" />
                                ) : (
                                    <Square className="size-3.5" />
                                )}{' '}
                                {t('{{role}} 2 งานขึ้นไป ({{n}} งาน)', {
                                    role: roleLabels[role],
                                    n,
                                })}
                            </span>
                        );
                    })}
                </div>
            }
        >
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted px-4 py-3 text-sm">
                <span>
                    {t('สังกัดกลุ่มงาน:')}{' '}
                    <b>{teacher.workGroup ?? t('ยังไม่ได้กำหนด')}</b>
                </span>
                {dutyOrder.rows.length > 0 && (
                    <span className="text-muted-foreground">
                        {t(
                            'ระบบดึงหน้าที่ {{n}} รายการจาก{{order}} มาให้แล้ว · เพิ่มงานอื่นที่ไม่อยู่ในคำสั่งได้',
                            { n: dutyOrder.rows.length, order: orderLabel },
                        )}
                    </span>
                )}
                {!readOnly && missing.length > 0 && (
                    <button
                        type="button"
                        onClick={() =>
                            update((d) => {
                                // drop untouched blank rows, then add what is missing from the order
                                d.c2.assigned_roles = [
                                    ...d.c2.assigned_roles.filter(
                                        (r) =>
                                            r.from_order ||
                                            r.title !== '' ||
                                            r.sub_task_id !== null ||
                                            r.evidence.length > 0,
                                    ),
                                    ...missing,
                                ];
                            })
                        }
                        className="ml-auto inline-flex items-center gap-1 rounded-lg border bg-card px-3 py-1.5 font-medium text-primary hover:bg-primary/5"
                    >
                        <RefreshCw className="size-4" />
                        {t('ดึงหน้าที่ตามคำสั่ง ({{n}} รายการ)', {
                            n: missing.length,
                        })}
                    </button>
                )}
            </div>

            {hasOrderRows && (
                <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <FileCheck2 className="size-4 text-primary" />
                        {t(
                            'ไฟล์{{order}} — แนบครั้งเดียว ใช้กับทุกรายการที่มีป้าย “ตาม{{order}}”',
                            { order: orderLabel },
                        )}
                    </p>
                    <EvidenceField
                        name="c2.order_evidence"
                        required
                        files={state.c2.order_evidence}
                        onChange={(files) =>
                            update((d) => void (d.c2.order_evidence = files))
                        }
                    />
                </div>
            )}

            {rows.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {t('ยังไม่มีรายการ')}
                </p>
            )}

            <div className="space-y-3">
                {rows.map((row, i) =>
                    row.from_order ? (
                        <div
                            key={i}
                            className="grid gap-3 rounded-lg border p-4 md:grid-cols-[1.2fr_2fr_2fr_auto] md:items-start"
                        >
                            <ReadField label={t('สังกัด')}>
                                {groupName(row.work_category_id) ?? '—'}
                            </ReadField>
                            <ReadField label={t('งาน')}>
                                {taskCode(row) && (
                                    <span className="mr-1 text-muted-foreground">
                                        {taskCode(row)}
                                    </span>
                                )}
                                {row.title}
                                <span className="mt-1 block text-xs font-normal text-primary">
                                    {t('ตาม{{order}}', { order: orderLabel })}
                                </span>
                            </ReadField>
                            <ReadField label={t('ตำแหน่ง')}>
                                {row.role_title || roleLabels[row.role]}
                                {row.role !== 'member' && (
                                    <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-normal">
                                        {t('นับเป็น{{role}}', {
                                            role: roleLabels[row.role],
                                        })}
                                    </span>
                                )}
                            </ReadField>
                            {!readOnly && (
                                <RemoveButton
                                    onClick={() =>
                                        update(
                                            (d) =>
                                                void d.c2.assigned_roles.splice(
                                                    i,
                                                    1,
                                                ),
                                        )
                                    }
                                />
                            )}
                        </div>
                    ) : (
                        <ManualRow
                            key={i}
                            index={i}
                            row={row}
                            invalidTitle={Boolean(
                                errors[`c2.assigned_roles.${i}.title`],
                            )}
                            onChange={(patch) => setRow(i, patch)}
                            onRemove={() =>
                                update(
                                    (d) =>
                                        void d.c2.assigned_roles.splice(i, 1),
                                )
                            }
                        />
                    ),
                )}
            </div>
            <FieldError name="c2.order_evidence" />

            {!readOnly && (
                <AddButton
                    label={t('เพิ่มงานที่ไม่อยู่ในคำสั่ง')}
                    onClick={() =>
                        update((d) => void d.c2.assigned_roles.push(blankRow()))
                    }
                />
            )}
        </Card>
    );
}

function ReadField({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="text-sm">
            <p className="mb-1 font-medium text-secondary-foreground">
                {label}
            </p>
            <p className="font-medium">{children}</p>
        </div>
    );
}

function ManualRow({
    index,
    row,
    invalidTitle,
    onChange,
    onRemove,
}: {
    index: number;
    row: AssignedRole;
    invalidTitle: boolean;
    onChange: (patch: Partial<AssignedRole>) => void;
    onRemove: () => void;
}) {
    const { t } = useTranslation();
    const { form, readOnly, workCategories } = useEvaluation();
    const group = workCategories.find((c) => c.id === row.work_category_id);

    return (
        <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-[1.2fr_2fr_1fr_2fr_auto] md:items-start">
            <Field label={t('สังกัด')}>
                <select
                    value={row.work_category_id ?? ''}
                    disabled={readOnly}
                    onChange={(e) => {
                        const id = e.target.value
                            ? Number(e.target.value)
                            : null;
                        const keepTask = workCategories
                            .find((c) => c.id === id)
                            ?.tasks.some((task) => task.id === row.sub_task_id);
                        onChange({
                            work_category_id: id,
                            ...(keepTask ? {} : { sub_task_id: null }),
                        });
                    }}
                    className={inputClass}
                >
                    <option value="">{t('— เลือกกลุ่มงาน —')}</option>
                    {workCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label={t('งาน')} name={`c2.assigned_roles.${index}.title`}>
                <select
                    value={row.sub_task_id ?? ''}
                    disabled={readOnly || !group}
                    onChange={(e) => {
                        const id = e.target.value
                            ? Number(e.target.value)
                            : null;
                        const task = group?.tasks.find(
                            (item) => item.id === id,
                        );
                        onChange({
                            sub_task_id: id,
                            title: task?.name ?? '',
                        });
                    }}
                    className={cn(inputClass, 'mb-2')}
                >
                    <option value="">
                        {group ? t('— พิมพ์ชื่องานเอง —') : t('เลือกสังกัดก่อน')}
                    </option>
                    {group?.tasks.map((task) => (
                        <option key={task.id} value={task.id}>
                            {task.isChild ? '    ' : ''}
                            {task.code} {task.name}
                        </option>
                    ))}
                </select>
                {row.sub_task_id === null && (
                    <TextInput
                        value={row.title}
                        placeholder={t('ชื่องาน')}
                        invalid={invalidTitle}
                        onChange={(v) => onChange({ title: v })}
                    />
                )}
            </Field>
            <Field label={t('ตำแหน่ง')}>
                <select
                    value={row.role}
                    disabled={readOnly}
                    onChange={(e) => onChange({ role: e.target.value })}
                    className={inputClass}
                >
                    {Object.entries(form.c2.roles).map(([key, label]) => (
                        <option key={key} value={key}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>
            <div className="text-sm">
                <p className="mb-1 font-medium text-secondary-foreground">
                    {t('คำสั่งแต่งตั้ง')}
                </p>
                <EvidenceField
                    name={`c2.assigned_roles.${index}.evidence`}
                    required
                    files={row.evidence}
                    onChange={(files) => onChange({ evidence: files })}
                />
            </div>
            {!readOnly && <RemoveButton onClick={onRemove} />}
        </div>
    );
}
