import type { RequestPayload } from '@inertiajs/core';
import { Form, Head, Link, router, usePage } from '@inertiajs/react';
import { ExportButtons } from '@/components/evaluation/export-download';
import { exportMethod } from '@/routes/supervisor/evaluations';
import {
    ArrowLeft,
    CheckCircle2,
    CopyCheck,
    Eye,
    Loader2,
    Save,
    Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SupervisorEvaluationController from '@/actions/App/Http/Controllers/Supervisor/EvaluationController';
import { EvaluationContext } from '@/components/evaluation/evaluation-context';
import type { EvaluationContextValue } from '@/components/evaluation/evaluation-context';
import { Card, TextArea, inputClass } from '@/components/evaluation/fields';
import { InstructionPanel } from '@/components/evaluation/instruction-panel';
import { StepC2 } from '@/components/evaluation/step-c2';
import { StepC3 } from '@/components/evaluation/step-c3';
import { totalLeaveDays } from '@/components/evaluation/step-general';
import { StepPart1 } from '@/components/evaluation/step-part1';
import { StepPart2 } from '@/components/evaluation/step-part2';
import { ScoreSummary } from '@/components/evaluation/step-summary';
import { StatusBadge } from '@/components/teacher/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { fmt, resultLevel, totalScore } from '@/lib/evaluation-scoring';
import { formatThaiDate } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { index as reviewIndex } from '@/routes/supervisor/evaluations';
import type {
    EvaluationPageProps,
    EvaluationState,
    InstructionKey,
} from '@/types/evaluation';
import { useTranslation } from 'react-i18next';

type Props = EvaluationPageProps & {
    canReview: boolean;
    canNotify: boolean;
    canEvaluate: boolean;
};

const AUTOSAVE_MS = 3000;

const SECTIONS: {
    title: string;
    instruction?: InstructionKey;
    component?: 1 | 2 | 3;
}[] = [
    { title: 'ข้อมูลผู้รับการประเมิน', instruction: 'part1_info' },
    { title: 'องค์ประกอบ 1 ตอนที่ 1', instruction: 'c1_part1' },
    { title: 'องค์ประกอบ 1 ตอนที่ 2', instruction: 'c1_part2', component: 1 },
    { title: 'องค์ประกอบที่ 2', instruction: 'c2', component: 2 },
    { title: 'องค์ประกอบที่ 3', instruction: 'c3', component: 3 },
    { title: 'สรุปคะแนน', instruction: 'summary' },
    { title: 'ผลการประเมิน / แจ้งผล', instruction: 'result' },
];

const sectionId = (n: number) => `review-${n}`;

/** Section that owns a finalize error key. */
function sectionOf(key: string): number {
    if (key.startsWith('c1.part1.')) return 2;
    if (key.startsWith('c1.')) return 3;
    if (key.startsWith('c2.')) return 4;
    if (key.startsWith('c3.')) return 5;

    return 7;
}

/** Copy the teacher's level into every supervisor level that is still empty. */
function fillFromSelf(d: EvaluationState, section: number) {
    if (section === 2) d.c1.part1.forEach((a) => (a.supervisor ??= a.self));
    if (section === 3)
        Object.values(d.c1.part2.items).forEach(
            (i) => (i.supervisor ??= i.self),
        );
    if (section === 4) d.c2.supervisor ??= d.c2.self;
    if (section === 5) d.c3.items.forEach((i) => (i.supervisor ??= i.self));
}

/** How many supervisor levels are set in a section (for the nav ✓). */
function sectionProgress(
    s: EvaluationState,
    section: number,
): [number, number] {
    const count = (levels: (number | null)[]) =>
        [levels.filter((l) => l !== null).length, levels.length] as [
            number,
            number,
        ];

    if (section === 2) return count(s.c1.part1.map((a) => a.supervisor));
    if (section === 3)
        return count(Object.values(s.c1.part2.items).map((i) => i.supervisor));
    if (section === 4) return count([s.c2.supervisor]);
    if (section === 5) return count(s.c3.items.map((i) => i.supervisor));

    return [0, 0];
}

/** Same limits as SaveReviewRequest — the comment must fit page 2 of the printed form */
const COMMENT_MAX_CHARS = 600;
const COMMENT_MAX_LINES = 8;

export default function ReviewEvaluation(props: Props) {
    const { t } = useTranslation();
    const id = props.evaluation.id;
    const errors = (usePage().props.errors ?? {}) as Record<string, string>;
    const editable = props.canReview;

    const [state, setState] = useState<EvaluationState>(props.state);
    const [remarks, setRemarks] = useState<Record<string, string>>(
        props.remarks,
    );
    const [comment, setComment] = useState(
        props.result?.supervisor_comment ?? '',
    );
    const [saving, setSaving] = useState(false);
    const [savedAt, setSavedAt] = useState<Date | null>(null);
    const [busy, setBusy] = useState(false);
    const dirty = useRef(false);
    const payloadRef = useRef({ state, remarks, comment });
    payloadRef.current = { state, remarks, comment };

    const payload = () =>
        ({
            c1: payloadRef.current.state.c1,
            c2: payloadRef.current.state.c2,
            c3: payloadRef.current.state.c3,
            remarks: payloadRef.current.remarks,
            comment: payloadRef.current.comment,
        }) as unknown as RequestPayload;

    const save = useCallback(() => {
        if (!editable) return;
        dirty.current = false;
        setSaving(true);
        router.put(SupervisorEvaluationController.update(id).url, payload(), {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => setSavedAt(new Date()),
            onError: () => (dirty.current = true),
            onFinish: () => setSaving(false),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editable, id]);

    const touch = () => (dirty.current = true);

    const update = useCallback((mutate: (draft: EvaluationState) => void) => {
        setState((current) => {
            const next = structuredClone(current);
            mutate(next);

            return next;
        });
        dirty.current = true;
    }, []);

    useEffect(() => {
        if (!dirty.current) return;
        const timer = setTimeout(save, AUTOSAVE_MS);

        return () => clearTimeout(timer);
    }, [state, remarks, comment, save]);

    const finalize = () => {
        dirty.current = false;
        setBusy(true);
        router.post(
            SupervisorEvaluationController.finalize(id).url,
            payload(),
            {
                preserveScroll: true,
                onError: (errs) => {
                    const first = Array.from(
                        document.querySelectorAll<HTMLElement>(
                            '[data-error-for]',
                        ),
                    ).find(
                        (el) =>
                            el.dataset.errorFor && errs[el.dataset.errorFor],
                    );
                    (
                        first ??
                        document.getElementById(
                            sectionId(
                                Math.min(...Object.keys(errs).map(sectionOf)),
                            ),
                        )
                    )?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                    });
                },
                onFinish: () => setBusy(false),
            },
        );
    };

    // 15 + 3 + 1 + 10 supervisor levels
    const [scored, totalItems] = [2, 3, 4, 5]
        .map((n) => sectionProgress(state, n))
        .reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);

    /** Scroll to the first supervisor level still empty (radio group with nothing checked). */
    const jumpToNextUnscored = () => {
        // matches the aria-label of the supervisor LevelPicker (components/evaluation/level-picker.tsx)
        const labelPrefix = t('ระดับของผู้บังคับบัญชา {{name}}', {
            name: '',
        }).trim();
        const target = Array.from(
            document.querySelectorAll<HTMLElement>(
                `[role="radiogroup"][aria-label^="${labelPrefix}"]`,
            ),
        ).find((group) => !group.querySelector('[aria-checked="true"]'));
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target
            ?.querySelector<HTMLElement>('[role="radio"]')
            ?.focus({ preventScroll: true });
    };

    const selfTotal = totalScore(state, props.form);
    const supervisorTotal = totalScore(state, props.form, 'supervisor');
    const errorSections = useMemo(
        () => [...new Set(Object.keys(errors).map(sectionOf))],
        [errors],
    );

    const context: EvaluationContextValue = {
        ...props,
        state,
        update,
        readOnly: true,
        compactCriteria: true,
        supervisorEditable: editable,
        errors,
        saveNow: () => undefined,
    };

    const sections = [
        <TeacherInfoSummary key={1} state={state} teacher={props.teacher} />,
        <StepPart1 key={2} />,
        <StepPart2 key={3} />,
        <StepC2 key={4} />,
        <StepC3 key={5} />,
        <ScoreSummary key={6} />,
        <ResultSection
            key={7}
            {...props}
            editable={editable}
            comment={comment}
            onCommentChange={(v) => {
                setComment(v);
                touch();
            }}
            supervisorTotal={supervisorTotal}
            busy={busy}
            onFinalize={finalize}
            commentError={errors.comment}
        />,
    ];

    return (
        <EvaluationContext.Provider value={context}>
            <Head
                title={t('ประเมิน {{name}}', { name: props.teacher.fullName })}
            />
            <div className={cn(editable && 'pb-24')}>
                <Link
                    href={reviewIndex()}
                    className="mb-4 inline-flex items-center gap-1 text-sm text-primary hover:underline print:hidden"
                >
                    <ArrowLeft className="size-4" /> {t('แบบประเมินครู')}
                </Link>

                <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 md:flex-row md:items-center">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            {props.form.subtitle} ·{' '}
                            {t('รอบ {{name}} ({{start}} – {{end}})', {
                                name: props.period.name,
                                start: formatThaiDate(props.period.startDate),
                                end: formatThaiDate(props.period.endDate),
                            })}
                        </p>
                        <h1 className="page-title text-2xl font-semibold">
                            {props.teacher.fullName}
                        </h1>
                        <p className="text-secondary-foreground">
                            {[
                                props.teacher.position,
                                props.teacher.academicStanding,
                            ]
                                .filter(Boolean)
                                .map((value) => t(value as string))
                                .join(' ')}
                            {props.teacher.department &&
                                ` · ${t(props.teacher.department)}`}
                        </p>
                        {props.evaluation.submittedAt && (
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t('ส่งเมื่อ {{date}}', {
                                    date: formatThaiDate(
                                        props.evaluation.submittedAt.slice(
                                            0,
                                            10,
                                        ),
                                    ),
                                })}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-6">
                        {props.evaluation.status === 'reviewed' && (
                            <ExportButtons
                                label={'ดาวน์โหลด'}
                                href={(format) =>
                                    exportMethod({
                                        evaluation: props.evaluation.id,
                                        format,
                                    }).url
                                }
                            />
                        )}
                        <StatusBadge status={props.evaluation.status} />
                        <ScoreBox
                            label={t('คะแนนตนเอง')}
                            value={fmt(selfTotal)}
                        />
                        <ScoreBox
                            label={t('คะแนนผู้บังคับบัญชา')}
                            value={fmt(supervisorTotal)}
                            strong
                        />
                    </div>
                </div>

                {!editable && props.evaluation.status === 'submitted' && (
                    <p className="mb-4 flex items-center gap-2 rounded-lg border bg-muted px-4 py-3 text-sm">
                        <Eye className="size-4 text-primary" />
                        {props.canEvaluate
                            ? t('แบบประเมินนี้ยังแก้ไขไม่ได้')
                            : t('ดูได้อย่างเดียว — การให้คะแนนทำโดยผู้อำนวยการ')}
                    </p>
                )}
                {props.evaluation.status === 'returned' && (
                    <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                        {t('ส่งกลับให้ครูแก้ไขแล้ว — เหตุผล:')}{' '}
                        {props.evaluation.returnedReason}
                    </p>
                )}
                {errorSections.length > 0 && (
                    <p className="mb-4 rounded-lg border border-destructive/40 bg-error-container px-4 py-3 text-sm text-destructive">
                        {t('ยังประเมินไม่ครบ {{n}} รายการ — ดูส่วนที่มีเครื่องหมายสีแดง', {
                            n: Object.keys(errors).length,
                        })}
                    </p>
                )}

                <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
                    <nav
                        aria-label={t('ส่วนของแบบประเมิน')}
                        className="min-w-0 lg:sticky lg:top-20 lg:self-start print:hidden"
                    >
                        <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
                            {SECTIONS.map((section, i) => {
                                const [done, total] = sectionProgress(
                                    state,
                                    i + 1,
                                );
                                const complete = total > 0 && done === total;
                                const hasError = errorSections.includes(i + 1);

                                return (
                                    <li
                                        key={section.title}
                                        className="shrink-0"
                                    >
                                        <a
                                            href={`#${sectionId(i + 1)}`}
                                            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-accent"
                                        >
                                            <span
                                                className={cn(
                                                    'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                                                    complete &&
                                                        'border-green-600 bg-green-600 text-white',
                                                    hasError &&
                                                        'border-destructive bg-destructive text-white',
                                                )}
                                            >
                                                {i + 1}
                                            </span>
                                            <span className="whitespace-nowrap lg:whitespace-normal">
                                                <span className="block font-medium">
                                                    {t(section.title)}
                                                </span>
                                                {total > 0 && (
                                                    <span className="block text-xs text-muted-foreground">
                                                        {t(
                                                            'ผู้บังคับบัญชา {{done}}/{{total}}',
                                                            { done, total },
                                                        )}
                                                    </span>
                                                )}
                                            </span>
                                        </a>
                                    </li>
                                );
                            })}
                        </ol>
                    </nav>

                    <div className="min-w-0 space-y-8">
                        {sections.map((node, i) => {
                            const meta = SECTIONS[i];

                            return (
                                <div
                                    key={meta.title}
                                    id={sectionId(i + 1)}
                                    className="scroll-mt-20"
                                >
                                    {meta.instruction && (
                                        <InstructionPanel
                                            sectionKey={`review-${meta.instruction}`}
                                            defaultCollapsed
                                            section={
                                                props.instructions[
                                                    meta.instruction
                                                ]
                                            }
                                        />
                                    )}
                                    {editable && i >= 1 && i <= 4 && (
                                        <div className="mb-2 flex justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    update((d) =>
                                                        fillFromSelf(d, i + 1),
                                                    )
                                                }
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
                                            >
                                                <CopyCheck className="size-4" />{' '}
                                                {t(
                                                    'ใช้ระดับเดียวกับครูทั้งหมด (เฉพาะข้อที่ยังว่าง)',
                                                )}
                                            </button>
                                        </div>
                                    )}
                                    {node}
                                    {meta.component &&
                                        (editable ||
                                            remarks[meta.component]) && (
                                            <Card
                                                className="mt-4"
                                                title={t(
                                                    'ความเห็นของผู้บังคับบัญชา — องค์ประกอบที่ {{n}}',
                                                    { n: meta.component },
                                                )}
                                            >
                                                {editable ? (
                                                    <TextArea
                                                        value={
                                                            remarks[
                                                                meta.component
                                                            ] ?? ''
                                                        }
                                                        placeholder={t(
                                                            '(ไม่บังคับ)',
                                                        )}
                                                        onChange={(v) => {
                                                            setRemarks((r) => ({
                                                                ...r,
                                                                [meta.component!]:
                                                                    v,
                                                            }));
                                                            touch();
                                                        }}
                                                    />
                                                ) : (
                                                    <p className="text-sm whitespace-pre-line">
                                                        {
                                                            remarks[
                                                                meta.component
                                                            ]
                                                        }
                                                    </p>
                                                )}
                                            </Card>
                                        )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {editable && (
                <div className="fixed right-0 bottom-0 left-0 z-40 flex flex-col gap-2 border-t bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:left-[300px] lg:px-6 print:hidden">
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm">
                            {t('ประเมินแล้ว')}{' '}
                            <b
                                className={cn(
                                    'tabular-nums',
                                    scored === totalItems
                                        ? 'text-green-700'
                                        : 'text-primary',
                                )}
                            >
                                {scored}/{totalItems}
                            </b>{' '}
                            {t('ข้อ')}
                        </span>
                        {scored < totalItems && (
                            <>
                                <button
                                    type="button"
                                    onClick={jumpToNextUnscored}
                                    className="rounded-lg border px-3 py-1.5 text-sm hover:bg-muted"
                                >
                                    {t('ไปข้อที่ยังไม่ประเมิน ↓')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        update((d) =>
                                            [2, 3, 4, 5].forEach((n) =>
                                                fillFromSelf(d, n),
                                            ),
                                        )
                                    }
                                    className="rounded-lg border border-primary/40 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
                                >
                                    {t('ใช้ระดับเดียวกับครูทุกข้อที่ยังว่าง')}
                                </button>
                            </>
                        )}
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                            {saving ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />{' '}
                                    {t('กำลังบันทึก…')}
                                </>
                            ) : savedAt ? (
                                t('บันทึกร่างอัตโนมัติแล้ว')
                            ) : (
                                t('บันทึกร่างอัตโนมัติ')
                            )}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={saving}
                            onClick={save}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary px-4 py-2 text-sm text-primary"
                        >
                            <Save className="size-4" /> {t('บันทึกร่าง')}
                        </button>
                        <ReturnDialog id={id} />
                        <ConfirmFinalize
                            busy={busy}
                            total={supervisorTotal}
                            onConfirm={finalize}
                        />
                    </div>
                </div>
            )}
        </EvaluationContext.Provider>
    );
}

function ScoreBox({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div className="text-right">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
                className={cn(
                    'text-2xl font-bold tabular-nums',
                    strong && 'text-primary',
                )}
            >
                {value}
                <span className="text-sm font-normal text-muted-foreground">
                    {' '}
                    / 100
                </span>
            </p>
        </div>
    );
}

function ResultSection(
    props: Props & {
        editable: boolean;
        comment: string;
        onCommentChange: (v: string) => void;
        supervisorTotal: number;
        busy: boolean;
        onFinalize: () => void;
        commentError?: string;
    },
) {
    const { t } = useTranslation();
    const { result, evaluation } = props;
    const reviewed = evaluation.status === 'reviewed';

    return (
        <div className="space-y-4">
            <Card title={t('ส่วนที่ 3.2 : ผลการประเมิน และความเห็นของผู้บังคับบัญชา')}>
                <p className="mb-4 text-sm">
                    {t('ระดับผลการประเมิน (จากคะแนนผู้บังคับบัญชา):')}{' '}
                    <b className="text-lg text-primary">
                        {reviewed
                            ? result?.result_level && t(result.result_level)
                            : t(resultLevel(props.supervisorTotal))}
                    </b>{' '}
                    <span className="text-muted-foreground">
                        (
                        {t('{{score}} คะแนน', {
                            score: fmt(
                                reviewed
                                    ? Number(
                                          result?.total_supervisor_score ?? 0,
                                      )
                                    : props.supervisorTotal,
                            ),
                        })}
                        )
                    </span>
                </p>
                <label className="block text-sm" data-error-for="comment">
                    <span className="mb-1 block font-medium text-secondary-foreground">
                        {t('3.2.2 ความเห็นของผู้บังคับบัญชา')}{' '}
                        {props.editable && (
                            <span className="text-destructive">
                                {t('* จำเป็นเมื่อยืนยันผล')}
                            </span>
                        )}
                    </span>
                    {props.editable ? (
                        <>
                            <textarea
                                value={props.comment}
                                rows={4}
                                maxLength={COMMENT_MAX_CHARS}
                                onChange={(e) =>
                                    props.onCommentChange(e.target.value)
                                }
                                className={cn(
                                    inputClass,
                                    'h-auto py-2',
                                    props.commentError && 'border-destructive',
                                )}
                            />
                            <span className="mt-1 block text-right text-xs text-muted-foreground">
                                {t(
                                    '{{n}}/{{max}} ตัวอักษร · ไม่เกิน {{lines}} บรรทัด (ให้พอดีกับแบบฟอร์มที่พิมพ์)',
                                    {
                                        n: props.comment.length,
                                        max: COMMENT_MAX_CHARS,
                                        lines: COMMENT_MAX_LINES,
                                    },
                                )}
                            </span>
                        </>
                    ) : (
                        <p className="rounded-lg bg-muted px-3 py-2 whitespace-pre-line">
                            {result?.supervisor_comment || '—'}
                        </p>
                    )}
                    {props.commentError && (
                        <span className="mt-1 block text-xs text-destructive">
                            {props.commentError}
                        </span>
                    )}
                </label>
                {reviewed && result?.supervisor_signed_date && (
                    <p className="mt-3 text-sm text-muted-foreground">
                        {t('ยืนยันผลเมื่อ {{date}}', {
                            date: formatThaiDate(result.supervisor_signed_date),
                        })}{' '}
                        {props.evaluatorName &&
                            t('โดย {{name}}', { name: props.evaluatorName })}
                    </p>
                )}
            </Card>

            {reviewed && (
                <Card title={t('ส่วนที่ 4 : การรับทราบผลการประเมิน')}>
                    {result?.acknowledged ? (
                        <p className="flex items-center gap-2 text-sm text-green-800">
                            <CheckCircle2 className="size-5" />{' '}
                            {t('ผู้รับการประเมินรับทราบผลแล้ว เมื่อ {{date}}', {
                                date: result.acknowledged_date
                                    ? formatThaiDate(result.acknowledged_date)
                                    : '',
                            })}
                        </p>
                    ) : result?.witness_name ? (
                        <p className="text-sm">
                            {t(
                                'แจ้งผลการประเมินเมื่อ {{date}} แล้ว แต่ผู้รับการประเมินไม่ลงนามรับทราบ · พยาน: {{name}}',
                                {
                                    date: result.acknowledged_date
                                        ? formatThaiDate(
                                              result.acknowledged_date,
                                          )
                                        : '',
                                    name: result.witness_name,
                                },
                            )}
                        </p>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            {t('รอผู้รับการประเมินกด "รับทราบผลการประเมิน"')}
                        </p>
                    )}

                    {props.canNotify && !result?.witness_name && (
                        <Form
                            {...SupervisorEvaluationController.notify.form(
                                evaluation.id,
                            )}
                            className="mt-4 grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <p className="text-sm font-medium sm:col-span-3">
                                        {t(
                                            'บันทึกการแจ้งผล (กรณีผู้รับการประเมินไม่ลงนามรับทราบ)',
                                        )}
                                    </p>
                                    <label className="text-sm">
                                        <span className="mb-1 block">
                                            {t('วันที่แจ้งผล')}
                                        </span>
                                        <input
                                            type="date"
                                            name="notified_date"
                                            className={inputClass}
                                        />
                                        {errors.notified_date && (
                                            <span className="text-xs text-destructive">
                                                {errors.notified_date}
                                            </span>
                                        )}
                                    </label>
                                    <label className="text-sm">
                                        <span className="mb-1 block">
                                            {t('ชื่อพยาน')}
                                        </span>
                                        <input
                                            type="text"
                                            name="witness_name"
                                            className={inputClass}
                                        />
                                        {errors.witness_name && (
                                            <span className="text-xs text-destructive">
                                                {errors.witness_name}
                                            </span>
                                        )}
                                    </label>
                                    <Button disabled={processing}>
                                        {t('บันทึก')}
                                    </Button>
                                </>
                            )}
                        </Form>
                    )}
                </Card>
            )}
        </div>
    );
}

function ReturnDialog({ id }: { id: number }) {
    const { t } = useTranslation();

    return (
        <Dialog>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-destructive/50 px-4 py-2 text-sm text-destructive hover:bg-error-container"
                >
                    <Undo2 className="size-4" /> {t('ส่งกลับให้แก้ไข')}
                </button>
            </DialogTrigger>
            <DialogContent className="force-light">
                <Form
                    {...SupervisorEvaluationController.return.form(id)}
                    className="space-y-4"
                >
                    {({ errors, processing }) => (
                        <>
                            <DialogHeader>
                                <DialogTitle>{t('ส่งกลับให้ครูแก้ไข')}</DialogTitle>
                                <DialogDescription>
                                    {t(
                                        'ครูจะเห็นเหตุผลนี้และแก้ไขแบบประเมินแล้วส่งใหม่ได้',
                                    )}
                                </DialogDescription>
                            </DialogHeader>
                            <textarea
                                name="reason"
                                rows={4}
                                placeholder={t('เหตุผล / สิ่งที่ต้องแก้ไข')}
                                className={cn(inputClass, 'h-auto py-2')}
                            />
                            {errors.reason && (
                                <p className="text-xs text-destructive">
                                    {errors.reason}
                                </p>
                            )}
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="outline">
                                        {t('ยกเลิก')}
                                    </Button>
                                </DialogClose>
                                <Button
                                    variant="destructive"
                                    disabled={processing}
                                >
                                    {t('ส่งกลับ')}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function ConfirmFinalize({
    busy,
    total,
    onConfirm,
}: {
    busy: boolean;
    total: number;
    onConfirm: () => void;
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60"
                >
                    {busy ? (
                        <Loader2 className="size-4 animate-spin" />
                    ) : (
                        <CheckCircle2 className="size-4" />
                    )}
                    {t('ยืนยันผลการประเมิน')}
                </button>
            </DialogTrigger>
            <DialogContent className="force-light">
                <DialogHeader>
                    <DialogTitle>{t('ยืนยันผลการประเมิน?')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'คะแนนผู้บังคับบัญชา {{score}} คะแนน ระดับ “{{level}}” — หลังยืนยันแล้วแก้คะแนนไม่ได้ ระบบจะคำนวณคะแนนสุดท้ายอีกครั้งฝั่ง server',
                            { score: fmt(total), level: t(resultLevel(total)) },
                        )}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('ยกเลิก')}</Button>
                    </DialogClose>
                    <Button
                        onClick={() => {
                            setOpen(false);
                            onConfirm();
                        }}
                    >
                        {t('ยืนยันผล')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** ส่วนที่ 1 in review mode: the teacher's details as a short summary instead of the full form. */
function TeacherInfoSummary({
    state,
    teacher,
}: {
    state: EvaluationState;
    teacher: Props['teacher'];
}) {
    const { t } = useTranslation();
    const g = state.general;
    const items: [string, string][] = [
        [
            'ตำแหน่ง',
            [
                g.position_at_eval && t(g.position_at_eval),
                teacher.academicStanding && t(teacher.academicStanding),
                teacher.academicRank && `(${t(teacher.academicRank)})`,
            ]
                .filter(Boolean)
                .join(' ') || '—',
        ],
        ['สถานศึกษา', g.school_name || '—'],
        ['สอนระดับชั้น', g.grade_levels.join(', ') || '—'],
        [
            'วิชาที่สอน',
            g.subjects
                .map((s) => (s.code ? `${s.name} (${s.code})` : s.name))
                .join(', ') || '—',
        ],
        [
            'ชั่วโมงสอน/สัปดาห์',
            g.teaching_hours_per_week
                ? t('{{n}} ชั่วโมง', { n: g.teaching_hours_per_week })
                : '—',
        ],
        [
            'วันลา',
            t(
                'รวม {{total}} วัน (ป่วย {{sick}} · กิจ {{personal}} · อื่น ๆ {{other}}{{otherType}})',
                {
                    total: totalLeaveDays(g),
                    sick: g.sick_leave_days ?? 0,
                    personal: g.personal_leave_days ?? 0,
                    other: g.other_leave_days ?? 0,
                    otherType: g.other_leave_type
                        ? ` ${g.other_leave_type}`
                        : '',
                },
            ),
        ],
        ['มาสาย', t('{{n}} ครั้ง', { n: g.late_count ?? 0 })],
    ];

    return (
        <Card title={t('ส่วนที่ 1 : ข้อมูลของผู้รับการประเมิน')}>
            <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                {items.map(([label, value]) => (
                    <div
                        key={label}
                        className="flex gap-2 border-b border-dashed py-1.5"
                    >
                        <dt className="w-36 shrink-0 text-muted-foreground">
                            {t(label)}
                        </dt>
                        <dd className="font-medium">{value}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}
