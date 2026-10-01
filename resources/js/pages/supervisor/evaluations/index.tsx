import { Head, Link, router } from '@inertiajs/react';
import { Check, Download, FileDown, Search } from 'lucide-react';
import { useState } from 'react';
import SupervisorEvaluationController from '@/actions/App/Http/Controllers/Supervisor/EvaluationController';
import {
    downloadBatch,
    type ExportFormat,
} from '@/components/evaluation/export-download';
import { StatusBadge } from '@/components/teacher/status-badge';
import { exportBatch } from '@/routes/supervisor/evaluations';
import { PersonPhoto } from '@/components/person-photo';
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
    { key: 'draft', label: 'ครูกำลังทำ' },
    { key: 'all', label: 'ทั้งหมด' },
];

const ACK_STYLE: Record<Acknowledgement['state'], string> = {
    signed: 'bg-green-100 text-green-800',
    refused: 'bg-amber-100 text-amber-900',
    waiting: 'bg-blue-50 text-blue-800',
    na: 'text-muted-foreground',
};

const selectClass = 'h-11 rounded-lg border bg-card px-3 text-sm';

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

    return (
        <>
            <Head title={t('แบบประเมินครู')} />
            <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div>
                    <h1 className="text-2xl font-semibold">
                        {t('แบบประเมินครู')}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            'กดที่รายการเพื่อเปิดแบบประเมิน · รายการที่รอนานที่สุดอยู่บนสุด (รอเกิน 7 วันมีแถบสีแดง)',
                        )}
                    </p>
                </div>
                <a
                    href={
                        SupervisorEvaluationController.exportCsv({
                            query: query({}),
                        }).url
                    }
                    className="inline-flex items-center gap-2 self-start rounded-lg border border-primary px-4 py-2 text-sm text-primary hover:bg-primary/10"
                >
                    <Download className="size-4" /> {t('ส่งออก CSV')}
                </a>
            </div>

            <div
                role="tablist"
                aria-label={t('สถานะ')}
                className="mb-4 flex gap-1 overflow-x-auto rounded-xl border bg-muted p-1"
            >
                {TABS.map((tab) => {
                    const active = (filters.status ?? 'all') === tab.key;

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => apply({ status: tab.key })}
                            className={cn(
                                'flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 font-medium whitespace-nowrap',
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

            <div className="mb-4 flex flex-wrap gap-2">
                <select
                    aria-label={t('รอบการประเมิน')}
                    value={filters.period ?? ''}
                    onChange={(e) => apply({ period: Number(e.target.value) })}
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
                        apply({ department: e.target.value || null })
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
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        apply({ search: search || null });
                    }}
                    className="flex"
                >
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('ค้นหาชื่อครู')}
                        aria-label={t('ค้นหาชื่อครู')}
                        className="h-11 rounded-l-lg border bg-card px-3 text-sm"
                    />
                    <button
                        type="submit"
                        aria-label={t('ค้นหา')}
                        className="rounded-r-lg border border-l-0 bg-card px-3"
                    >
                        <Search className="size-4" />
                    </button>
                </form>
            </div>

            {evaluations.data.length === 0 ? (
                <p className="rounded-xl border bg-card px-6 py-16 text-center text-muted-foreground">
                    {filters.status === 'submitted'
                        ? t('ไม่มีแบบประเมินที่รอการประเมิน')
                        : t('ไม่พบแบบประเมินตามตัวกรองนี้')}
                </p>
            ) : (
                <>
                    {reviewedIds.length > 0 && (
                        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    className="size-4 accent-primary"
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
                            <span className="text-muted-foreground">
                                {t('เลือกแล้ว {{n}} รายการ · ครั้งละไม่เกิน 20', {
                                    n: selected.length,
                                })}
                            </span>
                            <select
                                aria-label={t('รูปแบบไฟล์')}
                                value={format}
                                onChange={(e) =>
                                    setFormat(e.target.value as ExportFormat)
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
                                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground disabled:opacity-50"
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
                    <ul className="space-y-3">
                        {evaluations.data.map((row) => (
                            <EvaluationRow
                                key={row.id}
                                row={row}
                                canEvaluate={canEvaluate}
                                selectable={reviewedIds.length > 0}
                                checked={selected.includes(row.id)}
                                onToggle={() => toggle(row.id)}
                            />
                        ))}
                    </ul>
                </>
            )}

            {evaluations.last_page > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">
                        {t('แสดง {{from}}–{{to}} จาก {{total}} รายการ', {
                            from: evaluations.from,
                            to: evaluations.to,
                            total: evaluations.total,
                        })}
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
            )}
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

    return (
        <li className="flex items-center gap-3">
            {selectable && (
                <span className="w-5 shrink-0">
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
                </span>
            )}
            <Link
                href={SupervisorEvaluationController.show(row.id)}
                className={cn(
                    'grid min-w-0 flex-1 items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_auto]',
                    late && 'border-l-4 border-l-destructive',
                )}
            >
                <div className="flex min-w-0 items-center gap-3">
                    <PersonPhoto
                        src={row.avatarUrl}
                        name={row.teacherName}
                        firstName={row.firstName}
                        size={48}
                    />
                    <div className="min-w-0">
                        <p className="truncate font-semibold">
                            {row.teacherName}
                        </p>
                        <p className="truncate text-sm text-muted-foreground">
                            {[row.department, row.academicStanding]
                                .filter(Boolean)
                                .map((value) => t(value as string))
                                .join(' · ') || '—'}
                        </p>
                    </div>
                </div>

                <div className="space-y-1">
                    <StatusBadge status={row.status} />
                    <p
                        className={cn(
                            'text-sm',
                            late
                                ? 'font-semibold text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {row.waitingDays !== null
                            ? row.waitingDays === 0
                                ? t('รอมาตั้งแต่วันนี้')
                                : t('รอมา {{n}} วัน', { n: row.waitingDays })
                            : row.submittedAt
                              ? t('ส่งเมื่อ {{date}}', {
                                    date: formatThaiDate(
                                        row.submittedAt.slice(0, 10),
                                    ),
                                })
                              : t('ยังไม่ส่ง')}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 text-sm">
                    <span className="text-muted-foreground">
                        {t('คะแนนตนเอง')}
                    </span>
                    <span className="text-muted-foreground">
                        {t('ผู้บังคับบัญชา')}
                    </span>
                    <b className="text-lg tabular-nums">
                        {row.selfScore ?? '—'}
                    </b>
                    <b className="text-lg text-primary tabular-nums">
                        {row.supervisorScore ?? '—'}
                        {row.resultLevel && (
                            <span className="ml-1 text-xs font-medium">
                                ({t(row.resultLevel)})
                            </span>
                        )}
                    </b>
                    <span
                        className={cn(
                            'col-span-2 mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                            ACK_STYLE[ack.state],
                        )}
                    >
                        {ack.state === 'signed' && (
                            <Check className="size-3.5" aria-hidden />
                        )}
                        {t('การรับทราบผล:')} {ack.label}
                        {ack.date && ` ${formatThaiDate(ack.date)}`}
                        {ack.witness && ' · '}
                        {ack.witness &&
                            t('พยาน {{name}}', { name: ack.witness })}
                    </span>
                </div>

                <span
                    className={cn(
                        'justify-self-start rounded-lg px-5 py-2.5 text-center font-medium whitespace-nowrap md:justify-self-end',
                        toReview
                            ? 'bg-primary text-primary-foreground'
                            : 'border text-muted-foreground',
                    )}
                >
                    {toReview ? t('ประเมิน →') : t('ดูรายละเอียด')}
                </span>
            </Link>
        </li>
    );
}
