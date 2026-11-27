import { ChevronLeft, ChevronRight, Download, Eye } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBytes } from '@/components/announcements/file-meta';
import { FileTypeIcon } from '@/components/file-type-icon';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import type { AnnouncementAttachment } from '@/types/admin';

/**
 * Images as a grid with a lightbox (arrows, Esc, swipe) · PDF with an in-page preview (a new tab on phones)
 * · other files as download rows. Files come from the permission-checked `announcements.file` route.
 */
export function AttachmentGallery({
    attachments,
    full = false,
}: {
    attachments: AnnouncementAttachment[];
    /** image-only announcements: show each picture at full width instead of thumbnails to click */
    full?: boolean;
}) {
    const { t } = useTranslation();
    const images = attachments.filter((a) => a.kind === 'image');
    const files = attachments.filter((a) => a.kind !== 'image');
    const [index, setIndex] = useState<number | null>(null);
    const [pdf, setPdf] = useState<AnnouncementAttachment | null>(null);

    if (attachments.length === 0) {
        return null;
    }

    const openPdf = (file: AnnouncementAttachment) => {
        if (window.matchMedia('(max-width: 640px)').matches && file.inlineUrl) {
            window.open(file.inlineUrl, '_blank', 'noopener');
        } else {
            setPdf(file);
        }
    };

    return (
        <div className="space-y-4">
            {images.length > 0 && full && (
                <div className="space-y-3">
                    {images.map((img) => (
                        <img
                            key={img.id}
                            src={img.inlineUrl ?? img.thumbUrl ?? ''}
                            alt={img.name}
                            width={img.width ?? undefined}
                            height={img.height ?? undefined}
                            className="h-auto w-full rounded-lg border bg-muted"
                        />
                    ))}
                </div>
            )}

            {images.length > 0 && !full && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {images.map((img, i) => (
                        <button
                            key={img.id}
                            type="button"
                            onClick={() => setIndex(i)}
                            className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted"
                            aria-label={t('เปิดรูปภาพ {{name}}', {
                                name: img.name,
                            })}
                        >
                            <img
                                src={img.thumbUrl ?? img.inlineUrl ?? ''}
                                alt={img.name}
                                loading="lazy"
                                className="size-full object-cover transition-transform group-hover:scale-105"
                            />
                        </button>
                    ))}
                </div>
            )}

            {files.length > 0 && (
                <ul className="divide-y rounded-lg border">
                    {files.map((file) => {
                        return (
                            <li
                                key={file.id}
                                className="flex items-center gap-3 px-3 py-2 text-sm"
                            >
                                <FileTypeIcon
                                    name={file.name}
                                    size={34}
                                    className="mr-2"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">
                                        {file.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatBytes(file.size)}
                                    </span>
                                </span>
                                {file.kind === 'pdf' && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openPdf(file)}
                                    >
                                        <Eye /> {t('ดูตัวอย่าง')}
                                    </Button>
                                )}
                                <Button size="sm" variant="ghost" asChild>
                                    <a href={file.downloadUrl}>
                                        <Download /> {t('ดาวน์โหลด')}
                                    </a>
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <Lightbox images={images} index={index} onIndex={setIndex} />

            <Dialog
                open={pdf !== null}
                onOpenChange={(o) => !o && setPdf(null)}
            >
                <DialogContent className="force-light flex h-[90vh] max-w-5xl flex-col gap-3 p-4 sm:max-w-5xl">
                    <DialogTitle className="truncate pr-8 text-base">
                        {pdf?.name}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {t('ตัวอย่างไฟล์ PDF')}
                    </DialogDescription>
                    {pdf?.inlineUrl && (
                        <iframe
                            src={pdf.inlineUrl}
                            title={pdf.name}
                            className="w-full flex-1 rounded border"
                        />
                    )}
                    {pdf && (
                        <Button variant="outline" asChild className="self-end">
                            <a href={pdf.downloadUrl}>
                                <Download /> {t('ดาวน์โหลด')}
                            </a>
                        </Button>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

function Lightbox({
    images,
    index,
    onIndex,
}: {
    images: AnnouncementAttachment[];
    index: number | null;
    onIndex: (i: number | null) => void;
}) {
    const { t } = useTranslation();
    const touchX = useRef<number | null>(null);
    const current = index !== null ? images[index] : null;
    const go = (step: number) =>
        index !== null &&
        onIndex((index + step + images.length) % images.length);

    useEffect(() => {
        if (index === null) {
            return;
        }

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') {
                onIndex((index + 1) % images.length);
            } else if (e.key === 'ArrowLeft') {
                onIndex((index - 1 + images.length) % images.length);
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [index, images.length, onIndex]);

    return (
        <Dialog
            open={current !== null}
            onOpenChange={(o) => !o && onIndex(null)}
        >
            <DialogContent
                className="max-w-[95vw] border-0 bg-black/95 p-2 text-white sm:max-w-5xl [&>button]:text-white"
                onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                    const start = touchX.current;
                    touchX.current = null;

                    if (start !== null) {
                        const dx = e.changedTouches[0].clientX - start;

                        if (Math.abs(dx) > 50) {
                            go(dx < 0 ? 1 : -1);
                        }
                    }
                }}
            >
                <DialogTitle className="sr-only">{current?.name}</DialogTitle>
                <DialogDescription className="sr-only">
                    {t(
                        'รูปที่ {{n}} จาก {{total}} — ใช้ปุ่มลูกศรซ้ายหรือขวาเพื่อเปลี่ยนรูป',
                        {
                            n: (index ?? 0) + 1,
                            total: images.length,
                        },
                    )}
                </DialogDescription>
                {current && (
                    <div className="relative flex items-center justify-center">
                        <img
                            src={current.inlineUrl ?? ''}
                            alt={current.name}
                            className="max-h-[85vh] w-auto rounded object-contain"
                        />
                        {images.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => go(-1)}
                                    aria-label={t('รูปก่อนหน้า')}
                                    className="absolute left-2 rounded-full bg-black/60 p-2 hover:bg-black/80"
                                >
                                    <ChevronLeft className="size-6" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => go(1)}
                                    aria-label={t('รูปถัดไป')}
                                    className="absolute right-2 rounded-full bg-black/60 p-2 hover:bg-black/80"
                                >
                                    <ChevronRight className="size-6" />
                                </button>
                                <span className="absolute bottom-2 rounded-full bg-black/60 px-3 py-1 text-xs">
                                    {(index ?? 0) + 1} / {images.length}
                                </span>
                            </>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
