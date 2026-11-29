import type { RequestPayload } from '@inertiajs/core';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Loader2,
    Save,
    Send,
    ChevronLeft,
    ChevronRight,
    Check,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import EvaluationController from '@/actions/App/Http/Controllers/Teacher/EvaluationController';
import { ClearSectionButton } from '@/components/evaluation/clear-section-button';
import { EvaluationContext } from '@/components/evaluation/evaluation-context';
import type { EvaluationContextValue } from '@/components/evaluation/evaluation-context';
import { EvaluationHeader } from '@/components/evaluation/evaluation-header';
import { InstructionPanel } from '@/components/evaluation/instruction-panel';
import { StepC2 } from '@/components/evaluation/step-c2';
import { StepC3 } from '@/components/evaluation/step-c3';
import { StepGeneral } from '@/components/evaluation/step-general';
import { StepPart1 } from '@/components/evaluation/step-part1';
import { StepPart2 } from '@/components/evaluation/step-part2';
import { StepSummary } from '@/components/evaluation/step-summary';
import { SECTIONS, sectionId } from '@/components/evaluation/stepper';
import { xsrfToken } from '@/lib/csrf';
import { resetSection } from '@/lib/evaluation-reset';
import { cn } from '@/lib/utils';
import type {
    EvaluationPageProps,
    InstructionKey,
    EvaluationProgress,
    EvaluationState,
} from '@/types/evaluation';

type Props = EvaluationPageProps & {
    progress: EvaluationProgress;
    defaults: { position_at_eval: string | null; school_name: string | null };
    step: number;
};

const AUTOSAVE_MS = 3000;
const TOTAL_STEPS = 6;

/** Instruction section shown at the top of each form section (1–6). */
const SECTION_INSTRUCTIONS: InstructionKey[] = [
    'part1_info',
    'c1_part1',
    'c1_part2',
    'c2',
    'c3',
    'summary',
];

/** Section (1–6) that owns an error key — mirrors EvaluationCompleteness::stepOf(). */
function sectionOf(key: string): number {
    if (key.startsWith('general.')) return 1;
    if (key.startsWith('c1.part1.')) return 2;
    if (key.startsWith('c1.')) return 3;
    if (key.startsWith('c2.')) return 4;
    if (key.startsWith('c3.')) return 5;
    return 6;
}

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Unsaved edits are also kept in this browser, so nothing is lost if the page is closed
 * before the autosave reaches the server. Cleared once the server has the same data.
 */
type LocalDraft = { state: EvaluationState; at: number };

const draftKey = (id: number) => `awes:evaluation-draft:${id}`;

function readDraft(id: number): LocalDraft | null {
    try {
        const raw = localStorage.getItem(draftKey(id));
        return raw ? (JSON.parse(raw) as LocalDraft) : null;
    } catch {
        return null;
    }
}

function writeDraft(id: number, state: EvaluationState) {
    try {
        localStorage.setItem(
            draftKey(id),
            JSON.stringify({ state, at: Date.now() }),
        );
    } catch {
        // storage full or blocked — the server autosave still runs
    }
}

function clearDraft(id: number) {
    try {
        localStorage.removeItem(draftKey(id));
    } catch {
        // ignore
    }
}

const timeFormat = new Intl.DateTimeFormat('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
});

export default function EditEvaluation(props: Props) {
    const { t } = useTranslation();
    const id = props.evaluation.id;
    const errors = (usePage().props.errors ?? {}) as Record<string, string>;
    const serverUpdatedAt = props.evaluation.updatedAt
        ? Date.parse(props.evaluation.updatedAt)
        : 0;

    // A local draft newer than the server copy wins (edits made just before the page was closed).
    const [state, setState] = useState<EvaluationState>(props.state);
    const [activeStep, setActiveStep] = useState(props.step);
    const [certified, setCertified] = useState(false);
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [savedAt, setSavedAt] = useState<Date | null>(
        serverUpdatedAt ? new Date(serverUpdatedAt) : null,
    );

    const dirty = useRef(false);
    const version = useRef(0);
    const saveRequested = useRef(false);
    const stateRef = useRef(state);
    stateRef.current = state;

    const save = useCallback(() => {
        const savingVersion = version.current;
        dirty.current = false;
        setSaving(true);
        router.put(
            EvaluationController.update(id).url,
            stateRef.current as unknown as RequestPayload,
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setSavedAt(new Date());
                    if (version.current === savingVersion) {
                        clearDraft(id);
                    }
                },
                onError: () => {
                    dirty.current = true;
                },
                onFinish: () => setSaving(false),
            },
        );
    }, [id]);

    /** Fire-and-forget save that survives page unload / navigation. */
    const flush = useCallback(() => {
        if (!dirty.current) {
            return;
        }
        const flushingVersion = version.current;
        dirty.current = false;
        void fetch(EvaluationController.update(id).url, {
            method: 'PUT',
            keepalive: true,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': xsrfToken(),
            },
            body: JSON.stringify(stateRef.current),
        })
            .then((response) => {
                if (response.ok && version.current === flushingVersion) {
                    clearDraft(id);
                }
            })
            .catch(() => undefined);
    }, [id]);

    const update = useCallback(
        (mutate: (draft: EvaluationState) => void) => {
            setState((current) => {
                const next = structuredClone(current);
                mutate(next);
                writeDraft(id, next);
                return next;
            });
            version.current += 1;
            dirty.current = true;
        },
        [id],
    );

    // After mount (localStorage is not available during SSR): a local draft newer than the
    // server copy wins — edits made just before the page was closed or while offline.
    useEffect(() => {
        const draft = readDraft(id);
        if (
            draft &&
            draft.at > serverUpdatedAt &&
            JSON.stringify(draft.state) !== JSON.stringify(props.state)
        ) {
            dirty.current = true;
            setState(draft.state);
            toast.info(t('กู้คืนข้อมูลที่กรอกไว้แต่ยังไม่ได้บันทึกแล้ว'));
        } else if (draft) {
            clearDraft(id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Debounced autosave; saveNow() skips the wait (evidence upload / delete).
    useEffect(() => {
        if (!dirty.current) {
            return;
        }
        if (saveRequested.current) {
            saveRequested.current = false;
            save();
            return;
        }
        const timer = setTimeout(save, AUTOSAVE_MS);
        return () => clearTimeout(timer);
    }, [state, save]);

    // Save whatever is pending when leaving the page (tab close, navigation, app switch on mobile).
    useEffect(() => {
        const onHidden = () => {
            if (document.visibilityState === 'hidden') flush();
        };
        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', onHidden);
        const removeRouterListener = router.on('before', (event) => {
            if (event.detail.visit.method === 'get') flush();
        });
        return () => {
            window.removeEventListener('pagehide', flush);
            document.removeEventListener('visibilitychange', onHidden);
            removeRouterListener();
        };
    }, [flush]);

    const submit = () => {
        dirty.current = false;
        setSubmitting(true);
        router.post(
            EvaluationController.submit(id).url,
            { ...state, certify: certified } as unknown as RequestPayload,
            {
                preserveScroll: true,
                onSuccess: () => clearDraft(id),
                onError: scrollToFirstError,
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const errorSections = useMemo(
        () => [...new Set(Object.keys(errors).map(sectionOf))],
        [errors],
    );

    const context: EvaluationContextValue = {
        ...props,
        state,
        update,
        readOnly: false,
        errors,
        saveNow: () => {
            saveRequested.current = true;
        },
    };

    const goToStep = (step: number) => {
        const nextStep = Math.min(TOTAL_STEPS, Math.max(1, step));
        setActiveStep(nextStep);
        scrollToTop();
    };

    const goPrev = () => goToStep(activeStep - 1);
    const goNext = () => {
        if (activeStep === TOTAL_STEPS) {
            submit();
        } else {
            goToStep(activeStep + 1);
        }
    };

    const canGoNext = useMemo(() => {
        if (activeStep === TOTAL_STEPS) return true;
        // Check if current step has errors
        return !errorSections.includes(activeStep);
    }, [activeStep, errorSections]);

    const sections = [
        <StepGeneral key={1} />,
        <StepPart1 key={2} />,
        <StepPart2 key={3} />,
        <StepC2 key={4} />,
        <StepC3 key={5} />,
        <StepSummary
            key={6}
            certified={certified}
            onCertifiedChange={setCertified}
        />,
    ];

    return (
        <EvaluationContext.Provider value={context}>
            <Head title={t('แบบประเมินผลการปฏิบัติงาน')} />
            <div className="min-h-screen bg-background pb-32 lg:pb-24">
                {/* Header */}
                <header className="bg-surface/95 border-outline sticky top-0 z-30 border-b backdrop-blur-sm">
                    <div className="mx-auto max-w-[1280px] px-4 py-3 md:px-6">
                        <EvaluationHeader />
                    </div>
                </header>

                {/* Main content */}
                <main className="mx-auto max-w-[1280px] px-4 py-6 md:px-6">
                    {/* Progress indicator / Stepper */}
                    <nav
                        aria-label={t('ขั้นตอนการกรอกแบบประเมิน')}
                        className="mb-6 overflow-x-auto lg:overflow-visible"
                    >
                        <ol className="flex min-w-max gap-2 lg:grid lg:grid-cols-6">
                            {SECTIONS.map((label, i) => {
                                const n = i + 1;
                                const done = n < 6 && props.progress.steps[n];
                                const hasError = errorSections.includes(n);
                                const isActive = n === activeStep;
                                return (
                                    <li
                                        key={n}
                                        className={cn(
                                            'relative flex-1 shrink-0',
                                            n === 6 && 'lg:flex-1',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            disabled={
                                                !done &&
                                                n > activeStep + 1 &&
                                                n !== 6
                                            }
                                            onClick={() => goToStep(n)}
                                            aria-current={
                                                isActive ? 'step' : undefined
                                            }
                                            className={cn(
                                                'group relative flex w-full flex-col items-center gap-1.5 px-2 py-2 text-xs transition-colors',
                                                isActive
                                                    ? 'text-primary'
                                                    : done
                                                      ? 'text-green-700'
                                                      : hasError
                                                        ? 'text-destructive'
                                                        : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-semibold transition-all',
                                                    isActive
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : done
                                                          ? 'border-green-600 bg-green-600 text-white'
                                                          : hasError
                                                            ? 'border-destructive bg-destructive text-white'
                                                            : 'border-outline bg-card',
                                                )}
                                            >
                                                {done &&
                                                !hasError &&
                                                !isActive ? (
                                                    <Check className="size-4" />
                                                ) : (
                                                    n
                                                )}
                                            </span>
                                            <span className="text-center font-medium whitespace-nowrap">
                                                {t(label)}
                                            </span>
                                            {n === 2 && (
                                                <span
                                                    className={cn(
                                                        'text-[0.65rem]',
                                                        isActive
                                                            ? 'opacity-80'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {t(
                                                        'ทำแล้ว {{done}}/{{total}}',
                                                        {
                                                            done: props.progress
                                                                .part1Done,
                                                            total: props
                                                                .progress
                                                                .part1Total,
                                                        },
                                                    )}
                                                </span>
                                            )}
                                        </button>
                                        {/* Connecting line */}
                                        {n < 6 && (
                                            <div
                                                className={cn(
                                                    'absolute top-4 left-full h-1 w-full -translate-y-1/2 lg:top-[1.75rem] lg:left-1/2 lg:h-full lg:w-1',
                                                    done
                                                        ? 'bg-green-600'
                                                        : 'bg-outline',
                                                )}
                                            />
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    </nav>

                    {/* Error banner */}
                    {errorSections.length > 0 && (
                        <div
                            className="mb-4 rounded-lg border border-destructive/40 bg-error-container px-4 py-3 text-sm text-destructive"
                            role="alert"
                        >
                            {t(
                                'ยังกรอกข้อมูลไม่ครบ {{n}} รายการ — ขั้นตอนที่มีเครื่องหมายสีแดง',
                                {
                                    n: Object.keys(errors).length,
                                },
                            )}
                        </div>
                    )}

                    {/* Returned notice */}
                    {props.evaluation.status === 'returned' &&
                        props.evaluation.returnedReason && (
                            <div
                                className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
                                role="alert"
                            >
                                <b>{t('ผู้บังคับบัญชาส่งกลับให้แก้ไข:')}</b>{' '}
                                {props.evaluation.returnedReason}
                                <span className="block text-xs">
                                    {t('แก้ไขแล้วกด "ส่งแบบประเมิน" อีกครั้ง')}
                                </span>
                            </div>
                        )}

                    {/* Form step content */}
                    <div className="space-y-6">
                        {/* Instruction panel for current step */}
                        <InstructionPanel
                            sectionKey={SECTION_INSTRUCTIONS[activeStep - 1]}
                            section={
                                props.instructions[
                                    SECTION_INSTRUCTIONS[activeStep - 1]
                                ]
                            }
                        />

                        {/* Current step content */}
                        <div
                            id={sectionId(activeStep)}
                            className="animate-fade-in scroll-mt-20"
                        >
                            {sections[activeStep - 1]}
                        </div>

                        {/* Clear section button for steps 1-5 */}
                        {activeStep < 6 && (
                            <div className="flex justify-end">
                                <ClearSectionButton
                                    sectionName={SECTIONS[activeStep - 1]}
                                    onConfirm={() => {
                                        update((d) =>
                                            resetSection(
                                                d,
                                                activeStep,
                                                props.defaults,
                                            ),
                                        );
                                        toast.success(
                                            t('ล้างข้อมูล “{{name}}” แล้ว', {
                                                name: t(
                                                    SECTIONS[activeStep - 1],
                                                ),
                                            }),
                                        );
                                    }}
                                />
                            </div>
                        )}
                    </div>
                </main>

                {/* Sticky bottom action bar */}
                <div className="fixed right-0 bottom-0 left-0 z-40 border-t bg-card/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:right-0 lg:left-0 lg:mx-auto lg:max-w-[1280px]">
                    <div className="mx-auto flex max-w-[1280px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {saving ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />{' '}
                                    {t('กำลังบันทึก…')}
                                </>
                            ) : savedAt ? (
                                t(
                                    'บันทึกร่างอัตโนมัติ · ล่าสุด {{time}} น. — ยังไม่ส่งก็กลับมาทำต่อได้',
                                    {
                                        time: timeFormat.format(savedAt),
                                    },
                                )
                            ) : (
                                t('ยังไม่ได้บันทึก')
                            )}
                        </div>
                        <div className="flex gap-2">
                            {activeStep > 1 && (
                                <button
                                    type="button"
                                    disabled={saving || submitting}
                                    onClick={goPrev}
                                    className="border-outline inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50"
                                >
                                    <ChevronLeft className="size-4" />
                                    {t('ย้อนกลับ')}
                                </button>
                            )}
                            <button
                                type="button"
                                disabled={saving || submitting}
                                onClick={save}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 disabled:opacity-50"
                            >
                                <Save className="size-4" />
                                {t('บันทึกร่าง')}
                            </button>
                            <button
                                type="button"
                                disabled={
                                    submitting ||
                                    (activeStep < TOTAL_STEPS && !canGoNext)
                                }
                                onClick={goNext}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {activeStep === TOTAL_STEPS ? (
                                    <>
                                        {submitting ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : (
                                            <Send className="size-4" />
                                        )}
                                        {t('ส่งแบบประเมิน')}
                                    </>
                                ) : (
                                    <>
                                        {t('ถัดไป')}
                                        <ChevronRight className="size-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </EvaluationContext.Provider>
    );
}

function scrollToFirstError(errors: Record<string, string>) {
    requestAnimationFrame(() => {
        const first = Array.from(
            document.querySelectorAll<HTMLElement>('[data-error-for]'),
        ).find((el) => el.dataset.errorFor && errors[el.dataset.errorFor]);

        if (first) {
            first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            const keys = Object.keys(errors);
            if (keys.length) {
                const targetSection = Math.min(...keys.map(sectionOf));
                // Navigate to the section with errors by updating the URL
                window.location.hash = sectionId(targetSection);
                scrollToTop();
            }
        }
    });
}
