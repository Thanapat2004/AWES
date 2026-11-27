import { Head, Link, router } from '@inertiajs/react';
import { Check, Download, FileDown } from 'lucide-react';
import { useState } from 'react';
import SupervisorEvaluationController from '@/actions/App/Http/Controllers/Supervisor/EvaluationController';
import {
    downloadBatch,
    type ExportFormat,
} from '@/components/evaluation/export-download';
import { StatusBadge } from '@/components/teacher/status-badge';
import { exportBatch } from '@/routes/supervisor/evaluations';
import { PersonPhoto } from '@/components/person-photo';
import { TablePanel } from '@/components/table-panel';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatThaiDate } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import type { WorkItemStatus } from '@/types/teacher-dashboard';
import { useTranslation } from 'react-i18next';

type Acknowledgement = {
    state: 'na' | 'signed' | 'refused' | 'waiting';
    label: string;
    date: string | null;
    witness: string | null;
};

type Row = {
    id: number;
    teacherName: string;
    firstName: string;
    avatarUrl: string | null;
    department: string | null;
    academicStanding: string | null;
    periodName: string;
    status: WorkItemStatus;
    submittedAt: string | null;
    waitingDays: number | null;
    selfScore: string | null;
    supervisorScore: string | null;
    resultLevel: string | null;
    acknowledgement: Acknowledgement;
};

type Paginated<T> = {
    data: T[];
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
};

type StatusKey = 'submitted' | 'returned' | 'reviewed' | 'draft' | 'all';

type Filters = {
    period: number | null;
    status: StatusKey | null;
    department: string | null;
    search: string | null;
};

type Props = {
    evaluations: Paginated<Row>;
    statusCounts: Record<StatusKey, number>;
    filters: Filters;
    periods: { id: number; name: string }[];
    departmentOptions: { slug: string; name: string }[];
    canEvaluate: boolean;
};

const TABS: { key: StatusKey; label: string }[] = [
    { key: 'submitted', label: 'รอประเมิน' },
    { key: 'returned', label: 'ส่งกลับแก้ไข' },
    { key: 'reviewed', label: 'ประเมินแล้ว' },
    { key: 'draft', label: 'ครูอยู่ระหว่างจัดทำ' },
    { key: 'all', label: 'ทั้งหมด' },
];

const ACK_STYLE: Record<Acknowledgement['state'], string> = {
    signed: 'text-green-700',
    refused: 'text-amber-700',
    waiting: 'text-blue-700',
    na: 'text-muted-foreground',
};

const selectClass =
    'h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/50';

/** แบบประเมินครู — the supervisor's work list (docs/supervisor.md §6.3). */
export default function ReviewIndex({
    evaluations,
    statusCounts,
    filters,
    periods,
    departmentOptions,
    canEvaluate,
}: Props) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    // Word export: only finalized evaluations can be picked
    const [selected, setSelected] = useState<number[]>([]);
    const [downloading, setDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const reviewedIds = evaluations.data
        .filter((row) => row.status === 'reviewed')
        .map((row) => row.id);
    const toggle = (id: number) =>
        setSelected((ids) =>
            ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
        );
    const [format, setFormat] = useState<ExportFormat>('pdf');
    const downloadSelected = async () => {
        setDownloading(true);
        setDownloadError(
            await downloadBatch(exportBatch().url, selected, format),
        );
        setDownloading(false);
    };

    const query = (next: Partial<Filters>) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(
                ([, v]) => v !== null && v !== '' && v !== undefined,
            ),
        ) as Record<string, string | number>;

    const apply = (next: Partial<Filters>) =>
        router.get(
            SupervisorEvaluationController.index({ query: query(next) }).url,
            {},
            { preserveState: true, replace: true },
        );

    const selectable = reviewedIds.length > 0;
    const currentPeriod = periods.find((p) => p.id === filters.period);

    return (
        <>
            <Head title={t('แบบประเมินครู')} />
            <div className="mb-6">
                <h1 className="page-title text-2xl font-semibold">
                    {t('แบบประเมินครู')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {t(
                        'คลิกที่รายการเพื่อเปิดแบบประเมิน · รายการที่รอนานที่สุดแสดงเป็นลำดับแรก (รายการที่รอเกิน 7 วันจะแสดงแถบสีแดง)',
                    )}
                </p>
            </div>

            <TablePanel
                title={t('รายการแบบประเมิน')}
                meta={[
                    currentPeriod?.name,
                    t('ทั้งหมด {{n}} รายการ', { n: evaluations.total }),
                    t('รอประเมิน {{n}}', { n: statusCounts.submitted }),
                ]}
                search={{
                    value: search,
                    onChange: setSearch,
                    onSubmit: (value) => apply({ search: value || null }),
                    placeholder: t('ค้นหาชื่อครู'),
                }}
                actions={
                    <a
                        href={
                            SupervisorEvaluationController.exportCsv({
                                query: query({}),
                            }).url
                        }
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-primary bg-card px-4 text-sm text-primary hover:bg-primary/10"
                    >
                        <Download className="size-4" /> {t('ส่งออก CSV')}
                    </a>
                }
                toolbar={
                    <div className="flex flex-col gap-3">
                        <div
                            role="tablist"
                            aria-label={t('สถานะ')}
                            className="flex gap-1 overflow-x-auto rounded-xl border bg-muted p-1"
                        >
                            {TABS.map((tab) => {
                                const active =
                                    (filters.status ?? 'all') === tab.key;

                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() =>
                                            apply({ status: tab.key })
                                        }
                                        className={cn(
                                            'flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap',
                                            active
                                                ? 'bg-card text-primary shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {t(tab.label)}
                                        <span
                                            className={cn(
                                                'rounded-full px-2 text-xs font-semibold',
                                                tab.key === 'submitted' &&
                                                    statusCounts.submitted > 0
                                                    ? 'bg-amber-400 text-amber-950'
                                                    : 'bg-card text-muted-foreground',
                                            )}
                                        >
                                            {statusCounts[tab.key]}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                aria-label={t('รอบการประเมิน')}
                                value={filters.period ?? ''}
                                onChange={(e) =>
                                    apply({ period: Number(e.target.value) })
                                }
                                className={selectClass}
                            >
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label={t('กลุ่มสาระ')}
                                value={filters.department ?? ''}
                                onChange={(e) =>
                                    apply({
                                        department: e.target.value || null,
                                    })
                                }
                                className={selectClass}
                            >
                                <option value="">{t('ทุกกลุ่มสาระ')}</option>
                                {departmentOptions.map((d) => (
                                    <option key={d.slug} value={d.slug}>
                                        {t(d.name)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                }
                footer={
                    evaluations.last_page > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm">
                            <span className="text-muted-foreground">
                                {t(
                                    'แสดง {{from}}–{{to}} จาก {{total}} รายการ',
                                    {
                                        from: evaluations.from,
                                        to: evaluations.to,
                                        total: evaluations.total,
                                    },
                                )}
                            </span>
                            <div className="flex gap-1">
                                {evaluations.links.map((link, i) => (
                                    <Link
                                        key={i}
                                        href={link.url ?? '#'}
                                        preserveState
                                        className={cn(
                                            'min-w-9 rounded-lg border bg-card px-3 py-1.5 text-center',
                                            link.active &&
                                                'bg-primary text-primary-foreground',
                                            !link.url &&
                                                'pointer-events-none opacity-40',
                                        )}
                                    >
                                        {link.label
                                            .replace('&laquo; Previous', '‹')
                                            .replace('Next &raquo;', '›')}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )
                }
            >
                {evaluations.data.length === 0 ? (
                    <p className="px-6 py-16 text-center text-muted-foreground">
                        {filters.status === 'submitted'
                            ? t('ไม่มีแบบประเมินที่รอการประเมิน')
                            : t('ไม่พบแบบประเมินตามตัวกรองนี้')}
                    </p>
                ) : (
                    <>
                        {selectable && (
                            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500 bg-amber-400 px-4 py-2.5 text-sm text-amber-950">
                                <label className="flex items-center gap-2 font-medium">
                                    <input
                                        type="checkbox"
                                        className="size-4 accent-foreground"
                                        checked={reviewedIds.every((id) =>
                                            selected.includes(id),
                                        )}
                                        onChange={(e) =>
                                            setSelected(
                                                e.target.checked
                                                    ? [
                                                          ...new Set([
                                                              ...selected,
                                                              ...reviewedIds,
                                                          ]),
                                                      ]
                                                    : selected.filter(
                                                          (id) =>
                                                              !reviewedIds.includes(
                                                                  id,
                                                              ),
                                                      ),
                                            )
                                        }
                                    />
                                    {t('เลือกที่ประเมินแล้วทั้งหมดในหน้านี้ ({{n}})', {
                                        n: reviewedIds.length,
                                    })}
                                </label>
                                <span className="text-amber-950">
                                    {t(
                                        'เลือกแล้ว {{n}} รายการ · เลือกได้ครั้งละไม่เกิน 20 รายการ',
                                        { n: selected.length },
                                    )}
                                </span>
                                <select
                                    aria-label={t('รูปแบบไฟล์')}
                                    value={format}
                                    onChange={(e) =>
                                        setFormat(
                                            e.target.value as ExportFormat,
                                        )
                                    }
                                    className="ml-auto h-9 rounded-lg border bg-card px-2 text-sm"
                                >
                                    <option value="pdf">PDF</option>
                                    <option value="docx">Word</option>
                                </select>
                                <button
                                    type="button"
                                    disabled={
                                        selected.length === 0 ||
                                        selected.length > 20 ||
                                        downloading
                                    }
                                    onClick={downloadSelected}
                                    className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 font-medium text-background hover:bg-black disabled:opacity-40"
                                >
                                    <FileDown className="size-4" />
                                    {downloading
                                        ? t('กำลังสร้างไฟล์…')
                                        : t('ดาวน์โหลดที่เลือก ({{n}})', {
                                              n: selected.length,
                                          })}
                                </button>
                                {downloadError && (
                                    <p className="w-full text-destructive">
                                        {downloadError}
                                    </p>
                                )}
                            </div>
                        )}
                        <Table className="min-w-[960px]">
                            <TableHeader>
                                <TableRow>
                                    {selectable && (
                                        <TableHead className="w-10 pr-0" />
                                    )}
                                    <TableHead>{t('ครู')}</TableHead>
                                    <TableHead>{t('สถานะ')}</TableHead>
                                    <TableHead className="text-right">
                                        {t('คะแนนตนเอง')}
                                    </TableHead>
                                    <TableHead className="text-right">
                                        {t('ผู้บังคับบัญชา')}
                                    </TableHead>
                                    <TableHead>{t('การรับทราบผล')}</TableHead>
                                    <TableHead className="text-right">
                                        {t('การจัดการ')}
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {evaluations.data.map((row) => (
                                    <EvaluationRow
                                        key={row.id}
                                        row={row}
                                        canEvaluate={canEvaluate}
                                        selectable={selectable}
                                        checked={selected.includes(row.id)}
                                        onToggle={() => toggle(row.id)}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </>
                )}
            </TablePanel>
        </>
    );
}

function EvaluationRow({
    row,
    canEvaluate,
    selectable,
    checked,
    onToggle,
}: {
    row: Row;
    canEvaluate: boolean;
    /** Show the Word-export checkbox column (some rows on the page are finalized) */
    selectable: boolean;
    checked: boolean;
    onToggle: () => void;
}) {
    const { t } = useTranslation();
    const toReview = canEvaluate && row.status === 'submitted';
    const late = row.waitingDays !== null && row.waitingDays >= 7;
    const ack = row.acknowledgement;

    const href = SupervisorEvaluationController.show(row.id).url;

    return (
        <TableRow
            onClick={(e) => {
                // the whole row opens the evaluation (as the old card did) — except the checkbox / links
                if (!(e.target as HTMLElement).closest('a, input, label')) {
                    router.visit(href);
                }
            }}
            className="cursor-pointer"
        >
            {selectable && (
                <TableCell
                    className={cn(
                        'w-10 pr-0',
                        late && 'shadow-[inset_4px_0_0_var(--destructive)]',
                    )}
                >
                    {row.status === 'reviewed' && (
                        <input
                            type="checkbox"
                            className="size-5 accent-primary"
                            checked={checked}
                            onChange={onToggle}
                            aria-label={t('เลือก {{name}} เพื่อดาวน์โหลด Word', {
                                name: row.teacherName,
                            })}
                        />
                    )}
                </TableCell>
            )}
            <TableCell
                className={cn(
                    !selectable &&
                        late &&
                        'shadow-[inset_4px_0_0_var(--destructive)]',
                )}
            >
                <Link
                    href={href}
                    className="flex min-w-0 items-center gap-3 hover:underline"
                >
                    <PersonPhoto
                        src={row.avatarUrl}
                        name={row.teacherName}
                        firstName={row.firstName}
                        size={40}
                    />
                    <span className="min-w-0">
                        <span className="block truncate font-semibold">
                            {row.teacherName}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                            {[row.department, row.academicStanding]
                                .filter(Boolean)
                                .map((value) => t(value as string))
                                .join(' · ') || '—'}
                        </span>
                    </span>
                </Link>
            </TableCell>
            <TableCell>
                <div className="space-y-1">
                    <StatusBadge status={row.status} />
                    <p
                        className={cn(
                            'text-xs',
                            late
                                ? 'font-semibold text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {row.waitingDays !== null
                            ? row.waitingDays === 0
                                ? t('รอการประเมินตั้งแต่วันนี้')
                                : t('รอการประเมิน {{n}} วัน', {
                                      n: row.waitingDays,
                                  })
                            : row.submittedAt
                              ? t('ส่งเมื่อ {{date}}', {
                                    date: formatThaiDate(
                                        row.submittedAt.slice(0, 10),
                                    ),
                                })
                              : t('ยังไม่ส่ง')}
                    </p>
                </div>
            </TableCell>
            <TableCell className="text-right">
                <b className="text-base tabular-nums">{row.selfScore ?? '—'}</b>
            </TableCell>
            <TableCell className="text-right">
                <b className="text-base whitespace-nowrap text-primary tabular-nums">
                    {row.supervisorScore ?? '—'}
                    {row.resultLevel && (
                        <span className="ml-1 text-xs font-medium">
                            ({t(row.resultLevel)})
                        </span>
                    )}
                </b>
            </TableCell>
            <TableCell>
                <span
                    className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        ACK_STYLE[ack.state],
                    )}
                >
                    {ack.state === 'signed' && (
                        <Check className="size-3.5" aria-hidden />
                    )}
                    {ack.label}
                    {ack.date && ` ${formatThaiDate(ack.date)}`}
                </span>
                {ack.witness && (
                    <span className="block text-xs text-muted-foreground">
                        {t('พยาน {{name}}', { name: ack.witness })}
                    </span>
                )}
            </TableCell>
            <TableCell className="text-right">
                <Link
                    href={href}
                    className={cn(
                        'inline-flex rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap',
                        toReview
                            ? 'bg-primary text-primary-foreground hover:brightness-110'
                            : 'border bg-card text-muted-foreground hover:bg-muted',
                    )}
                >
                    {toReview ? t('ประเมิน →') : t('ดูรายละเอียด')}
                </Link>
            </TableCell>
        </TableRow>
    );
}
