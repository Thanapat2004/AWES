import {
    ChevronLeft,
    ChevronRight,
    Download,
    ExternalLink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import type { Evidence } from '@/types/evaluation';
import EvidenceController from '@/actions/App/Http/Controllers/Teacher/EvidenceController';

const kind = (name: string) =>
    /\.pdf$/i.test(name)
        ? 'pdf'
        : /\.(jpe?g|png)$/i.test(name)
          ? 'image'
          : 'other';

type Props = {
    files: Evidence[];
    evaluationId: number;
    /** index of the open file, null = closed */
    index: number | null;
    onIndexChange: (index: number | null) => void;
};

/**
 * Evidence viewer beside the form: PDF / image inline (large), others as download.
 * ‹ › (or ← → keys) move between the files of the same item.
 */
export function EvidencePreview({
    files,
    evaluationId,
    index,
    onIndexChange,
}: Props) {
    const { t } = useTranslation();
    const file = index !== null ? files[index] : undefined;
    const fileName = file?.path.split('/').pop() ?? '';
    const url = file
        ? EvidenceController.show({ evaluation: evaluationId, file: fileName })
              .url
        : '';
    const type = file ? kind(file.name) : 'other';
    const hasMany = files.length > 1;
    const go = (step: number) =>
        index !== null &&
        onIndexChange((index + step + files.length) % files.length);

    return (
        <Sheet
            open={file !== undefined}
            onOpenChange={(open) => !open && onIndexChange(null)}
        >
            <SheetContent
                side="right"
                className="force-light flex w-full flex-col gap-0 p-0 sm:max-w-4xl"
                onKeyDown={(e) => {
                    if (!hasMany) return;
                    if (e.key === 'ArrowRight') go(1);
                    if (e.key === 'ArrowLeft') go(-1);
                }}
            >
                <SheetHeader className="border-b p-4">
                    <SheetTitle className="truncate pr-8">
                        {file?.name}
                    </SheetTitle>
                    <SheetDescription className="flex flex-wrap items-center gap-4">
                        {hasMany && index !== null && (
                            <span className="text-foreground">
                                {t('ไฟล์ {{n}} จาก {{total}}', {
                                    n: index + 1,
                                    total: files.length,
                                })}
                            </span>
                        )}
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                            <ExternalLink className="size-4" />{' '}
                            {t('เปิดในแท็บใหม่ (ขนาดเต็ม)')}
                        </a>
                        <a
                            href={url}
                            download={file?.name}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                            <Download className="size-4" /> {t('ดาวน์โหลด')}
                        </a>
                    </SheetDescription>
                </SheetHeader>
                <div className="relative min-h-0 flex-1 bg-neutral-100">
                    {type === 'pdf' && (
                        <iframe
                            src={url}
                            title={file?.name}
                            className="size-full"
                        />
                    )}
                    {type === 'image' && (
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex size-full items-center justify-center p-4"
                        >
                            <img
                                src={url}
                                alt={file?.name}
                                className="max-h-full max-w-full object-contain shadow"
                            />
                        </a>
                    )}
                    {type === 'other' && (
                        <p className="p-6 text-sm text-muted-foreground">
                            {t('ไฟล์ชนิดนี้เปิดดูในหน้าไม่ได้ กรุณากด "ดาวน์โหลด"')}
                        </p>
                    )}
                    {hasMany && (
                        <>
                            <button
                                type="button"
                                onClick={() => go(-1)}
                                aria-label={t('ไฟล์ก่อนหน้า')}
                                className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
                            >
                                <ChevronLeft className="size-6" />
                            </button>
                            <button
                                type="button"
                                onClick={() => go(1)}
                                aria-label={t('ไฟล์ถัดไป')}
                                className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
                            >
                                <ChevronRight className="size-6" />
                            </button>
                        </>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
