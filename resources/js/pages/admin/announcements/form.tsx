import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CircleCheck,
    CircleDashed,
    Eye,
    Save,
    Send,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AttachmentUploader } from '@/components/admin/attachment-uploader';
import { MarkdownEditor } from '@/components/admin/markdown-editor';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import { AnnouncementBody } from '@/components/announcements/announcement-body';
import { AnnouncementCard } from '@/components/announcements/announcement-card';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { toLocalInput } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { index, update } from '@/routes/admin/announcements';
import type { AnnouncementDetail } from '@/types/admin';

type Props = {
    announcement: AnnouncementDetail & {
        status: 'draft' | 'published';
        audience: 'all' | 'teacher' | 'supervisor';
        publishedAt: string | null;
        expiresAt: string | null;
        isNew: boolean;
    };
    categories: { value: AnnouncementDetail['category']; label: string }[];
    limits: { maxFiles: number; maxTotalMb: number; accept: string };
};

export default function AnnouncementForm({
    announcement,
    categories,
    limits,
}: Props) {
    const { t } = useTranslation();
    const [preview, setPreview] = useState(false);
    const [attachments, setAttachments] = useState(announcement.attachments);
    const form = useForm({
        title: announcement.title,
        body: announcement.body,
        category: announcement.category,
        audience: announcement.audience,
        is_pinned: announcement.isPinned,
        status: announcement.status,
        published_at: toLocalInput(announcement.publishedAt),
        expires_at: toLocalInput(announcement.expiresAt),
    });
    const { data, setData, errors, processing } = form;

    /** Save with an explicit status — "เผยแพร่" or "บันทึกเป็นร่าง" (a draft is never shown to teachers). */
    const save = (status: 'draft' | 'published') => {
        form.transform((d) => ({ ...d, status }));
        form.put(update(announcement.id).url);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        save(data.status === 'published' ? 'published' : 'draft');
    };

    const previewData: AnnouncementDetail = {
        ...announcement,
        title: data.title,
        body: data.body,
        category: data.category,
        categoryLabel:
            categories.find((c) => c.value === data.category)?.label ?? '',
        isPinned: data.is_pinned,
        publishedAt: data.published_at
            ? new Date(`${data.published_at}:00+07:00`).toISOString()
            : new Date().toISOString(),
        excerpt: data.body
            .replace(/<[^>]*>/g, ' ')
            .replace(/[#>*_`[\]()!-]+/g, ' ')
            .slice(0, 160),
        attachments,
        attachmentCount: attachments.length,
        coverUrl: attachments.find((a) => a.isCover)?.thumbUrl ?? null,
    };

    return (
        <>
            <Head
                title={announcement.isNew ? t('สร้างประกาศ') : t('แก้ไขประกาศ')}
            />
            <PageHeader
                title={announcement.isNew ? t('สร้างประกาศ') : t('แก้ไขประกาศ')}
                description={t('เนื้อหาเป็น Markdown · ไฟล์แนบบันทึกทันทีที่อัปโหลด')}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                <ArrowLeft /> {t('รายการประกาศ')}
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setPreview(true)}
                        >
                            <Eye /> {t('ดูแบบที่ครูเห็น')}
                        </Button>
                    </>
                }
            />

            <form
                onSubmit={submit}
                className="grid max-w-6xl gap-6 xl:grid-cols-[1fr_320px]"
            >
                <div className="space-y-6">
                    <Section title={t('เนื้อหา')}>
                        <Field label={t('หัวเรื่อง')} error={errors.title}>
                            <Input
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                maxLength={200}
                                required
                            />
                        </Field>
                        <Field label={t('เนื้อหา')} error={errors.body}>
                            <MarkdownEditor
                                value={data.body}
                                onChange={(v) => setData('body', v)}
                                invalid={!!errors.body}
                            />
                        </Field>
                    </Section>
                    <Section title={t('ไฟล์แนบ')}>
                        <AttachmentUploader
                            announcementId={announcement.id}
                            initial={announcement.attachments}
                            limits={limits}
                            onChange={setAttachments}
                        />
                    </Section>
                </div>

                <div className="space-y-6">
                    <Section title={t('การเผยแพร่')}>
                        <div
                            className={cn(
                                'flex items-start gap-2 rounded-lg px-3 py-2 text-sm font-medium',
                                announcement.status === 'published'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-amber-400 text-amber-950',
                            )}
                        >
                            {announcement.status === 'published' ? (
                                <CircleCheck className="mt-0.5 size-4 shrink-0" />
                            ) : (
                                <CircleDashed className="mt-0.5 size-4 shrink-0" />
                            )}
                            {announcement.status === 'published'
                                ? t(
                                      'เผยแพร่อยู่ — ประกาศนี้แสดงต่อครู (ตามกลุ่มผู้อ่านและวันเวลาที่กำหนด)',
                                  )
                                : t(
                                      'ร่าง — ยังไม่แสดงให้ครูเห็น คลิก “เผยแพร่” เมื่อพร้อม',
                                  )}
                        </div>
                        <InputError message={errors.status} />
                        <Field label={t('หมวด')} error={errors.category}>
                            <select
                                className={cn(selectClass, 'w-full')}
                                value={data.category}
                                onChange={(e) =>
                                    setData(
                                        'category',
                                        e.target.value as typeof data.category,
                                    )
                                }
                            >
                                {categories.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label={t('กลุ่มผู้อ่าน')} error={errors.audience}>
                            <select
                                className={cn(selectClass, 'w-full')}
                                value={data.audience}
                                onChange={(e) =>
                                    setData(
                                        'audience',
                                        e.target.value as typeof data.audience,
                                    )
                                }
                            >
                                <option value="all">{t('ทุกคน')}</option>
                                <option value="teacher">{t('ครูเท่านั้น')}</option>
                                <option value="supervisor">
                                    {t('ผู้บริหารเท่านั้น')}
                                </option>
                            </select>
                        </Field>
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={data.is_pinned}
                                onCheckedChange={(v) =>
                                    setData('is_pinned', v === true)
                                }
                            />
                            {t('ปักหมุดไว้บนสุด')}
                        </label>
                        <Field
                            label={t('วันเวลาเผยแพร่')}
                            error={errors.published_at}
                            hint={t(
                                'เว้นว่าง = เผยแพร่ทันทีที่บันทึกเป็น “เผยแพร่” · สามารถกำหนดล่วงหน้าได้',
                            )}
                        >
                            <Input
                                type="datetime-local"
                                value={data.published_at}
                                onChange={(e) =>
                                    setData('published_at', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label={t('วันหมดอายุ')}
                            error={errors.expires_at}
                            hint={t(
                                'เมื่อพ้นเวลานี้ ประกาศจะไม่แสดงต่อครู · เว้นว่าง = ไม่มีวันหมดอายุ',
                            )}
                        >
                            <Input
                                type="datetime-local"
                                value={data.expires_at}
                                onChange={(e) =>
                                    setData('expires_at', e.target.value)
                                }
                            />
                        </Field>
                    </Section>
                    <div className="space-y-2">
                        <Button
                            type="button"
                            className="w-full"
                            disabled={processing}
                            onClick={() => save('published')}
                        >
                            {processing ? <Spinner /> : <Send />}
                            {announcement.status === 'published'
                                ? t('บันทึกและเผยแพร่ต่อ')
                                : t('เผยแพร่')}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            disabled={processing}
                            onClick={() => save('draft')}
                        >
                            <Save />
                            {announcement.status === 'published'
                                ? t('ยกเลิกเผยแพร่ (กลับเป็นร่าง)')
                                : t('บันทึกเป็นร่าง')}
                        </Button>
                    </div>
                </div>
            </form>

            <Dialog open={preview} onOpenChange={setPreview}>
                <DialogContent className="force-light max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogTitle>{t('ดูแบบที่ครูเห็น')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'การ์ดบนแดชบอร์ด และหน้ารายละเอียดประกาศ (ไฟล์แนบแสดงตามที่อัปโหลดแล้ว)',
                        )}
                    </DialogDescription>
                    <div className="max-w-sm">
                        <AnnouncementCard
                            announcement={previewData}
                            asLink={false}
                        />
                    </div>
                    <hr />
                    <AnnouncementBody announcement={previewData} />
                </DialogContent>
            </Dialog>
        </>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-4 rounded-xl border bg-card p-5">
            <h2 className="font-semibold">{title}</h2>
            {children}
        </section>
    );
}

function Field({
    label,
    error,
    hint,
    children,
}: {
    label: string;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
