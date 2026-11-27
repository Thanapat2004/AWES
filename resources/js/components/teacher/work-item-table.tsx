import { Link } from '@inertiajs/react';
import { ChevronRight, Clock, FileCheck2, FileText } from 'lucide-react';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { TablePanel } from '@/components/table-panel';
import { STATUS, StatusBadge } from '@/components/teacher/status-badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import i18n from '@/i18n';
import { cn } from '@/lib/utils';
import { formatDue, parseDue } from '@/lib/thai-date';
import type { WorkItem } from '@/types/teacher-dashboard';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 10;

const SOURCE = {
    evaluation: {
        label: 'แบบประเมิน',
        icon: FileText,
        tile: 'border-primary/15 bg-primary/5 text-primary',
    },
    sar: {
        label: 'SAR',
        icon: FileCheck2,
        tile: 'border-amber-500 bg-amber-400 text-amber-950',
    },
};

/** "เหลือเวลา 14 วัน" / "สิ้นสุดเวลาส่งแบบประเมินออนไลน์" under the due date. */
function dueCaption(dueAt: string | null, hasTime: boolean): string | null {
    if (!dueAt) {
        return null;
    }

    const ms = parseDue(dueAt, hasTime).getTime() - Date.now();

    if (ms <= 0) {
        return i18n.t('สิ้นสุดเวลาส่งแบบประเมินออนไลน์');
    }

    const days = Math.floor(ms / 86_400_000);

    return days >= 1
        ? i18n.t('เหลือเวลา {{n}} วัน', { n: days })
        : i18n.t('เหลือเวลา {{n}} ชั่วโมง', {
              n: Math.max(1, Math.floor(ms / 3_600_000)),
          });
}

type Props = {
    items: WorkItem[];
    emptyText: string;
    /**
     * When given, the list renders as a TablePanel: title + meta line, the search as the
     * panel search, `toolbar` (the ต้องดำเนินการ / ส่งแล้ว / ประวัติ tabs) and the pager as the footer.
     */
    title?: string;
    meta?: ComponentProps<typeof TablePanel>['meta'];
    search?: ComponentProps<typeof TablePanel>['search'];
    toolbar?: ReactNode;
};

export function WorkItemTable({
    items,
    emptyText,
    title,
    meta,
    search,
    toolbar,
}: Props) {
    const { t } = useTranslation();
    const [page, setPage] = useState(1);
    const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const current = Math.min(page, pageCount);
    const rows = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
    const from = items.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1;
    const to = Math.min(current * PAGE_SIZE, items.length);

    const empty = (
        <p className="px-6 py-16 text-center text-muted-foreground">
            {emptyText}
        </p>
    );

    const table = (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('หัวข้องาน')}</TableHead>
                    <TableHead>{t('แหล่งที่มา')}</TableHead>
                    <TableHead>{t('วันครบกำหนด')}</TableHead>
                    <TableHead>{t('สถานะ')}</TableHead>
                    <TableHead className="text-right">
                        {t('การจัดการ')}
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((item) => {
                    const due = formatDue(item.dueAt, item.dueHasTime);
                    const status = STATUS[item.status];
                    const caption = dueCaption(item.dueAt, item.dueHasTime);

                    return (
                        <TableRow key={item.key}>
                            <TableCell>
                                <div className="flex items-start gap-4">
                                    <span
                                        className={cn(
                                            'flex size-11 shrink-0 items-center justify-center rounded-xl border',
                                            SOURCE[item.type].tile,
                                        )}
                                        aria-hidden
                                    >
                                        <SourceIcon type={item.type} />
                                    </span>
                                    <div className="flex min-w-0 flex-col">
                                        <span className="text-base leading-snug font-semibold">
                                            {item.title}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {item.subtitle}
                                        </span>
                                        {item.note && (
                                            <span className="mt-1 text-sm font-medium text-destructive">
                                                {item.note}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <span
                                    className={cn(
                                        'inline-flex rounded-lg border bg-muted px-3 py-1 text-sm font-medium whitespace-nowrap text-secondary-foreground',
                                    )}
                                >
                                    {t(SOURCE[item.type].label)}
                                </span>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                                <span
                                    className={cn(
                                        'flex items-center gap-1.5',
                                        due.urgent &&
                                            'font-semibold text-destructive',
                                    )}
                                >
                                    {due.urgent && <Clock className="size-4" />}
                                    {due.text}
                                </span>
                                {caption && (
                                    <span className="text-sm text-muted-foreground">
                                        {caption}
                                    </span>
                                )}
                            </TableCell>
                            <TableCell>
                                <StatusBadge status={item.status} />
                            </TableCell>
                            <TableCell className="text-right">
                                {item.locked ? (
                                    <span
                                        role="button"
                                        aria-disabled="true"
                                        title={t(
                                            'หมดเวลาส่งแบบประเมิน — ติดต่อผู้ดูแลระบบเพื่อขอขยายเวลา',
                                        )}
                                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl bg-primary/35 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-primary-foreground"
                                    >
                                        {t(status.action)}
                                        <ChevronRight className="size-4" />
                                    </span>
                                ) : (
                                    item.actionUrl && (
                                        <Link
                                            href={item.actionUrl}
                                            method={item.actionMethod}
                                            as={
                                                item.actionMethod === 'post'
                                                    ? 'button'
                                                    : 'a'
                                            }
                                            className={cn(
                                                'inline-flex items-center gap-1 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition active:scale-95',
                                                status.primary
                                                    ? 'bg-primary text-primary-foreground shadow-sm hover:brightness-110'
                                                    : 'border bg-card text-foreground hover:bg-muted',
                                            )}
                                        >
                                            {t(status.action)}
                                            {status.primary && (
                                                <ChevronRight className="size-4" />
                                            )}
                                        </Link>
                                    )
                                )}
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );

    const pager = (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4">
            <span className="text-sm text-muted-foreground">
                {t('แสดง {{from}}–{{to}} จากทั้งหมด {{total}} รายการ', {
                    from,
                    to,
                    total: items.length,
                })}
            </span>
            {
                <div className="flex gap-1.5">
                    <PageButton
                        disabled={current === 1}
                        onClick={() => setPage(current - 1)}
                        label={t('หน้าก่อนหน้า')}
                        wide
                    >
                        {t('ย้อนกลับ')}
                    </PageButton>
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map(
                        (n) => (
                            <PageButton
                                key={n}
                                active={n === current}
                                onClick={() => setPage(n)}
                                label={t('หน้า {{n}}', { n })}
                            >
                                {n}
                            </PageButton>
                        ),
                    )}
                    <PageButton
                        disabled={current === pageCount}
                        onClick={() => setPage(current + 1)}
                        label={t('หน้าถัดไป')}
                        wide
                    >
                        {t('ถัดไป')}
                    </PageButton>
                </div>
            }
        </div>
    );

    if (title === undefined) {
        return items.length === 0 ? (
            empty
        ) : (
            <>
                {table}
                {pager}
            </>
        );
    }

    return (
        <TablePanel
            title={title}
            meta={meta}
            search={search}
            toolbar={toolbar}
            footer={items.length > 0 ? pager : undefined}
        >
            {items.length === 0 ? empty : table}
        </TablePanel>
    );
}

function PageButton({
    active = false,
    disabled = false,
    wide = false,
    onClick,
    label,
    children,
}: {
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    label: string;
    wide?: boolean;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors disabled:opacity-40',
                wide ? 'px-4' : 'w-9',
                active
                    ? 'bg-primary text-primary-foreground'
                    : 'border bg-card hover:bg-muted',
            )}
        >
            {children}
        </button>
    );
}

function SourceIcon({ type }: { type: WorkItem['type'] }) {
    const Icon = SOURCE[type].icon;

    return <Icon className="size-5" />;
}
