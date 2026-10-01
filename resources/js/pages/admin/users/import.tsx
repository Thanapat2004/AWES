import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, FileUp, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { index } from '@/routes/admin/users';
import {
    cancel,
    preview as previewRoute,
    store,
} from '@/routes/admin/users/import';

type PreviewRow = {
    line: number;
    action: 'create' | 'update' | 'error';
    errors: string[];
    name: string;
    data: Record<string, string | null>;
};

type Props = {
    preview: { fileName: string; rows: PreviewRow[] } | null;
    maxRows: number;
};

const ACTION_LABELS = {
    create: { text: 'เพิ่มใหม่', className: 'bg-emerald-100 text-emerald-900' },
    update: { text: 'อัปเดต', className: 'bg-sky-100 text-sky-900' },
    error: { text: 'ผิดพลาด', className: 'bg-red-100 text-red-900' },
};

// Thai column headers the importer also accepts — data the user types, not UI text
const THAI_HEADERS =
    'คำนำหน้า, ชื่อ, นามสกุล, ตำแหน่ง, อันดับ, วิทยฐานะ, กลุ่มสาระ, อีเมล, บทบาท'; // i18n-ignore

const HEADER =
    'prefix,first_name,last_name,position,academic_rank,academic_standing,department,email,role';

export default function UserImport({ preview, maxRows }: Props) {
    const { t } = useTranslation();
    const form = useForm({ file: null as File | null });
    const counts = { create: 0, update: 0, error: 0 };
    preview?.rows.forEach((r) => counts[r.action]++);

    const upload = (event: FormEvent) => {
        event.preventDefault();
        form.post(previewRoute().url, { forceFormData: true });
    };

    return (
        <>
            <Head title={t('นำเข้าผู้ใช้จาก CSV')} />
            <PageHeader
                title={t('นำเข้าผู้ใช้จาก CSV')}
                description={t(
                    'ตรวจสอบก่อนนำเข้า · จับคู่บัญชีเดิมด้วยอีเมล (ไม่รีเซ็ตรหัสผ่านของบัญชีเดิม) · บัญชีใหม่ใช้รหัสผ่านเริ่มต้นและต้องเปลี่ยนเมื่อเข้าสู่ระบบ',
                )}
                actions={
                    <Button variant="outline" asChild>
                        <Link href={index()}>
                            <ArrowLeft /> {t('รายชื่อผู้ใช้')}
                        </Link>
                    </Button>
                }
            />

            {!preview && (
                <form
                    onSubmit={upload}
                    className="max-w-2xl space-y-4 rounded-xl border bg-card p-5"
                >
                    <div className="space-y-1 text-sm">
                        <p className="font-semibold">{t('รูปแบบไฟล์')}</p>
                        <p className="text-muted-foreground">
                            {t(
                                'CSV (UTF-8) แถวแรกเป็นหัวคอลัมน์ ใช้ชื่อภาษาอังกฤษหรือไทย ({{columns}}) · ไม่เกิน {{n}} แถว · บทบาทเว้นว่าง = teacher',
                                { columns: THAI_HEADERS, n: maxRows },
                            )}
                        </p>
                        <code className="block overflow-x-auto rounded bg-muted p-2 text-xs">
                            {HEADER}
                        </code>
                    </div>
                    <Input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={(e) =>
                            form.setData('file', e.target.files?.[0] ?? null)
                        }
                    />
                    <InputError message={form.errors.file} />
                    <Button
                        type="submit"
                        disabled={!form.data.file || form.processing}
                    >
                        {form.processing ? <Spinner /> : <Upload />}{' '}
                        {t('ตรวจสอบไฟล์')}
                    </Button>
                </form>
            )}

            {preview && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-sm">
                        <FileUp className="size-5 text-muted-foreground" />
                        <span className="font-semibold">
                            {preview.fileName}
                        </span>
                        <span>{t('เพิ่มใหม่ {{n}}', { n: counts.create })}</span>
                        <span>{t('อัปเดต {{n}}', { n: counts.update })}</span>
                        <span
                            className={cn(
                                counts.error > 0 &&
                                    'font-semibold text-red-700',
                            )}
                        >
                            {t('ผิดพลาด {{n}} (จะถูกข้าม)', { n: counts.error })}
                        </span>
                        <span className="ml-auto flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => router.delete(cancel().url)}
                            >
                                {t('เลือกไฟล์ใหม่')}
                            </Button>
                            <Button
                                disabled={counts.create + counts.update === 0}
                                onClick={() => router.post(store().url)}
                            >
                                {t('ยืนยันนำเข้า {{n}} แถว', {
                                    n: counts.create + counts.update,
                                })}
                            </Button>
                        </span>
                    </div>
                    <div className="overflow-hidden rounded-xl border bg-card">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('บรรทัด')}</TableHead>
                                    <TableHead>{t('ผล')}</TableHead>
                                    <TableHead>{t('ชื่อ')}</TableHead>
                                    <TableHead>{t('อีเมล')}</TableHead>
                                    <TableHead>
                                        {t('ตำแหน่ง / กลุ่มสาระ')}
                                    </TableHead>
                                    <TableHead>{t('เหตุผล')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {preview.rows.map((row) => (
                                    <TableRow key={row.line}>
                                        <TableCell>{row.line}</TableCell>
                                        <TableCell>
                                            <span
                                                className={cn(
                                                    'rounded-full px-2 py-0.5 text-xs font-semibold',
                                                    ACTION_LABELS[row.action]
                                                        .className,
                                                )}
                                            >
                                                {t(
                                                    ACTION_LABELS[row.action]
                                                        .text,
                                                )}
                                            </span>
                                        </TableCell>
                                        <TableCell>{row.name || '—'}</TableCell>
                                        <TableCell className="text-xs">
                                            {row.data.email}
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            {[
                                                row.data.position,
                                                row.data.department,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </TableCell>
                                        <TableCell className="text-xs text-red-700">
                                            {row.errors.join(' · ')}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            )}
        </>
    );
}
