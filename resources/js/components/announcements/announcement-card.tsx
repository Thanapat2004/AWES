import { Link } from '@inertiajs/react';
import { Paperclip, Pin, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import type { AnnouncementCardData } from '@/types/admin';

export const CATEGORY_STYLES: Record<string, string> = {
    general: 'bg-muted text-muted-foreground',
    evaluation: 'bg-sky-100 text-sky-900',
    sar: 'bg-violet-100 text-violet-900',
    urgent: 'bg-red-100 text-red-900',
};

export function CategoryBadge({
    category,
    label,
}: {
    category: string;
    label: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                CATEGORY_STYLES[category],
            )}
        >
            {category === 'urgent' && <TriangleAlert className="size-3" />}
            {label}
        </span>
    );
}

export function AnnouncementCard({
    announcement: a,
    compact = false,
    asLink = true,
}: {
    announcement: AnnouncementCardData;
    compact?: boolean;
    asLink?: boolean;
}) {
    const { t } = useTranslation();
    const body = (
        <>
            {a.coverUrl && !compact && (
                <img
                    src={a.coverUrl}
                    alt=""
                    loading="lazy"
                    className="aspect-[16/9] w-full rounded-t-xl object-cover"
                />
            )}
            <div className={cn('space-y-1', compact ? 'p-3' : 'p-4')}>
                <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge
                        category={a.category}
                        label={a.categoryLabel}
                    />
                    {a.isPinned && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            <Pin className="size-3" /> {t('ปักหมุด')}
                        </span>
                    )}
                    {a.attachmentCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Paperclip className="size-3" /> {a.attachmentCount}
                        </span>
                    )}
                </div>
                <p className="leading-snug font-semibold">{a.title}</p>
                {!compact && a.excerpt && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                        {a.excerpt}
                    </p>
                )}
                <p className="text-xs text-muted-foreground">
                    {formatThaiDateTime(a.publishedAt)}
                </p>
            </div>
        </>
    );

    const className = cn(
        'block overflow-hidden rounded-xl border bg-card text-left transition-colors',
        asLink && 'hover:border-primary/40 hover:bg-muted/30',
        a.category === 'urgent' && 'border-red-300',
    );

    return asLink ? (
        <Link href={a.url} className={className}>
            {body}
        </Link>
    ) : (
        <div className={className}>{body}</div>
    );
}
