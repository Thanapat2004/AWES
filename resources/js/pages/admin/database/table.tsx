import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    Check,
    Download,
    Pencil,
    Plus,
    Search,
    Trash2,
    TriangleAlert,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSecureAction } from '@/components/admin/confirm-password';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    exportMethod,
    index,
    table as tableRoute,
} from '@/routes/admin/database';
import {
    create as rowCreate,
    destroy as rowDestroy,
    edit as rowEdit,
} from '@/routes/admin/database/rows';
import type { DbCell, DbColumn, DbTableMeta, Paginated } from '@/types/admin';

type Filters = {
    search: string | null;
    column: string | null;
    op: 'eq' | 'contains' | 'null' | 'not_null' | null;
    value: string | null;
    sort: string | null;
    direction: 'asc' | 'desc' | null;
};

type Props = {
    table: DbTableMeta;
    columns: DbColumn[];
    rows: Paginated<Record<string, DbCell>>;
    filters: Filters;
};

export default function DatabaseTable({
    table,
    columns,
    rows,
    filters,
}: Props) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const [column, setColumn] = useState(filters.column ?? '');
    const [op, setOp] = useState(filters.op ?? 'eq');
    const [value, setValue] = useState(filters.value ?? '');
    const [full, setFull] = useState<{ column: string; text: string } | null>(
        null,
    );
    const [deleting, setDeleting] = useState<number | null>(null);
    const [confirmId, setConfirmId] = useState('');
    const secure = useSecureAction();
    const errors = usePage().props.errors as Record<string, string>;

    const query = (next: Partial<Filters>) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(
                ([, v]) => v !== null && v !== '',
            ),
        );
    const apply = (next: Partial<Filters>) =>
        router.get(
            tableRoute(table.name, { query: query(next) }).url,
            {},
            { preserveState: true, preserveScroll: true, replace: true },
        );

    const sortBy = (name: string) =>
        apply({
            sort: name,
            direction:
                filters.sort === name && filters.direction !== 'desc'
                    ? 'desc'
                    : 'asc',
        });

    const renderCell = (col: DbColumn, cell: DbCell) => {
        if (cell === null) {
            return (
                <span className="text-xs text-muted-foreground italic">
                    NULL
                </span>
            );
        }

        if (typeof cell === 'object') {
            return (
                <button
                    type="button"
                    onClick={() =>
                        setFull({ column: col.name, text: cell.full })
                    }
                    className="text-left hover:underline"
                >
                    {cell.truncated}…{' '}
                    <span className="text-xs text-primary">{t('ดูทั้งหมด')}</span>
                </button>
            );
        }

        if (col.kind === 'boolean') {
            return cell === 1 || cell === true || cell === '1' ? (
                <span className="inline-flex items-center gap-1">
                    <Check className="size-3.5" /> {t('จริง')}
                </span>
            ) : (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <X className="size-3.5" /> {t('เท็จ')}
                </span>
            );
        }

        if (col.foreign && col.foreignBrowsable) {
            return (
                <Link
                    href={tableRoute(col.foreign, {
                        query: { column: 'id', op: 'eq', value: String(cell) },
                    })}
                    className="text-primary hover:underline"
                >
                    {String(cell)} → {col.foreign}
                </Link>
            );
        }

        return String(cell);
    };

    const remove = () => {
        const id = deleting;

        if (id === null) {
            return;
        }

        void secure.run(() =>
            router.delete(rowDestroy({ table: table.name, id }).url, {
                data: { confirm_id: confirmId },
                preserveScroll: true,
                onSuccess: () => {
                    setDeleting(null);
                    setConfirmId('');
                },
            }),
        );
    };

    return (
        <>
            <Head title={t('ตาราง {{table}}', { table: table.name })} />
            <PageHeader
                title={table.label}
                description={
                    <>
                        <code>{table.name}</code> ·{' '}
                        {t('{{n}} แถว', {
                            n: rows.total.toLocaleString('th-TH'),
                        })}
                        {table.screen && (
                            <>
                                {' '}
                                {t('· ควรแก้ผ่าน')}{' '}
                                <Link
                                    href={table.screen}
                                    className="text-primary underline"
                                >
                                    {t('หน้าจัดการเฉพาะ')}
                                </Link>
                            </>
                        )}
                    </>
                }
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                <ArrowLeft /> {t('ทุกตาราง')}
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <a
                                href={
                                    exportMethod(table.name, {
                                        query: query({}),
                                    }).url
                                }
                            >
                                <Download /> {t('ส่งออก CSV')}
                            </a>
                        </Button>
                        {table.canCreate && (
                            <Button asChild>
                                <Link href={rowCreate(table.name)}>
                                    <Plus /> {t('เพิ่มแถว')}
                                </Link>
                            </Button>
                        )}
                    </>
                }
            />

            {table.warn && (
                <p className="mb-4 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
                    <TriangleAlert className="size-4 shrink-0" />
                    {t(
                        'การแก้ตรงนี้ข้ามกติกาของระบบ (เช่น คะแนนรวม, สถานะ) — ควรใช้หน้าจัดการปกติ',
                    )}
                </p>
            )}
            {errors.row && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    {errors.row}
                </p>
            )}

            <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-wrap items-center gap-2 border-b p-3">
                    <form
                        className="relative min-w-56 flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply({ search: search || null });
                        }}
                    >
                        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('ค้นหาทุกคอลัมน์ข้อความ แล้วกด Enter')}
                            className="pl-9"
                            aria-label={t('ค้นหา')}
                        />
                    </form>
                    <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply({
                                column: column || null,
                                op: column ? op : null,
                                value:
                                    column && (op === 'eq' || op === 'contains')
                                        ? value
                                        : null,
                            });
                        }}
                    >
                        <select
                            aria-label={t('คอลัมน์ที่กรอง')}
                            className={selectClass}
                            value={column}
                            onChange={(e) => setColumn(e.target.value)}
                        >
                            <option value="">{t('กรองคอลัมน์…')}</option>
                            {columns.map((c) => (
                                <option key={c.name} value={c.name}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label={t('เงื่อนไข')}
                            className={selectClass}
                            value={op}
                            onChange={(e) => setOp(e.target.value as typeof op)}
                        >
                            <option value="eq">{t('= เท่ากับ')}</option>
                            <option value="contains">{t('มีคำว่า')}</option>
                            <option value="null">{t('ว่าง (NULL)')}</option>
                            <option value="not_null">{t('ไม่ว่าง')}</option>
                        </select>
                        {(op === 'eq' || op === 'contains') && (
                            <Input
                                className="w-40"
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                                aria-label={t('ค่า')}
                            />
                        )}
                        <Button type="submit" variant="secondary">
                            {t('กรอง')}
                        </Button>
                        {(filters.column || filters.search) && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() =>
                                    router.get(tableRoute(table.name).url)
                                }
                            >
                                {t('ล้างตัวกรอง')}
                            </Button>
                        )}
                    </form>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            {(table.canUpdate || table.canDelete) && (
                                <TableHead className="w-20" />
                            )}
                            {columns.map((c) => (
                                <TableHead key={c.name}>
                                    <button
                                        type="button"
                                        onClick={() => sortBy(c.name)}
                                        className="inline-flex items-center gap-1 hover:text-foreground"
                                        title={c.type}
                                    >
                                        {c.name}
                                        {filters.sort === c.name &&
                                            (filters.direction === 'desc' ? (
                                                <ArrowDown className="size-3" />
                                            ) : (
                                                <ArrowUp className="size-3" />
                                            ))}
                                    </button>
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.data.map((row, i) => {
                            const id = Number(row.id);

                            return (
                                <TableRow key={Number.isNaN(id) ? i : id}>
                                    {(table.canUpdate || table.canDelete) && (
                                        <TableCell>
                                            <div className="flex gap-1">
                                                {table.canUpdate && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-7"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={rowEdit({
                                                                table: table.name,
                                                                id,
                                                            })}
                                                            aria-label={t(
                                                                'แก้ไขแถว {{id}}',
                                                                { id },
                                                            )}
                                                        >
                                                            <Pencil />
                                                        </Link>
                                                    </Button>
                                                )}
                                                {table.canDelete && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-7 text-destructive"
                                                        onClick={() =>
                                                            setDeleting(id)
                                                        }
                                                        aria-label={t(
                                                            'ลบแถว {{id}}',
                                                            { id },
                                                        )}
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    )}
                                    {columns.map((c) => (
                                        <TableCell
                                            key={c.name}
                                            className="max-w-72 text-xs break-words"
                                        >
                                            {renderCell(c, row[c.name] ?? null)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            );
                        })}
                        {rows.data.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length + 1}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('ไม่พบข้อมูล')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
                <Pagination page={rows} />
            </div>

            <Dialog
                open={full !== null}
                onOpenChange={(o) => !o && setFull(null)}
            >
                <DialogContent className="force-light max-h-[85vh] overflow-y-auto sm:max-w-3xl">
                    <DialogTitle>{full?.column}</DialogTitle>
                    <DialogDescription className="sr-only">
                        {t('ค่าเต็มของคอลัมน์')}
                    </DialogDescription>
                    <pre className="rounded bg-muted p-3 text-xs whitespace-pre-wrap">
                        {(() => {
                            try {
                                return JSON.stringify(
                                    JSON.parse(full?.text ?? ''),
                                    null,
                                    2,
                                );
                            } catch {
                                return full?.text;
                            }
                        })()}
                    </pre>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
            >
                <DialogContent className="force-light sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {t('ลบแถว #{{id}} จาก {{table}}?', {
                                id: deleting,
                                table: table.name,
                            })}
                        </DialogTitle>
                        <DialogDescription>
                            {t(
                                'ลบถาวร ย้อนกลับไม่ได้ · พิมพ์ id ของแถว ({{id}}) เพื่อยืนยัน',
                                { id: deleting },
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <Input
                        value={confirmId}
                        onChange={(e) => setConfirmId(e.target.value)}
                        inputMode="numeric"
                        autoFocus
                        aria-label={t('พิมพ์ id เพื่อยืนยัน')}
                    />
                    <InputError message={errors.confirm_id} />
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                        >
                            {t('ยกเลิก')}
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={confirmId !== String(deleting)}
                            onClick={remove}
                        >
                            {t('ลบถาวร')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {secure.dialog}
        </>
    );
}
