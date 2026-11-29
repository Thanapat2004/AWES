import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { EvidenceField } from '@/components/evaluation/evidence-field';
import { Card, TextArea } from '@/components/evaluation/fields';
import { levelLabels } from '@/lib/level-hints';
import {
    LevelPicker,
    SupervisorLevel,
} from '@/components/evaluation/level-picker';

export function LevelLegend({ labels }: { labels: Record<string, string> }) {
    return (
        <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(labels).map(([level, label]) => (
                <span
                    key={level}
                    className="rounded-full bg-muted px-3 py-1 text-muted-foreground"
                >
                    {level} = {label}
                </span>
            ))}
        </div>
    );
}

export function StepPart1() {
    const { t } = useTranslation();
    const { state, form } = useEvaluation();
    let offset = 0;

    return (
        <div className="space-y-4">
            <Card
                title={t(
                    'องค์ประกอบที่ 1 ตอนที่ 1 : ระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่ง',
                )}
                description={t(
                    '15 ตัวชี้วัด · ระดับ 1–4 · เต็ม 60 คะแนน · แนบหลักฐานอย่างน้อย 1 ไฟล์ต่อตัวชี้วัด',
                )}
            >
                <LevelLegend labels={form.levels_4} />
            </Card>

            {form.part1.map((domain) => {
                const start = offset;
                offset += domain.indicators.length;
                const answers = state.c1.part1.slice(
                    start,
                    start + domain.indicators.length,
                );
                const score = answers.reduce(
                    (sum, answer) => sum + (answer.self ?? 0),
                    0,
                );
                const maxScore = domain.indicators.length * 4;
                const completed = answers.filter((a) => a.self !== null).length;

                return (
                    <DomainSection
                        key={domain.title}
                        domain={domain}
                        start={start}
                        answers={answers}
                        score={score}
                        maxScore={maxScore}
                        completed={completed}
                    />
                );
            })}
        </div>
    );
}

function DomainSection({
    domain,
    start,
    answers,
    score,
    maxScore,
    completed,
}: {
    domain: {
        title: string;
        indicators: Array<{ code: string; title: string; description: string }>;
    };
    start: number;
    answers: Array<{
        self: number | null;
        supervisor: number | null;
        evidence: any[];
        note: string | null;
    }>;
    score: number;
    maxScore: number;
    completed: number;
}) {
    const { t } = useTranslation();
    const { state, update, form, readOnly, compactCriteria } = useEvaluation();
    const [open, setOpen] = useState(completed > 0 || score > 0);

    return (
        <section className="rounded-xl border bg-card">
            <details open={open} className="group">
                <summary
                    onClick={(e) => {
                        e.preventDefault();
                        setOpen(!open);
                    }}
                    className="flex cursor-pointer list-none items-center justify-between gap-4 p-5"
                >
                    <h3 className="flex-1 font-semibold">{domain.title}</h3>
                    <div className="flex shrink-0 items-center gap-4">
                        <span className="text-sm text-muted-foreground">
                            {t('คะแนนด้านนี้')}{' '}
                            <b className="text-primary">
                                {score} / {maxScore}
                            </b>
                        </span>
                        <span className="text-xs text-muted-foreground">
                            {completed}/{domain.indicators.length}
                        </span>
                        {open ? (
                            <ChevronDown className="size-5 text-muted-foreground" />
                        ) : (
                            <ChevronRight className="size-5 text-muted-foreground" />
                        )}
                    </div>
                </summary>
                <div className="animate-slide-down space-y-3 px-5 pb-5">
                    {domain.indicators.map((indicator, ii) => (
                        <IndicatorCard
                            key={indicator.code}
                            index={start + ii}
                            code={indicator.code}
                            title={indicator.title}
                            description={indicator.description}
                            answer={answers[ii]}
                        />
                    ))}
                </div>
            </details>
        </section>
    );
}

function IndicatorCard({
    index,
    code,
    title,
    description,
    answer,
}: {
    index: number;
    code: string;
    title: string;
    description: string;
    answer: {
        self: number | null;
        supervisor: number | null;
        evidence: any[];
        note: string | null;
    };
}) {
    const { t } = useTranslation();
    const { state, update, form, readOnly, compactCriteria } = useEvaluation();

    return (
        <div className="rounded-lg border p-4">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                <div className="flex-1">
                    <p className="font-semibold">
                        <span className="text-primary">{code}</span> {title}
                    </p>
                    {compactCriteria ? (
                        <details className="mt-1 text-xs">
                            <summary className="cursor-pointer text-primary">
                                {t('ดูรายละเอียดเกณฑ์ (ระดับที่คาดหวัง)')}
                            </summary>
                            <p className="mt-1 rounded-lg bg-muted px-3 py-2 leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        </details>
                    ) : (
                        <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                            <span className="font-semibold text-secondary-foreground">
                                {t('รายละเอียดเกณฑ์ (ระดับที่คาดหวัง):')}
                            </span>{' '}
                            {description}
                        </p>
                    )}
                </div>
                <div className="flex items-start gap-4">
                    <div>
                        <p className="mb-1 text-xs text-muted-foreground">
                            {t('ตนเอง')}
                        </p>
                        <LevelPicker
                            name={`c1.part1.${index}.self`}
                            ariaLabel={t('ระดับตัวชี้วัด {{code}}', { code })}
                            value={answer.self}
                            labels={levelLabels(
                                form.level_hints?.c1_part1,
                                (l) => l,
                            )}
                            onChange={(level) =>
                                update(
                                    (d) =>
                                        void (d.c1.part1[index].self = level),
                                )
                            }
                        />
                    </div>
                    <SupervisorLevel
                        value={answer.supervisor}
                        self={answer.self}
                        name={`c1.part1.${index}.supervisor`}
                        labels={levelLabels(
                            form.level_hints?.c1_part1,
                            (l) => l,
                        )}
                        onChange={(level) =>
                            update(
                                (d) =>
                                    void (d.c1.part1[index].supervisor = level),
                            )
                        }
                    />
                </div>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
                <EvidenceField
                    name={`c1.part1.${index}.evidence`}
                    required
                    files={answer.evidence}
                    onChange={(files) =>
                        update((d) => void (d.c1.part1[index].evidence = files))
                    }
                />
                {(!readOnly || answer.note) && (
                    <TextArea
                        value={answer.note}
                        placeholder={t('หมายเหตุ (ถ้ามี)')}
                        onChange={(v) =>
                            update((d) => void (d.c1.part1[index].note = v))
                        }
                    />
                )}
            </div>
        </div>
    );
}
