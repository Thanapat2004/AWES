import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = {
    label: string;
    value: ReactNode;
    icon: LucideIcon;
    tone?: 'primary' | 'error' | 'neutral';
    /** small pill next to the value, e.g. "สิ้นสุดกำหนด" */
    badge?: ReactNode;
    /** right side of the value row, e.g. "สำเร็จแล้ว 0%" */
    aside?: ReactNode;
    children?: ReactNode;
    /** bottom row under a divider: [left, right] */
    footer?: [ReactNode, ReactNode?];
};

const TONES = {
    primary: { value: 'text-foreground', icon: 'bg-primary/10 text-primary' },
    error: {
        value: 'text-foreground',
        icon: 'bg-error-container text-destructive',
    },
    neutral: {
        value: 'text-foreground',
        icon: 'bg-surface-container text-secondary-foreground',
    },
};

export function StatCard({
    label,
    value,
    icon: Icon,
    tone = 'primary',
    badge,
    aside,
    children,
    footer,
}: Props) {
    return (
        <div className="flex flex-col rounded-2xl border bg-card p-6 shadow-xs transition-colors hover:border-primary/30">
            <div className="flex items-start justify-between gap-4">
                <p className="text-sm font-medium text-secondary-foreground">
                    {label}
                </p>
                <div
                    className={cn(
                        'flex size-12 shrink-0 items-center justify-center rounded-xl',
                        TONES[tone].icon,
                    )}
                >
                    <Icon className="size-6" />
                </div>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                    <div
                        className={cn('text-4xl font-bold', TONES[tone].value)}
                    >
                        {value}
                    </div>
                    {badge}
                </div>
                {aside}
            </div>
            {children && <div className="mt-2 flex-1">{children}</div>}
            {footer && (
                <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4 text-sm text-muted-foreground">
                    <span>{footer[0]}</span>
                    {footer[1] && <span className="shrink-0">{footer[1]}</span>}
                </div>
            )}
        </div>
    );
}
