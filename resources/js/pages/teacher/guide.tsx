import { Head } from '@inertiajs/react';
import { BookOpen, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { InstructionPanel } from '@/components/evaluation/instruction-panel';
import type { InstructionKey, Instructions } from '@/types/evaluation';

type Props = {
    formTitle: string;
    formSubtitle: string;
    instructions: Instructions;
};

const anchor = (key: string) => `guide-${key}`;

/** คู่มือการประเมิน — every instruction section on one page, with a table of contents and print. */
export default function Guide({
    formTitle,
    formSubtitle,
    instructions,
}: Props) {
    const { t } = useTranslation();
    const keys = Object.keys(instructions) as InstructionKey[];

    return (
        <>
            <Head title={t('คู่มือการประเมิน')} />
            <div className="mx-auto max-w-4xl">
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="flex items-center gap-2 text-sm font-medium text-primary">
                            <BookOpen className="size-4" /> {t('คู่มือการประเมิน')}
                        </p>
                        <h1 className="page-title text-2xl font-semibold">
                            {formTitle}
                        </h1>
                        <p className="text-muted-foreground">{formSubtitle}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-2 self-start rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10 print:hidden"
                    >
                        <Printer className="size-4" /> {t('พิมพ์คู่มือ')}
                    </button>
                </div>

                <nav
                    aria-label={t('สารบัญ')}
                    className="mb-8 rounded-xl border bg-card p-5 print:hidden"
                >
                    <p className="mb-2 font-semibold">{t('สารบัญ')}</p>
                    <ol className="grid list-decimal gap-1 pl-6 text-sm sm:grid-cols-2">
                        {keys.map((key) => (
                            <li key={key}>
                                <a
                                    href={`#${anchor(key)}`}
                                    className="text-primary hover:underline"
                                >
                                    {instructions[key]?.title}
                                </a>
                            </li>
                        ))}
                    </ol>
                </nav>

                {keys.map((key) => (
                    <section
                        key={key}
                        id={anchor(key)}
                        className="scroll-mt-20"
                    >
                        <InstructionPanel
                            sectionKey={key}
                            section={instructions[key]}
                            static
                        />
                    </section>
                ))}
            </div>
        </>
    );
}
