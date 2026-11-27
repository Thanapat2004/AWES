import { Head, Link } from '@inertiajs/react';
import {
    BookOpen,
    CalendarRange,
    ChartColumnBig,
    ChevronRight,
    ClipboardCheck,
    ClipboardList,
    Contact,
    FileCheck2,
    FileDown,
    Inbox,
    KeyRound,
    LayoutDashboard,
    LifeBuoy,
    Lightbulb,
    ListChecks,
    LogIn,
    Megaphone,
    MessageSquareText,
    Network,
    Paperclip,
    Printer,
    ShieldCheck,
    UserCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { guide } from '@/routes/teacher';

type Chapter = {
    id: string;
    title: string;
    icon: string;
    intro: string;
    steps: string[];
    tips: string[];
    link: { url: string; label: string } | null;
};

type Manual = {
    key: string;
    label: string;
    summary: string;
    chapters: Chapter[];
};

type Props = {
    manuals: Manual[];
    initial: string;
};

/** icon names used in config/user_manual.php */
const ICONS: Record<string, LucideIcon> = {
    'calendar-range': CalendarRange,
    'chart-column-big': ChartColumnBig,
    'clipboard-check': ClipboardCheck,
    'clipboard-list': ClipboardList,
    contact: Contact,
    'file-check-2': FileCheck2,
    'file-down': FileDown,
    inbox: Inbox,
    'key-round': KeyRound,
    'layout-dashboard': LayoutDashboard,
    'life-buoy': LifeBuoy,
    'list-checks': ListChecks,
    'log-in': LogIn,
    megaphone: Megaphone,
    'message-square-text': MessageSquareText,
    network: Network,
    paperclip: Paperclip,
    'shield-check': ShieldCheck,
    'user-check': UserCheck,
    users: Users,
};

/** คู่มือการใช้งาน — one tab per manual the signed-in role may read, with a table of contents and print. */
export default function UserManual({ manuals, initial }: Props) {
    const { t } = useTranslation();
    const [active, setActive] = useState(initial);
    const manual = manuals.find((m) => m.key === active) ?? manuals[0];

    return (
        <>
            <Head title={t('คู่มือการใช้งาน')} />
            <div className="mx-auto max-w-5xl">
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="flex items-center gap-2 text-sm font-medium text-primary">
                            <BookOpen className="size-4" /> {t('คู่มือการใช้งาน')}
                        </p>
                        <h1 className="page-title text-2xl font-semibold">
                            {t('คู่มือการใช้งานระบบ')}
                        </h1>
                        <p className="text-muted-foreground">
                            {t('ขั้นตอนการใช้งานแยกตามบทบาท')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-2 self-start rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10 print:hidden"
                    >
                        <Printer className="size-4" /> {t('พิมพ์คู่มือ')}
                    </button>
                </div>

                {manuals.length > 1 && (
                    <div
                        role="tablist"
                        aria-label={t('บทบาท')}
                        className="mb-6 flex flex-wrap gap-2 print:hidden"
                    >
                        {manuals.map((m) => (
                            <button
                                key={m.key}
                                type="button"
                                role="tab"
                                aria-selected={m.key === manual.key}
                                onClick={() => setActive(m.key)}
                                className={cn(
                                    'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                                    m.key === manual.key
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'bg-card text-muted-foreground hover:bg-accent',
                                )}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                )}

                <div className="mb-6 rounded-xl border bg-primary/5 px-5 py-4">
                    <p className="font-semibold">
                        {manual.key === 'common'
                            ? manual.label
                            : t('คู่มือสำหรับ{{role}}', { role: manual.label })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {manual.summary}
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
                    <nav
                        aria-label={t('สารบัญ')}
                        className="self-start rounded-xl border bg-card p-4 lg:sticky lg:top-24 print:hidden"
                    >
                        <p className="mb-2 text-sm font-semibold">
                            {t('สารบัญ')}
                        </p>
                        <ol className="flex flex-col gap-1 text-sm">
                            {manual.chapters.map((c, i) => (
                                <li key={c.id}>
                                    <a
                                        href={`#${c.id}`}
                                        className="flex gap-2 rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                    >
                                        <span className="text-primary">
                                            {i + 1}.
                                        </span>
                                        {c.title}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>

                    <div className="flex min-w-0 flex-col gap-4">
                        {manual.chapters.map((c, i) => (
                            <ChapterCard
                                key={c.id}
                                chapter={c}
                                number={i + 1}
                            />
                        ))}

                        {manual.key === 'teacher' && (
                            <Link
                                href={guide()}
                                className="flex items-center gap-3 rounded-xl border border-dashed border-primary/40 p-4 text-sm hover:bg-primary/5 print:hidden"
                            >
                                <BookOpen className="size-5 text-primary" />
                                <span className="flex-1">
                                    <span className="block font-semibold">
                                        {t('คู่มือการประเมิน')}
                                    </span>
                                    <span className="text-muted-foreground">
                                        {t(
                                            'คำชี้แจงและเกณฑ์ของแต่ละตัวชี้วัดในแบบประเมิน',
                                        )}
                                    </span>
                                </span>
                                <ChevronRight className="size-4 text-primary" />
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

function ChapterCard({
    chapter,
    number,
}: {
    chapter: Chapter;
    number: number;
}) {
    const { t } = useTranslation();
    const Icon = ICONS[chapter.icon] ?? BookOpen;

    return (
        <section
            id={chapter.id}
            className="scroll-mt-24 break-inside-avoid rounded-xl border bg-card p-5"
        >
            <h2 className="mb-1 flex items-center gap-3 text-lg font-semibold">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
                    <Icon className="size-5" />
                </span>
                {number}. {chapter.title}
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
                {chapter.intro}
            </p>

            <ol className="flex flex-col gap-2">
                {chapter.steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                            {i + 1}
                        </span>
                        <span className="pt-0.5">{step}</span>
                    </li>
                ))}
            </ol>

            {chapter.tips.length > 0 && (
                <div className="mt-4 rounded-lg bg-amber-400 px-4 py-3 text-sm text-amber-950">
                    <p className="mb-1 flex items-center gap-2 font-semibold">
                        <Lightbulb className="size-4" /> {t('ข้อควรรู้')}
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                        {chapter.tips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                        ))}
                    </ul>
                </div>
            )}

            {chapter.link && (
                <Link
                    href={chapter.link.url}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"
                >
                    {chapter.link.label}
                    <ChevronRight className="size-4" />
                </Link>
            )}
        </section>
    );
}
