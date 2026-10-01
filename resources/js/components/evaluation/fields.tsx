import type { ReactNode } from 'react';
import { useEvaluation } from '@/components/evaluation/evaluation-context';
import { cn } from '@/lib/utils';

export const inputClass =
    'h-10 w-full rounded-lg border bg-card px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-muted disabled:text-muted-foreground';

export function FieldError({ name }: { name: string }) {
    const { errors } = useEvaluation();

    return errors[name] ? (
        <p data-error-for={name} className="mt-1 text-xs text-destructive">
            {errors[name]}
        </p>
    ) : null;
}

export function Field({
    label,
    name,
    children,
    className,
}: {
    label: ReactNode;
    name?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <label className={cn('block text-sm', className)}>
            <span className="mb-1 block font-medium text-secondary-foreground">
                {label}
            </span>
            {children}
            {name && <FieldError name={name} />}
        </label>
    );
}

export function TextInput({
    value,
    onChange,
    disabled,
    placeholder,
    invalid,
}: {
    value: string | null | undefined;
    onChange: (value: string) => void;
    disabled?: boolean;
    placeholder?: string;
    invalid?: boolean;
}) {
    const { readOnly } = useEvaluation();

    return (
        <input
            type="text"
            value={value ?? ''}
            placeholder={placeholder}
            disabled={disabled || readOnly}
            onChange={(e) => onChange(e.target.value)}
            className={cn(inputClass, invalid && 'border-destructive')}
        />
    );
}

export function NumberInput({
    value,
    onChange,
    min = 0,
    max,
    step = 1,
    disabled,
    invalid,
    className,
}: {
    value: string | number | null | undefined;
    onChange: (value: number | null) => void;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    invalid?: boolean;
    className?: string;
}) {
    const { readOnly } = useEvaluation();

    return (
        <input
            type="number"
            inputMode="decimal"
            value={value ?? ''}
            min={min}
            max={max}
            step={step}
            disabled={disabled || readOnly}
            onChange={(e) =>
                onChange(e.target.value === '' ? null : Number(e.target.value))
            }
            className={cn(
                inputClass,
                invalid && 'border-destructive',
                className,
            )}
        />
    );
}

export function TextArea({
    value,
    onChange,
    placeholder,
    rows = 2,
}: {
    value: string | null | undefined;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
}) {
    const { readOnly } = useEvaluation();

    return (
        <textarea
            value={value ?? ''}
            rows={rows}
            placeholder={placeholder}
            disabled={readOnly}
            onChange={(e) => onChange(e.target.value)}
            className={cn(inputClass, 'h-auto py-2')}
        />
    );
}

export function ChipToggle({
    options,
    value,
    onChange,
}: {
    options: Record<string, string>;
    value: string[];
    onChange: (value: string[]) => void;
}) {
    const { readOnly } = useEvaluation();

    return (
        <div className="flex flex-wrap gap-2">
            {Object.entries(options).map(([key, label]) => {
                const active = value.includes(key);

                return (
                    <button
                        key={key}
                        type="button"
                        disabled={readOnly}
                        aria-pressed={active}
                        onClick={() =>
                            onChange(
                                active
                                    ? value.filter((v) => v !== key)
                                    : [...value, key],
                            )
                        }
                        className={cn(
                            'rounded-full border px-3 py-1 text-sm transition-colors disabled:cursor-default',
                            active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'bg-card text-muted-foreground hover:border-primary/50',
                        )}
                    >
                        {label}
                    </button>
                );
            })}
        </div>
    );
}

export function Card({
    title,
    description,
    aside,
    children,
    className,
}: {
    title?: ReactNode;
    description?: ReactNode;
    aside?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn('rounded-xl border bg-card p-5 md:p-6', className)}
        >
            {(title || aside) && (
                <div className="mb-4 flex flex-col justify-between gap-2 md:flex-row md:items-start">
                    <div>
                        {title && (
                            <h2 className="text-lg font-semibold">{title}</h2>
                        )}
                        {description && (
                            <p className="mt-1 text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    {aside}
                </div>
            )}
            {children}
        </section>
    );
}
