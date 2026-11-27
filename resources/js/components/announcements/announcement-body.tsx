import { Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CategoryBadge } from '@/components/announcements/announcement-card';
import { AttachmentGallery } from '@/components/announcements/attachment-gallery';
import { Markdown } from '@/components/announcements/markdown';
import { formatThaiDateTime } from '@/lib/thai-date';
import type { AnnouncementDetail } from '@/types/admin';

/** No text, only pictures — those are shown at full size (school request). */
export function isImageOnly(a: AnnouncementDetail): boolean {
    return (
        a.body.trim() === '' &&
        a.attachments.length > 0 &&
        a.attachments.every((f) => f.kind === 'image')
    );
}

/** The detail page as teachers see it — also used by the admin preview. */
export function AnnouncementBody({
    announcement: a,
}: {
    announcement: AnnouncementDetail;
}) {
    const { t } = useTranslation();

    return (
        <article className="space-y-4">
            <header className="space-y-2">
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
                    <span className="text-xs text-muted-foreground">
                        {formatThaiDateTime(a.publishedAt)}
                    </span>
                </div>
                <h1 className="text-2xl font-semibold">
                    {a.title || t('ยังไม่มีหัวเรื่อง')}
                </h1>
            </header>
            {a.body.trim() !== '' && <Markdown>{a.body}</Markdown>}
            <AttachmentGallery
                attachments={a.attachments}
                full={isImageOnly(a)}
            />
        </article>
    );
}
