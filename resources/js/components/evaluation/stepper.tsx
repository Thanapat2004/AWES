import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { EvaluationProgress } from '@/types/evaluation';

export const SECTIONS = [
    'ข้อมูลผู้รับการประเมิน',
    'องค์ประกอบ 1 ตอนที่ 1',
    'องค์ประกอบ 1 ตอนที่ 2',
    'องค์ประกอบที่ 2',
    'องค์ประกอบที่ 3',
    'สรุปและยืนยันส่ง',
];

export const sectionId = (n: number) => `section-${n}`;

type Props = {
    active: number;
    onSelect: (section: number) => void;
    progress: EvaluationProgress;
    errorSections: number[];
};

/**
 * Jump links for the single long form. Vertical on large screens, horizontal scroll on mobile.
 */
export function SectionNav({
    active,
    onSelect,
    progress,
    errorSections,
}: Props) {
    const { t } = useTranslation();

    return (
        <nav
            aria-label={t('ส่วนของแบบประเมิน')}
            className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0"
        >
            <ol className="flex gap-2 lg:flex-col">
                {SECTIONS.map((label, i) => {
                    const n = i + 1;
                    const done = n < 6 && progress.steps[n];
                    const hasError = errorSections.includes(n);

                    return (
                        <li key={n} className="shrink-0">
                            <a
                                href={`#${sectionId(n)}`}
                                aria-current={
                                    active === n ? 'location' : undefined
                                }
                                onClick={(e) => {
                                    e.preventDefault();
                                    onSelect(n);
                                }}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                                    active === n
                                        ? 'bg-primary-container text-on-primary-container'
                                        : 'hover:bg-accent',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                                        done &&
                                            'border-green-600 bg-green-600 text-white',
                                        hasError &&
                                            'border-destructive bg-destructive text-white',
                                    )}
                                >
                                    {done && !hasError ? (
                                        <Check className="size-4" />
                                    ) : (
                                        n
                                    )}
                                </span>
                                <span className="whitespace-nowrap lg:whitespace-normal">
                                    <span
                                        className={cn(
                                            'block font-medium',
                                            active !== n && 'text-foreground',
                                        )}
                                    >
                                        {t(label)}
                                    </span>
                                    {n === 2 && (
                                        <span
                                            className={cn(
                                                'block text-xs',
                                                active === n
                                                    ? 'opacity-80'
                                                    : 'text-muted-foreground',
                                            )}
                                        >
                                            {t('ทำแล้ว {{done}}/{{total}}', {
                                                done: progress.part1Done,
                                                total: progress.part1Total,
                                            })}
                                        </span>
                                    )}
                                </span>
                            </a>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
