import { BookText, ChevronDown, Info, School } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RichText } from '@/components/evaluation/rich-text';
import { cn } from '@/lib/utils';
import type { InstructionSection, InstructionTable } from '@/types/evaluation';

const storageKey = (key: string) => `awes:instr:${key}`;

/** Remembered choice: 'collapsed' / 'expanded', or null when the user never chose. */
function readChoice(key: string): 'collapsed' | 'expanded' | null {
    try {
        const value = localStorage.getItem(storageKey(key));

        return value === 'collapsed' || value === 'expanded' ? value : null;
    } catch {
        return null;
    }
}

function writeChoice(key: string, collapsed: boolean) {
    try {
        localStorage.setItem(
            storageKey(key),
            collapsed ? 'collapsed' : 'expanded',
        );
    } catch {
        // storage blocked — the panel just uses its default next time
    }
}

type Props = {
    sectionKey: string;
    section: InstructionSection | undefined;
    /** Guide page: always open, official text expanded, no collapse button */
    static?: boolean;
    /** Start as a one-line bar (supervisor review) unless the user opened it before */
    defaultCollapsed?: boolean;
};

/**
 * คำชี้แจง at the top of each form section (docs/evaluation-instructions.md §0.2).
 * Help texts (summary / steps / example / FAQ) are kept visually apart from the
 * government form's own wording (`official`).
 */
export function InstructionPanel({
    sectionKey,
    section,
    static: isStatic = false,
    defaultCollapsed = false,
}: Props) {
    const { t } = useTranslation();
    // Server and first client render use the default; the remembered choice is applied after mount.
    const [collapsed, setCollapsed] = useState(!isStatic && defaultCollapsed);
    const [showOfficial, setShowOfficial] = useState(isStatic);

    useEffect(() => {
        const choice = isStatic ? null : readChoice(sectionKey);

        if (choice !== null) {
            setCollapsed(choice === 'collapsed');
        }
    }, [isStatic, sectionKey]);

    if (!section) {
        return null;
    }

    const toggle = (next: boolean) => {
        setCollapsed(next);
        writeChoice(sectionKey, next);
    };

    if (collapsed) {
        return (
            <button
                type="button"
                onClick={() => toggle(false)}
                className="mb-4 flex w-full items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-left text-sm text-primary hover:bg-primary/10 print:hidden"
            >
                <Info className="size-4 shrink-0" />
                <span className="font-medium">
                    {t('คำชี้แจง:')} {section.title}
                </span>
                <span className="ml-auto flex items-center gap-1 text-xs">
                    {t('แสดงคำชี้แจง')} <ChevronDown className="size-4" />
                </span>
            </button>
        );
    }

    return (
        <aside
            aria-label={t('คำชี้แจง {{title}}', { title: section.title })}
            className="mb-4 break-inside-avoid rounded-xl border border-primary/20 bg-primary/5 p-5"
        >
            <div className="flex items-start gap-2">
                <Info className="mt-0.5 size-5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-wide text-primary">
                        {t('คำชี้แจง')}
                    </p>
                    <h3 className="font-semibold">{section.title}</h3>
                </div>
            </div>

            <p className="mt-3 leading-relaxed">
                <RichText text={section.summary} />
            </p>

            {section.steps && section.steps.length > 0 && (
                <div className="mt-4">
                    <p className="mb-1 text-sm font-semibold text-secondary-foreground">
                        {t('วิธีกรอกในระบบ')}
                    </p>
                    <ol className="list-decimal space-y-1 pl-6 text-sm leading-relaxed">
                        {section.steps.map((step, i) => (
                            <li key={i}>
                                <RichText text={step} />
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {section.levels_table && <InfoTable table={section.levels_table} />}

            {section.example && section.example.length > 0 && (
                <div className="mt-4 rounded-lg bg-card px-4 py-3 text-sm">
                    <p className="mb-1 font-semibold text-secondary-foreground">
                        {t('ตัวอย่างการคิดคะแนน')}
                    </p>
                    {section.example.map((line, i) => (
                        <p key={i} className="leading-relaxed">
                            <RichText text={line} />
                        </p>
                    ))}
                </div>
            )}

            {section.school && (
                <div className="mt-4 rounded-lg border border-amber-500 bg-amber-400 px-4 py-3 text-sm text-amber-950">
                    <p className="mb-2 flex items-center gap-2 font-semibold">
                        <School className="size-4" />
                        <span className="rounded bg-amber-400 px-2 py-0.5 text-xs">
                            {t('เกณฑ์ของสถานศึกษา')}
                        </span>
                        {section.school.title.replace(
                            /^เกณฑ์ของสถานศึกษา\s*—\s*/,
                            '',
                        )}
                    </p>
                    {section.school.lines?.map((line, i) => (
                        <p key={i} className="leading-relaxed">
                            • <RichText text={line} />
                        </p>
                    ))}
                    {section.school.table && (
                        <InfoTable table={section.school.table} tone="school" />
                    )}
                </div>
            )}

            {section.official && section.official.length > 0 && (
                <div className="mt-4">
                    {!isStatic && (
                        <button
                            type="button"
                            aria-expanded={showOfficial}
                            onClick={() => setShowOfficial((v) => !v)}
                            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"
                        >
                            <BookText className="size-4" />
                            {showOfficial
                                ? t('ซ่อนคำชี้แจงฉบับเต็ม')
                                : t('อ่านคำชี้แจงฉบับเต็มตามแบบประเมิน')}
                            <ChevronDown
                                className={cn(
                                    'size-4 transition-transform',
                                    showOfficial && 'rotate-180',
                                )}
                            />
                        </button>
                    )}
                    {showOfficial && (
                        <blockquote className="mt-2 border-l-4 border-primary bg-card py-2 pr-3 pl-4 text-xs leading-relaxed text-muted-foreground">
                            <span className="mb-2 inline-block rounded bg-primary/10 px-2 py-0.5 text-[0.7rem] font-semibold text-primary">
                                {t('ข้อความตามแบบประเมินทางราชการ')}
                            </span>
                            {section.official.map((line, i) => (
                                <p
                                    key={i}
                                    className={cn(
                                        line.startsWith('- ') && 'pl-4',
                                    )}
                                >
                                    <RichText
                                        text={line.replace(/^- /, '• ')}
                                    />
                                </p>
                            ))}
                        </blockquote>
                    )}
                </div>
            )}

            {section.faq && section.faq.length > 0 && (
                <div className="mt-4">
                    <p className="mb-1 text-sm font-semibold text-secondary-foreground">
                        {t('คำถามที่พบบ่อย')}
                    </p>
                    <div className="divide-y rounded-lg border bg-card">
                        {section.faq.map((item, i) => (
                            <details
                                key={i}
                                className="group px-4 py-2 text-sm"
                                open={isStatic}
                            >
                                <summary className="cursor-pointer list-none font-medium marker:hidden">
                                    <span className="flex items-center justify-between gap-2">
                                        {item.q}
                                        <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 print:hidden" />
                                    </span>
                                </summary>
                                <p className="mt-1 leading-relaxed text-muted-foreground">
                                    <RichText text={item.a} />
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            )}

            {!isStatic && (
                <div className="mt-4 flex justify-end">
                    <button
                        type="button"
                        onClick={() => toggle(true)}
                        className="rounded-lg border border-primary/30 bg-card px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10"
                    >
                        {t('เข้าใจแล้ว ย่อคำชี้แจง')}
                    </button>
                </div>
            )}
        </aside>
    );
}

function InfoTable({
    table,
    tone = 'default',
}: {
    table: InstructionTable;
    tone?: 'default' | 'school';
}) {
    return (
        <div className="mt-4 overflow-x-auto">
            {table.title && (
                <p className="mb-1 text-sm font-semibold text-secondary-foreground">
                    {table.title}
                </p>
            )}
            <table className="w-full min-w-[420px] text-sm">
                <thead
                    className={cn(
                        'text-xs',
                        tone === 'school' ? 'bg-amber-400' : 'bg-card',
                    )}
                >
                    <tr>
                        {table.headers.map((h) => (
                            <th key={h} className="p-2 text-left font-semibold">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {table.rows.map((row, i) => (
                        <tr key={i}>
                            {row.map((cell, j) => (
                                <td key={j} className="p-2 align-top">
                                    <RichText text={cell} />
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
