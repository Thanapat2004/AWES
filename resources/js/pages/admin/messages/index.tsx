import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { RoleBadge } from '@/components/admin/role-badge';
import { MessageStatus } from '@/components/contact/message-status';
import { firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import { TablePanel } from '@/components/table-panel';
import type { ContactMessage } from '@/components/contact/message-status';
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
import { index, show } from '@/routes/admin/messages';
import type { Paginated } from '@/types/admin';

type Row = ContactMessage & {
    sender: string | null;
    senderRole: string | null;
    senderAvatar: string | null;
};

type Props = {
    messages: Paginated<Row>;
    filters: { status: string | null; search: string };
    counts: Record<string, number>;
    statuses: Record<string, string>;
};

/** ข้อความจากผู้ใช้ — inbox of ติดต่อผู้ดูแลระบบ messages, open ones first (docs/admin.md §14). */
export default function MessagesIndex({
    messages,
    filters,
    counts,
    statuses,
}: Props) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search);
    const go = (query: Record<string, string | null>) =>
        router.get(
            index().url,
            Object.fromEntries(
                Object.entries({ ...filters, ...query }).filter(
                    ([, v]) => v !== null && v !== '',
                ),
            ),
            { preserveState: true, preserveScroll: true },
        );
    const tabs: [string | null, string][] = [
        [null, t('ทั้งหมด')],
        ...Object.entries(statuses),
    ];

    return (
        <>
            <Head title={t('ข้อความจากผู้ใช้')} />
            <PageHeader
                title={t('ข้อความจากผู้ใช้')}
                description={t(
                    'ข้อความที่ครูและผู้บริหารส่งจากเมนู “ติดต่อผู้ดูแลระบบ” — เมื่อเปิดอ่านและตอบกลับแล้ว ผู้ส่งจะเห็นคำตอบในระบบ',
                )}
            />

            <TablePanel
                title={t('กล่องข้อความ')}
                meta={[
                    t('ทั้งหมด {{n}} ข้อความ', { n: counts.all ?? 0 }),
                    (counts.new ?? 0) > 0 &&
                        t('ข้อความใหม่ {{n}} รายการ', { n: counts.new }),
                ]}
                search={{
                    value: search,
                    onChange: setSearch,
                    onSubmit: (value) => go({ search: value }),
                    placeholder: t('ค้นหาเรื่อง / ชื่อผู้ส่ง'),
                }}
                toolbar={
                    <div
                        role="tablist"
                        aria-label={t('สถานะ')}
                        className="flex flex-wrap gap-2"
                    >
                        {tabs.map(([key, label]) => (
                            <button
                                key={key ?? 'all'}
                                type="button"
                                role="tab"
                                aria-selected={filters.status === key}
                                onClick={() => go({ status: key })}
                                className={cn(
                                    'rounded-full border px-3 py-1 text-sm font-medium',
                                    filters.status === key
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'bg-card text-muted-foreground hover:bg-accent',
                                )}
                            >
                                {label}{' '}
                                <span className="opacity-70">
                                    {counts[key ?? 'all'] ?? 0}
                                </span>
                            </button>
                        ))}
                    </div>
                }
                footer={<Pagination page={messages} />}
            >
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('สถานะ')}</TableHead>
                            <TableHead>{t('เรื่อง')}</TableHead>
                            <TableHead>{t('ผู้ส่ง')}</TableHead>
                            <TableHead>{t('ได้รับเมื่อ')}</TableHead>
                            <TableHead>{t('ตอบล่าสุด')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {messages.data.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('ไม่พบข้อความ')}
                                </TableCell>
                            </TableRow>
                        )}
                        {messages.data.map((m) => (
                            <TableRow
                                key={m.id}
                                className={cn(
                                    m.status === 'new' && 'bg-sky-50/60',
                                )}
                            >
                                <TableCell>
                                    <MessageStatus
                                        status={m.status}
                                        label={m.statusLabel}
                                    />
                                </TableCell>
                                <TableCell className="max-w-md">
                                    <Link
                                        href={show(m.id)}
                                        className={cn(
                                            'block truncate text-primary hover:underline',
                                            m.status === 'new' &&
                                                'font-semibold',
                                        )}
                                    >
                                        {m.subject}
                                    </Link>
                                    <span className="block truncate text-xs text-muted-foreground">
                                        {m.categoryLabel} · {m.body}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <PersonPhoto
                                            src={m.senderAvatar}
                                            name={m.sender ?? '—'}
                                            firstName={firstNameOf(
                                                m.sender ?? '—',
                                            )}
                                            size={36}
                                        />
                                        <div className="min-w-0">
                                            <span className="block truncate">
                                                {m.sender ?? '—'}
                                            </span>
                                            <RoleBadge role={m.senderRole} />
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-sm whitespace-nowrap">
                                    {formatThaiDateTime(m.createdAt)}
                                </TableCell>
                                <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                                    {m.repliedAt
                                        ? formatThaiDateTime(m.repliedAt)
                                        : '—'}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TablePanel>
        </>
    );
}
