import { useEvaluation } from '@/components/evaluation/evaluation-context';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { Level } from '@/types/evaluation';

type Props = {
    value: Level;
    /** null when the selected level is clicked again (undo a mis-click) */
    onChange: (level: number | null) => void;
    max?: number;
    /** Tooltip text per level */
    labels?: Record<string, string>;
    name: string;
    ariaLabel: string;
    /** Supervisor controls stay active while the teacher's answers are read-only */
    editable?: boolean;
};

/** Segmented radio 1..max with tooltip support. */
export function LevelPicker({
    value,
    onChange,
    max = 4,
    labels,
    name,
    ariaLabel,
    editable,
}: Props) {
    const { readOnly: contextReadOnly, errors } = useEvaluation();
    const readOnly = editable === undefined ? contextReadOnly : !editable;
    const invalid = Boolean(errors[name]);

    return (
        <div
            role="radiogroup"
            aria-label={ariaLabel}
            data-error-for={invalid ? name : undefined}
            className={cn(
                'flex gap-1',
                invalid && 'rounded-lg ring-2 ring-destructive/60',
            )}
        >
            {Array.from({ length: max }, (_, i) => i + 1).map((level) => {
                const button = (
                    <button
                        type="button"
                        role="radio"
                        aria-checked={value === level}
                        disabled={readOnly}
                        onClick={() => onChange(value === level ? null : level)}
                        className={cn(
                            'flex size-10 items-center justify-center rounded-lg border-2 text-sm font-semibold transition-all disabled:cursor-default',
                            value === level
                                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                                : 'border-outline bg-card hover:border-primary/60 hover:bg-primary/5',
                        )}
                    >
                        {level}
                    </button>
                );

                return labels?.[level] ? (
                    <Tooltip key={level}>
                        <TooltipTrigger asChild>{button}</TooltipTrigger>
                        <TooltipContent side="top" align="center">
                            <p className="text-xs">{labels[level]}</p>
                        </TooltipContent>
                    </Tooltip>
                ) : (
                    <span key={level}>{button}</span>
                );
            })}
        </div>
    );
}

/**
 * ผู้บังคับบัญชา column. Read-only for teachers; an editable picker in supervisor review mode,
 * highlighted when it differs from the teacher's own level.
 */
export function SupervisorLevel({
    value,
    self,
    onChange,
    name,
    max = 4,
    labels,
    compact = false,
}: {
    value: Level;
    self?: Level;
    onChange?: (level: number | null) => void;
    name?: string;
    max?: number;
    labels?: Record<string, string>;
    /** table cell: no caption */
    compact?: boolean;
}) {
    const { t } = useTranslation();
    const { supervisorEditable } = useEvaluation();
    const differs =
        value !== null && self !== undefined && self !== null && value !== self;

    if (supervisorEditable && onChange && name) {
        return (
            <div
                className={cn(
                    compact ? '' : 'text-center',
                    differs &&
                        'rounded-lg bg-amber-50 p-1 ring-2 ring-amber-300',
                )}
            >
                {!compact && (
                    <p className="mb-1 text-xs font-semibold text-primary">
                        {t('ผู้บังคับบัญชา')}
                    </p>
                )}
                <LevelPicker
                    name={name}
                    ariaLabel={t('ระดับของผู้บังคับบัญชา {{name}}', { name })}
                    value={value}
                    max={max}
                    labels={labels}
                    editable
                    onChange={onChange}
                />
                {differs && (
                    <p className="mt-1 flex items-center justify-center gap-1 text-[0.7rem] font-medium text-amber-800">
                        <TriangleAlert className="size-3" />{' '}
                        {t('ต่างจากการประเมินตนเอง ({{self}})', { self })}
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="text-center">
            {!compact && (
                <p className="mb-1 text-xs text-muted-foreground">
                    {t('ผู้บังคับบัญชา')}
                </p>
            )}
            <p className="flex h-10 min-w-10 items-center justify-center font-semibold text-muted-foreground">
                {value ?? '—'}
            </p>
        </div>
    );
}
