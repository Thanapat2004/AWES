import type { RequestPayload } from '@inertiajs/core';
import { Head, router, usePage } from '@inertiajs/react';
import { Loader2, Save, Send } from 'lucide-react';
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
import {
    SECTIONS,
    SectionNav,
    sectionId,
} from '@/components/evaluation/stepper';
import { xsrfToken } from '@/lib/csrf';
import { resetSection } from '@/lib/evaluation-reset';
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

function scrollToSection(n: number) {
    document
        .getElementById(sectionId(n))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** First field on the page (document order) that has an error. */
function scrollToFirstError(errors: Record<string, string>) {
    requestAnimationFrame(() => {
        const first = Array.from(
            document.querySelectorAll<HTMLElement>('[data-error-for]'),
        ).find((el) => el.dataset.errorFor && errors[el.dataset.errorFor]);

        if (first) {
            first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            const keys = Object.keys(errors);
            if (keys.length) scrollToSection(Math.min(...keys.map(sectionOf)));
        }
    });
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
    const [active, setActive] = useState(props.step);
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

        if (props.step > 1) {
            scrollToSection(props.step);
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

    // Highlight the section currently on screen in the side nav.
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting);
                if (visible.length) {
                    setActive(
                        Number(visible[0].target.id.replace('section-', '')),
                    );
                }
            },
            { rootMargin: '-80px 0px -60% 0px' },
        );
        SECTIONS.forEach((_, i) => {
            const el = document.getElementById(sectionId(i + 1));
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, []);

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
            <div className="pb-24">
                <EvaluationHeader />
                <InstructionPanel
                    sectionKey="overview"
                    section={props.instructions.overview}
                />

                {props.evaluation.status === 'returned' &&
                    props.evaluation.returnedReason && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                            <b>{t('ผู้บังคับบัญชาส่งกลับให้แก้ไข:')}</b>{' '}
                            {props.evaluation.returnedReason}
                            <span className="block text-xs">
                                {t('แก้ไขแล้วกด "ส่งแบบประเมิน" อีกครั้ง')}
                            </span>
                        </div>
                    )}

                {errorSections.length > 0 && (
                    <div className="mb-4 rounded-lg border border-destructive/40 bg-error-container px-4 py-3 text-sm text-destructive">
                        {t(
                            'ยังกรอกข้อมูลไม่ครบ {{n}} รายการ — ดูส่วนที่มีเครื่องหมายสีแดง',
                            { n: Object.keys(errors).length },
                        )}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
                    <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
                        <SectionNav
                            active={active}
                            onSelect={scrollToSection}
                            progress={props.progress}
                            errorSections={errorSections}
                        />
                    </div>
                    <div className="min-w-0 space-y-8">
                        {sections.map((section, i) => (
                            <div
                                key={i}
                                id={sectionId(i + 1)}
                                className="scroll-mt-20"
                            >
                                <InstructionPanel
                                    sectionKey={SECTION_INSTRUCTIONS[i]}
                                    section={
                                        props.instructions[
                                            SECTION_INSTRUCTIONS[i]
                                        ]
                                    }
                                />
                                {i < 5 && (
                                    <div className="mb-2 flex justify-end">
                                        <ClearSectionButton
                                            sectionName={SECTIONS[i]}
                                            onConfirm={() => {
                                                update((d) =>
                                                    resetSection(
                                                        d,
                                                        i + 1,
                                                        props.defaults,
                                                    ),
                                                );
                                                toast.success(
                                                    t(
                                                        'ล้างข้อมูล “{{name}}” แล้ว',
                                                        {
                                                            name: t(
                                                                SECTIONS[i],
                                                            ),
                                                        },
                                                    ),
                                                );
                                            }}
                                        />
                                    </div>
                                )}
                                {section}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="fixed right-0 bottom-0 left-0 z-40 flex flex-col gap-2 border-t bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:left-[300px] lg:px-6">
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {saving ? (
                        <>
                            <Loader2 className="size-3.5 animate-spin" />{' '}
                            {t('กำลังบันทึก…')}
                        </>
                    ) : savedAt ? (
                        t(
                            'บันทึกร่างอัตโนมัติ · ล่าสุด {{time}} น. — ยังไม่ส่งก็กลับมาทำต่อได้',
                            { time: timeFormat.format(savedAt) },
                        )
                    ) : (
                        t('ยังไม่ได้บันทึก')
                    )}
                </span>
                <div className="flex gap-2">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={save}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary px-4 py-2 text-sm text-primary"
                    >
                        <Save className="size-4" /> {t('บันทึกร่าง')}
                    </button>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={submit}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60"
                    >
                        {submitting ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Send className="size-4" />
                        )}
                        {t('ส่งแบบประเมิน')}
                    </button>
                </div>
            </div>
        </EvaluationContext.Provider>
    );
}
