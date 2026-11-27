import { CircleCheck, CircleDot, Clock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export type ContactMessage = {
    id: number;
    category: string;
    categoryLabel: string;
    subject: string;
    body: string;
    status: 'new' | 'in_progress' | 'resolved';
    statusLabel: string;
    reply: string | null;
    repliedBy: string | null;
    repliedAt: string | null;
    createdAt: string | null;
};

const STYLES: Record<
    ContactMessage['status'],
    { icon: LucideIcon; className: string }
> = {
    new: { icon: CircleDot, className: 'text-sky-700' },
    in_progress: { icon: Clock, className: 'text-amber-700' },
    resolved: {
        icon: CircleCheck,
        className: 'text-emerald-700',
    },
};

/** ใหม่ / กำลังดำเนินการ / แก้ไขแล้ว — the label comes translated from the server. */
export function MessageStatus({
    status,
    label,
}: {
    status: ContactMessage['status'];
    label: string;
}) {
    const style = STYLES[status] ?? STYLES.new;
    const Icon = style.icon;

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center gap-1 text-xs font-semibold',
                style.className,
            )}
        >
            <Icon className="size-3.5" />
            {label}
        </span>
    );
}

/** "ใหม่" chip next to a reply the sender hasn't seen yet. */
export function NewReplyChip() {
    const { t } = useTranslation();

    return (
        <span className="rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-semibold text-primary-foreground">
            {t('คำตอบใหม่')}
        </span>
    );
}
