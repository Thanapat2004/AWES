import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    ChevronLeft,
    ChevronRight,
    CircleHelp,
    ExternalLink,
    Megaphone,
    Pin,
    TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isImageOnly } from '@/components/announcements/announcement-body';
import {
    AnnouncementCard,
    CategoryBadge,
} from '@/components/announcements/announcement-card';
import { AttachmentGallery } from '@/components/announcements/attachment-gallery';
import { Markdown } from '@/components/announcements/markdown';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { index as contactIndex } from '@/routes/contact';
import type {
    DashboardAnnouncement,
    DashboardAnnouncements as Data,
} from '@/types/teacher-dashboard';

/**
 * Announcements on the dashboards, read in a dialog (docs/admin.md §6.3 + school request): red bars for live
 * `urgent` ones, a card list, and — with `autoOpen` — the dialog opens by itself for announcements this
 * browser has not seen yet (remembered per user in localStorage; an edited announcement counts as new).
 */
export function DashboardAnnouncements({
    data,
    autoOpen = false,
}: {
    data: Data;
    autoOpen?: boolean;
}) {
    const { t } = useTranslation();
    const userId = usePage().props.auth.user.id;
    const all = uniqueById([...data.urgent, ...data.latest]);
    const [list, setList] = useState<DashboardAnnouncement[]>([]);
    const [index, setIndex] = useState(0);
    // what this browser has acknowledged — read after mount (localStorage), drives the "ใหม่" chips
    const [seen, setSeen] = useState<Record<number, number | null> | null>(
        null,
    );
    const isNew = (a: DashboardAnnouncement) =>
        seen !== null && seen[a.id] !== a.version;

    useEffect(() => {
        const stored = readSeen(userId);
        setSeen(stored);

        if (!autoOpen) {
            return;
        }

        const unseen = all.filter((a) => stored[a.id] !== a.version);

        if (unseen.length > 0) {
            setList(unseen);
            setIndex(0);
        }
        // only once per page load
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const open = (a: DashboardAnnouncement) => {
        setList([a]);
        setIndex(0);
    };

    const [dontShow, setDontShow] = useState(false);

    /** "รับทราบ" or a ticked "ไม่ต้องแสดงอีก" remembers it; closing with × shows it again next visit. */
    const close = (acknowledged: boolean) => {
        if (acknowledged || dontShow) {
            markSeen(userId, list);
            setSeen(readSeen(userId));
        }

        setList([]);
        setDontShow(false);
    };

    const current = list[index];

    return (
        <>
            {data.urgent.length > 0 && (
                <div className="mb-6 space-y-2">
                    {data.urgent.map((a) => (
                        <button
                            key={a.id}
                            type="button"
                            onClick={() => open(a)}
                            className="flex w-full items-center gap-3 rounded-xl border-2 border-red-500 bg-red-50 px-4 py-3 text-left text-red-950 hover:bg-red-100"
                        >
                            <TriangleAlert className="size-5 shrink-0 text-red-600" />
                            <span className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-red-700">
                                    {t('ประกาศด่วน')}
                                </span>
                                <span className="block truncate font-semibold">
                                    {a.title}
                                </span>
                            </span>
                            <span className="shrink-0 text-sm font-medium underline">
                                {t('อ่านรายละเอียด')}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {data.latest.length > 0 && (
                <section className="mb-8 rounded-xl border bg-card p-5">
                    <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                        <Megaphone className="size-5 text-primary" />{' '}
                        {t('ประกาศ')}
                    </h2>
                    <div className="grid gap-3 md:grid-cols-3">
                        {data.latest.slice(0, 3).map((a) => (
                            <button
                                key={a.id}
                                type="button"
                                onClick={() => open(a)}
                                className="h-full text-left"
                            >
                                <AnnouncementCard
                                    announcement={a}
                                    compact
                                    asLink={false}
                                    isNew={isNew(a)}
                                />
                            </button>
                        ))}
                    </div>
                </section>
            )}

            <Dialog
                open={current !== undefined}
                onOpenChange={(o) => !o && close(false)}
            >
                <DialogContent className="force-light flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                    {current && (
                        <AnnouncementDialogBody
                            announcement={current}
                            position={
                                list.length > 1
                                    ? { index, total: list.length }
                                    : null
                            }
                        />
                    )}

                    <div className="flex flex-col gap-4 border-t bg-card px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <label className="flex items-center gap-2.5 text-sm text-muted-foreground">
                            <Checkbox
                                checked={dontShow}
                                onCheckedChange={(v) => setDontShow(v === true)}
                            />
                            {t('ไม่ต้องแสดงอีก')}
                        </label>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            {list.length > 1 && index > 0 && (
                                <Button
                                    variant="outline"
                                    onClick={() => setIndex(index - 1)}
                                >
                                    <ChevronLeft /> {t('ก่อนหน้า')}
                                </Button>
                            )}
                            {current && !isImageOnly(current) && (
                                <Button variant="outline" asChild>
                                    <Link
                                        href={current.url}
                                        onClick={() => close(true)}
                                    >
                                        {t('เปิดหน้าประกาศ')} <ExternalLink />
                                    </Link>
                                </Button>
                            )}
                            {index < list.length - 1 ? (
                                <Button
                                    size="lg"
                                    onClick={() => setIndex(index + 1)}
                                >
                                    {t('ถัดไป')} <ChevronRight />
                                </Button>
                            ) : (
                                <Button size="lg" onClick={() => close(true)}>
                                    <Check /> {t('รับทราบ')}
                                </Button>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Pop-up layout (school request, after the "Welcome" style): icon + big title, category and date,
 * the text, a grey "มีข้อสงสัย?" help box. A picture-only announcement shows just the picture at full size.
 */
function AnnouncementDialogBody({
    announcement: a,
    position,
}: {
    announcement: DashboardAnnouncement;
    position: { index: number; total: number } | null;
}) {
    const { t } = useTranslation();
    const role = usePage().props.auth.role;
    const urgent = a.category === 'urgent';
    const Icon = urgent ? TriangleAlert : Megaphone;

    if (isImageOnly(a)) {
        return (
            <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-12 sm:p-6 sm:pt-12">
                <DialogTitle className="sr-only">{a.title}</DialogTitle>
                <DialogDescription className="sr-only">
                    {t('ประกาศจากโรงเรียน')}
                </DialogDescription>
                <AttachmentGallery attachments={a.attachments} full />
            </div>
        );
    }

    return (
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-8 pb-6 sm:px-8">
            <div className="flex items-start gap-4 pr-6">
                <span
                    className={cn(
                        'flex size-12 shrink-0 items-center justify-center rounded-2xl',
                        urgent
                            ? 'bg-red-100 text-red-600'
                            : 'bg-primary/10 text-primary',
                    )}
                >
                    <Icon className="size-6" />
                </span>
                <div className="min-w-0">
                    <DialogTitle className="text-2xl leading-snug font-bold text-balance">
                        {a.title}
                    </DialogTitle>
                    <DialogDescription asChild>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            <CategoryBadge
                                category={a.category}
                                label={a.categoryLabel}
                            />
                            {a.isPinned && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                                    <Pin className="size-3" /> {t('ปักหมุด')}
                                </span>
                            )}
                            <span>{formatThaiDateTime(a.publishedAt)}</span>
                            {position && (
                                <span className="text-xs">
                                    {t('ประกาศที่ {{n}} จาก {{total}}', {
                                        n: position.index + 1,
                                        total: position.total,
                                    })}
                                </span>
                            )}
                        </div>
                    </DialogDescription>
                </div>
            </div>

            <div className="mt-6 space-y-5">
                {a.body.trim() !== '' && (
                    <div className="text-[0.95rem] leading-relaxed text-foreground/85">
                        <Markdown>{a.body}</Markdown>
                    </div>
                )}
                <AttachmentGallery attachments={a.attachments} />
            </div>

            {role !== 'admin' && (
                <div className="mt-8 flex gap-4 rounded-xl bg-muted/70 p-5">
                    <CircleHelp className="mt-0.5 size-6 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                        <p className="font-semibold">
                            {t('มีข้อสงสัยเกี่ยวกับประกาศนี้?')}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t(
                                'หากมีคำถามหรือพบปัญหาในการดำเนินการตามประกาศ สามารถส่งข้อความถึงผู้ดูแลระบบได้โดยตรง',
                            )}
                        </p>
                        <Link
                            href={contactIndex()}
                            prefetch={false}
                            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary"
                        >
                            {t('ติดต่อผู้ดูแลระบบ')}
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}

function uniqueById(items: DashboardAnnouncement[]): DashboardAnnouncement[] {
    return items.filter((a, i) => items.findIndex((b) => b.id === a.id) === i);
}

const storageKey = (userId: number) => `announcements-seen:${userId}`;

function readSeen(userId: number): Record<number, number | null> {
    try {
        return JSON.parse(
            window.localStorage.getItem(storageKey(userId)) ?? '{}',
        );
    } catch {
        return {};
    }
}

function markSeen(userId: number, items: DashboardAnnouncement[]): void {
    try {
        const seen = readSeen(userId);
        items.forEach((a) => (seen[a.id] = a.version));
        window.localStorage.setItem(storageKey(userId), JSON.stringify(seen));
    } catch {
        // private mode / blocked storage: the dialog simply shows again next time
    }
}
