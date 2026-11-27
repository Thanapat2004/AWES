import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/**
 * The one table layout of the system (school request): a white card with a grey header box —
 * title, a "context • N items" line, a search icon that opens into a field, and the main action —
 * then optional filters and the table itself (plain header row, thin row lines).
 */
export function TablePanel({
    title,
    meta = [],
    search,
    actions,
    toolbar,
    footer,
    children,
    className,
}: {
    title: string;
    /** short facts joined with • (e.g. "ปีการศึกษา 2569", "94 บัญชี"); `{ text, tone: 'bad' }` shows it in red */
    meta?: (
        | string
        | { text: string; tone: 'bad' | 'ok' }
        | null
        | false
        | undefined
    )[];
    search?: {
        value: string;
        onChange: (value: string) => void;
        /** called on Enter (and when cleared) — e.g. router.get with the query */
        onSubmit?: (value: string) => void;
        placeholder: string;
    };
    /** primary action(s) on the right of the header box */
    actions?: ReactNode;
    /** filters / tabs between the header box and the table */
    toolbar?: ReactNode;
    /** pagination etc. under the table */
    footer?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    const facts = meta.filter(
        (m): m is string | { text: string; tone: 'bad' | 'ok' } => Boolean(m),
    );

    return (
        <section
            className={cn('rounded-2xl border bg-card p-2.5 sm:p-3', className)}
        >
            <div className="flex flex-col gap-4 rounded-xl bg-muted/80 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    {facts.length > 0 && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                            {facts.map((fact, i) => (
                                <span
                                    key={i}
                                    className="flex items-center gap-2"
                                >
                                    {i > 0 && (
                                        <span
                                            aria-hidden
                                            className="size-1 rounded-full bg-muted-foreground/60"
                                        />
                                    )}
                                    {typeof fact === 'string' ? (
                                        fact
                                    ) : (
                                        <span
                                            className={cn(
                                                'font-semibold',
                                                fact.tone === 'bad'
                                                    ? 'text-red-700'
                                                    : 'text-emerald-700',
                                            )}
                                        >
                                            {fact.text}
                                        </span>
                                    )}
                                </span>
                            ))}
                        </p>
                    )}
                </div>
                {(search || actions) && (
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end print:hidden">
                        {search && <SearchToggle {...search} />}
                        {actions}
                    </div>
                )}
            </div>

            {toolbar && <div className="px-2 pt-4 sm:px-3">{toolbar}</div>}

            <div className="mt-2 overflow-hidden">{children}</div>

            {footer && <div className="px-2 pb-1 sm:px-3">{footer}</div>}
        </section>
    );
}

/** A white search button that opens into a field; stays open while there is a query. */
function SearchToggle({
    value,
    onChange,
    onSubmit,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    onSubmit?: (value: string) => void;
    placeholder: string;
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(value !== '');
    const input = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            input.current?.focus();
        }
    }, [open]);

    if (!open) {
        return (
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={t('ค้นหา')}
                className="flex size-10 items-center justify-center rounded-lg border bg-card shadow-xs hover:bg-accent"
            >
                <Search className="size-4" />
            </button>
        );
    }

    return (
        <form
            role="search"
            onSubmit={(e) => {
                e.preventDefault();
                onSubmit?.(value);
            }}
            className="relative w-full sm:w-64"
        >
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
                ref={input}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape' && value === '') {
                        setOpen(false);
                    }
                }}
                placeholder={placeholder}
                aria-label={placeholder}
                className="h-10 w-full rounded-lg border bg-card pr-9 pl-9 text-sm shadow-xs outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
            />
            <button
                type="button"
                onClick={() => {
                    onChange('');
                    onSubmit?.('');
                    setOpen(false);
                }}
                aria-label={t('ล้างการค้นหา')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
                <X className="size-4" />
            </button>
        </form>
    );
}
