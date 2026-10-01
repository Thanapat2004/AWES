import { usePage } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Megaphone,
    TriangleAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnnouncementBody } from '@/components/announcements/announcement-body';
import { AnnouncementCard } from '@/components/announcements/announcement-card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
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

    useEffect(() => {
        if (!autoOpen) {
            return;
        }

        const seen = readSeen(userId);
        const unseen = all.filter((a) => seen[a.id] !== a.version);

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

    const close = () => {
        markSeen(userId, list);
        setList([]);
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
                                {t('อ่าน')}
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
                                className="text-left"
                            >
                                <AnnouncementCard
                                    announcement={a}
                                    compact
                                    asLink={false}
                                />
                            </button>
                        ))}
                    </div>
                </section>
            )}

            <Dialog
                open={current !== undefined}
                onOpenChange={(o) => !o && close()}
            >
                <DialogContent className="force-light flex max-h-[90vh] flex-col gap-4 sm:max-w-3xl">
                    <DialogTitle className="flex items-center gap-2 text-base text-primary">
                        <Megaphone className="size-5" />
                        {t('ประกาศจากโรงเรียน')}
                        {list.length > 1 && (
                            <span className="text-sm font-normal text-muted-foreground">
                                ({index + 1}/{list.length})
                            </span>
                        )}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {t('รายละเอียดประกาศ')}
                    </DialogDescription>
                    <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                        {current && <AnnouncementBody announcement={current} />}
                    </div>
                    <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
                        <span className="flex gap-2">
                            {list.length > 1 && (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={index === 0}
                                        onClick={() => setIndex(index - 1)}
                                    >
                                        <ChevronLeft /> {t('ก่อนหน้า')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={index === list.length - 1}
                                        onClick={() => setIndex(index + 1)}
                                    >
                                        {t('ถัดไป')} <ChevronRight />
                                    </Button>
                                </>
                            )}
                        </span>
                        <Button onClick={close}>{t('รับทราบ')}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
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
