import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarClock,
    CircleCheck,
    CircleDashed,
    Megaphone,
    Pencil,
    Pin,
    RotateCcw,
    TimerOff,
    Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { CategoryBadge } from '@/components/announcements/announcement-card';
import { TablePanel } from '@/components/table-panel';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import {
    destroy,
    edit,
    index,
    restore,
    store,
} from '@/routes/admin/announcements';
import type { AnnouncementCardData, Paginated } from '@/types/admin';

type Row = AnnouncementCardData & {
    status: string;
    audience: string;
    state: 'draft' | 'scheduled' | 'live' | 'expired';
    expiresAt: string | null;
    updatedBy: string | null;
    updatedAt: string | null;
    deletedAt: string | null;
};

const STATES: Record<
    Row['state'],
    { label: string; icon: LucideIcon; className: string }
> = {
    draft: {
        label: 'ร่าง',
        icon: CircleDashed,
        className: 'text-muted-foreground',
    },
    scheduled: {
        label: 'ตั้งเวลาเผยแพร่',
        icon: CalendarClock,
        className: 'text-sky-700',
    },
    live: {
        label: 'เผยแพร่อยู่',
        icon: CircleCheck,
        className: 'text-emerald-700',
    },
    expired: {
        label: 'หมดอายุ',
        icon: TimerOff,
        className: 'text-amber-700',
    },
};

const AUDIENCES: Record<string, string> = {
    all: 'ทุกคน',
    teacher: 'ครู',
    supervisor: 'ผู้บริหาร',
};

export default function AnnouncementsIndex({
    announcements,
    trashed,
    trashDays,
}: {
    announcements: Paginated<Row>;
    trashed: boolean;
    trashDays: number;
}) {
    const { t } = useTranslation();
    const [deleting, setDeleting] = useState<Row | null>(null);

    return (
        <>
            <Head title={t('ประกาศ')} />
            <PageHeader
                title={t('ประกาศ')}
                description={t(
                    'ประกาศจะแสดงบนแดชบอร์ดของครูและผู้บริหาร · ประกาศหมวด “ด่วน” จะแสดงเป็นแถบสีแดงด้านบนสุดจนกว่าจะหมดอายุ',
                )}
            />

            <TablePanel
                title={trashed ? t('ถังขยะ') : t('รายการประกาศ')}
                meta={[
                    t('{{n}} รายการ', { n: announcements.total }),
                    trashed && t('เก็บ {{n}} วัน', { n: trashDays }),
                ]}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link
                                href={index({
                                    query: trashed ? {} : { trashed: 1 },
                                })}
                            >
                                {trashed
                                    ? t('กลับไปรายการประกาศ')
                                    : t('ถังขยะ (เก็บ {{n}} วัน)', {
                                          n: trashDays,
                                      })}
                            </Link>
                        </Button>
                        {!trashed && (
                            <Button onClick={() => router.post(store().url)}>
                                <Megaphone /> {t('สร้างประกาศ')}
                            </Button>
                        )}
                    </>
                }
                footer={<Pagination page={announcements} />}
            >
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('หัวเรื่อง')}</TableHead>
                            <TableHead>{t('หมวด · ผู้อ่าน')}</TableHead>
                            <TableHead>{t('สถานะ')}</TableHead>
                            <TableHead>{t('เผยแพร่ / หมดอายุ')}</TableHead>
                            <TableHead>{t('แก้ไขล่าสุด')}</TableHead>
                            <TableHead className="text-right">
                                {t('การทำงาน')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {announcements.data.map((a) => (
                            <TableRow key={a.id}>
                                <TableCell className="max-w-80">
                                    <span className="block font-semibold">
                                        {a.isPinned && (
                                            <Pin
                                                className="mr-1 inline size-3.5 text-primary"
                                                aria-label={t('ปักหมุด')}
                                            />
                                        )}
                                        {a.title}
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">
                                        {a.excerpt}
                                        {a.attachmentCount > 0 &&
                                            ' · ' +
                                                t('ไฟล์แนบ {{n}}', {
                                                    n: a.attachmentCount,
                                                })}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <CategoryBadge
                                        category={a.category}
                                        label={a.categoryLabel}
                                    />
                                    <span className="block text-xs text-muted-foreground">
                                        {t(AUDIENCES[a.audience] ?? a.audience)}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap',
                                            trashed
                                                ? 'text-muted-foreground'
                                                : STATES[a.state].className,
                                        )}
                                    >
                                        {(() => {
                                            const Icon = trashed
                                                ? Trash2
                                                : STATES[a.state].icon;

                                            return (
                                                <Icon
                                                    className="size-3.5"
                                                    aria-hidden
                                                />
                                            );
                                        })()}
                                        {trashed
                                            ? t('อยู่ในถังขยะ')
                                            : t(STATES[a.state].label)}
                                    </span>
                                </TableCell>
                                <TableCell className="text-xs whitespace-nowrap">
                                    <span className="block">
                                        {a.publishedAt
                                            ? formatThaiDateTime(a.publishedAt)
                                            : '—'}
                                    </span>
                                    <span className="block text-muted-foreground">
                                        {a.expiresAt
                                            ? t('ถึง {{date}}', {
                                                  date: formatThaiDateTime(
                                                      a.expiresAt,
                                                  ),
                                              })
                                            : t('ไม่หมดอายุ')}
                                    </span>
                                </TableCell>
                                <TableCell className="text-xs">
                                    {formatThaiDateTime(a.updatedAt)}
                                    {a.updatedBy && (
                                        <span className="block text-muted-foreground">
                                            {a.updatedBy}
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="flex justify-end gap-1">
                                        {trashed ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    router.post(
                                                        restore(a.id).url,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <RotateCcw /> {t('กู้คืน')}
                                            </Button>
                                        ) : (
                                            <>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    asChild
                                                >
                                                    <Link
                                                        href={edit(a.id)}
                                                        aria-label={t(
                                                            'แก้ไข {{title}}',
                                                            { title: a.title },
                                                        )}
                                                    >
                                                        <Pencil />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setDeleting(a)
                                                    }
                                                    aria-label={t(
                                                        'ลบ {{title}}',
                                                        { title: a.title },
                                                    )}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {announcements.data.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {trashed
                                        ? t('ไม่มีรายการในถังขยะ')
                                        : t('ยังไม่มีประกาศ')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TablePanel>

            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={t('ลบประกาศ “{{title}}”?', {
                    title: deleting?.title ?? '',
                })}
                description={t(
                    'ประกาศจะถูกซ่อนทันทีและย้ายไปยังถังขยะ สามารถกู้คืนได้ภายใน {{n}} วัน',
                    { n: trashDays },
                )}
                confirmLabel={t('ย้ายไปถังขยะ')}
                destructive
                onConfirm={() => {
                    const target = deleting;
                    setDeleting(null);

                    if (target) {
                        router.delete(destroy(target.id).url, {
                            preserveScroll: true,
                        });
                    }
                }}
            />
        </>
    );
}
