import { GripVertical, Star, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fileIcon, formatBytes } from '@/components/announcements/file-meta';
import { Button } from '@/components/ui/button';
import { xsrfToken } from '@/lib/csrf';
import { cn } from '@/lib/utils';
import {
    destroy as destroyRoute,
    order as orderRoute,
    store as storeRoute,
} from '@/routes/admin/announcements/attachments';
import type { AnnouncementAttachment } from '@/types/admin';

type Upload = { key: string; name: string; progress: number; error?: string };

const headers = () => ({
    Accept: 'application/json',
    'X-XSRF-TOKEN': xsrfToken(),
    'X-Requested-With': 'XMLHttpRequest',
});

/**
 * Drop or pick several files · a progress bar per file · drag to reorder · ★ = cover image · delete.
 * Files are uploaded straight away (the announcement already exists as a draft).
 */
export function AttachmentUploader({
    announcementId,
    initial,
    limits,
    onChange,
}: {
    announcementId: number;
    initial: AnnouncementAttachment[];
    limits: { maxFiles: number; maxTotalMb: number; accept: string };
    /** current list, for the "ดูแบบที่ครูเห็น" preview */
    onChange?: (items: AnnouncementAttachment[]) => void;
}) {
    const { t } = useTranslation();
    const [items, setItemsState] = useState(initial);
    const setItems = (
        next:
            | AnnouncementAttachment[]
            | ((list: AnnouncementAttachment[]) => AnnouncementAttachment[]),
    ) =>
        setItemsState((list) => {
            const value = typeof next === 'function' ? next(list) : next;
            onChange?.(value);

            return value;
        });
    const [uploads, setUploads] = useState<Upload[]>([]);
    const [dragging, setDragging] = useState(false);
    const [dragId, setDragId] = useState<number | null>(null);
    const input = useRef<HTMLInputElement>(null);

    const patchUpload = (key: string, patch: Partial<Upload>) =>
        setUploads((list) =>
            list.map((u) => (u.key === key ? { ...u, ...patch } : u)),
        );

    const uploadOne = (file: File) =>
        new Promise<void>((resolve) => {
            const key = `${file.name}-${file.size}-${Math.random()}`;
            setUploads((list) => [
                ...list,
                { key, name: file.name, progress: 0 },
            ]);
            const xhr = new XMLHttpRequest();
            xhr.open('POST', storeRoute(announcementId).url);
            Object.entries(headers()).forEach(([k, v]) =>
                xhr.setRequestHeader(k, v),
            );
            xhr.upload.onprogress = (e) =>
                e.lengthComputable &&
                patchUpload(key, {
                    progress: Math.round((e.loaded / e.total) * 100),
                });
            xhr.onload = () => {
                if (xhr.status === 201) {
                    setItems((list) => [
                        ...list,
                        JSON.parse(xhr.responseText) as AnnouncementAttachment,
                    ]);
                    setUploads((list) => list.filter((u) => u.key !== key));
                } else {
                    let message = t('อัปโหลดไม่สำเร็จ');

                    try {
                        const body = JSON.parse(xhr.responseText);
                        message =
                            body.errors?.file?.[0] ?? body.message ?? message;
                    } catch {
                        if (xhr.status === 413) {
                            message = t('ไฟล์ใหญ่เกินที่เซิร์ฟเวอร์รับได้');
                        }
                    }

                    patchUpload(key, { error: message, progress: 100 });
                }

                resolve();
            };
            xhr.onerror = () => {
                patchUpload(key, { error: t('เชื่อมต่อไม่ได้'), progress: 100 });
                resolve();
            };
            const body = new FormData();
            body.append('file', file);
            xhr.send(body);
        });

    const addFiles = async (files: FileList | null) => {
        for (const file of Array.from(files ?? [])) {
            await uploadOne(file); // one at a time keeps the per-announcement limits exact
        }
    };

    const saveOrder = async (
        next: AnnouncementAttachment[],
        coverId?: number,
    ) => {
        setItems(next);
        const response = await fetch(orderRoute(announcementId).url, {
            method: 'PATCH',
            headers: { ...headers(), 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ids: next.map((i) => i.id),
                cover_id: coverId ?? null,
            }),
        }).catch(() => null);

        if (response?.ok) {
            setItems((await response.json()) as AnnouncementAttachment[]);
        }
    };

    const remove = async (item: AnnouncementAttachment) => {
        const response = await fetch(
            destroyRoute({ announcement: announcementId, attachment: item.id })
                .url,
            {
                method: 'DELETE',
                headers: headers(),
            },
        ).catch(() => null);

        if (response?.ok) {
            setItems((list) => {
                const rest = list.filter((i) => i.id !== item.id);

                if (item.isCover) {
                    const firstImage = rest.find((i) => i.kind === 'image');

                    return rest.map((i) => ({
                        ...i,
                        isCover: i.id === firstImage?.id,
                    }));
                }

                return rest;
            });
        }
    };

    const onDropItem = (targetId: number) => {
        if (dragId === null || dragId === targetId) {
            return;
        }

        const next = [...items];
        const from = next.findIndex((i) => i.id === dragId);
        const to = next.findIndex((i) => i.id === targetId);
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        setDragId(null);
        void saveOrder(next);
    };

    const totalMb = items.reduce((sum, i) => sum + i.size, 0) / 1024 / 1024;

    return (
        <div className="space-y-3">
            <div
                onDragOver={(e) => {
                    if (e.dataTransfer.types.includes('Files')) {
                        e.preventDefault();
                        setDragging(true);
                    }
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    if (e.dataTransfer.files.length > 0) {
                        e.preventDefault();
                        setDragging(false);
                        void addFiles(e.dataTransfer.files);
                    }
                }}
                className={cn(
                    'flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm',
                    dragging ? 'border-primary bg-primary/5' : 'border-input',
                )}
            >
                <Upload className="size-6 text-muted-foreground" />
                <p>{t('ลากไฟล์มาวางที่นี่ หรือ')}</p>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => input.current?.click()}
                >
                    {t('เลือกไฟล์')}
                </Button>
                <p className="text-xs text-muted-foreground">
                    {t(
                        'รูปภาพ (ไม่เกิน 10 MB — ย่อเป็น WebP อัตโนมัติ) · PDF, Word, Excel, PowerPoint, ZIP (ไม่เกิน 20 MB) · ไม่เกิน {{files}} ไฟล์ / {{mb}} MB ต่อประกาศ (ใช้ไป {{used}} MB)',
                        {
                            files: limits.maxFiles,
                            mb: limits.maxTotalMb,
                            used: totalMb.toFixed(1),
                        },
                    )}
                </p>
                <input
                    ref={input}
                    type="file"
                    multiple
                    accept={limits.accept}
                    className="hidden"
                    onChange={(e) => {
                        void addFiles(e.target.files);
                        e.target.value = '';
                    }}
                />
            </div>

            {uploads.length > 0 && (
                <ul className="space-y-2">
                    {uploads.map((u) => (
                        <li
                            key={u.key}
                            className="rounded-lg border p-2 text-sm"
                        >
                            <div className="flex justify-between gap-2">
                                <span className="truncate">{u.name}</span>
                                {u.error ? (
                                    <button
                                        type="button"
                                        className="text-xs underline"
                                        onClick={() =>
                                            setUploads((l) =>
                                                l.filter(
                                                    (x) => x.key !== u.key,
                                                ),
                                            )
                                        }
                                    >
                                        {t('ปิด')}
                                    </button>
                                ) : (
                                    <span className="text-xs text-muted-foreground">
                                        {u.progress}%
                                    </span>
                                )}
                            </div>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                                <div
                                    className={cn(
                                        'h-full transition-all',
                                        u.error
                                            ? 'bg-destructive'
                                            : 'bg-primary',
                                    )}
                                    style={{ width: `${u.progress}%` }}
                                />
                            </div>
                            {u.error && (
                                <p className="mt-1 text-xs text-red-700">
                                    {u.error}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {items.length > 0 && (
                <ul className="divide-y rounded-lg border">
                    {items.map((item) => {
                        const Icon = fileIcon(item.name, item.kind);

                        return (
                            <li
                                key={item.id}
                                draggable
                                onDragStart={() => setDragId(item.id)}
                                onDragOver={(e) =>
                                    dragId !== null && e.preventDefault()
                                }
                                onDrop={() => onDropItem(item.id)}
                                className={cn(
                                    'flex items-center gap-3 px-2 py-2 text-sm',
                                    dragId === item.id && 'opacity-50',
                                )}
                            >
                                <GripVertical
                                    className="size-4 shrink-0 cursor-grab text-muted-foreground"
                                    aria-hidden
                                />
                                {item.thumbUrl ? (
                                    <img
                                        src={item.thumbUrl}
                                        alt=""
                                        className="size-10 shrink-0 rounded object-cover"
                                    />
                                ) : (
                                    <Icon className="size-10 shrink-0 p-2 text-muted-foreground" />
                                )}
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate">
                                        {item.name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatBytes(item.size)}
                                    </span>
                                </span>
                                {item.kind === 'image' && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={
                                            item.isCover ? 'secondary' : 'ghost'
                                        }
                                        onClick={() =>
                                            void saveOrder(items, item.id)
                                        }
                                        aria-pressed={item.isCover}
                                    >
                                        <Star
                                            className={cn(
                                                item.isCover && 'fill-current',
                                            )}
                                        />
                                        {item.isCover
                                            ? t('รูปปก')
                                            : t('ตั้งเป็นรูปปก')}
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => void remove(item)}
                                    aria-label={t('ลบ {{name}}', {
                                        name: item.name,
                                    })}
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
