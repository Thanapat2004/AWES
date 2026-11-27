import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    Pencil,
    RotateCcw,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DeletePeriodDialog } from '@/components/admin/delete-period-dialog';
import { useSecureAction } from '@/components/admin/confirm-password';
import { PageHeader } from '@/components/admin/page-header';
import { PeriodStateBadge, timeLeft } from '@/components/admin/period-state';
import InputError from '@/components/input-error';
import { PersonPhoto } from '@/components/person-photo';
import { TablePanel } from '@/components/table-panel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
    daysFromNowAt1630,
    formatThaiDate,
    formatThaiDateTime,
} from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { reopen } from '@/routes/admin/evaluations';
import { edit, index, show } from '@/routes/admin/periods';
import {
    destroy as destroyExtension,
    store as storeExtension,
} from '@/routes/admin/periods/extensions';
import { show as evaluationShow } from '@/routes/supervisor/evaluations';
import type { AdminPeriod } from '@/types/admin';

type TeacherRow = {
    id: number;
    name: string;
    department: string | null;
    avatarUrl: string | null;
    evaluationId: number | null;
    status: string;
    submittedAt: string | null;
    extension: {
        id: number;
        until: string;
        reason: string;
        active: boolean;
    } | null;
};

type Props = {
    period: AdminPeriod & { notice: string | null; hasEvaluations: boolean };
    search: string;
    teachers: TeacherRow[];
    extensions: {
        id: number;
        teacher: string | null;
        until: string;
        reason: string;
        grantedBy: string | null;
        active: boolean;
    }[];
};

const STATUS: Record<string, { label: string; className: string }> = {
    not_started: {
        label: 'ยังไม่เริ่ม',
        className: 'text-muted-foreground',
    },
    draft: { label: 'กำลังกรอก', className: 'text-sky-700' },
    returned: {
        label: 'ส่งกลับให้แก้ไข',
        className: 'text-amber-700',
    },
    submitted: { label: 'ส่งแล้ว', className: 'text-emerald-700' },
    reviewed: {
        label: 'ประเมินแล้ว',
        className: 'text-violet-700',
    },
};

export default function PeriodShow({
    period,
    search,
    teachers,
    extensions,
}: Props) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState<number[]>([]);
    const [extendOpen, setExtendOpen] = useState(false);
    const [reopenRow, setReopenRow] = useState<TeacherRow | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [query, setQuery] = useState(search);
    const secure = useSecureAction();
    const errors = usePage().props.errors as Record<string, string>;
    const left = period.state === 'open' ? timeLeft(period.closesAt) : null;

    const extendForm = useForm({ until: daysFromNowAt1630(3), reason: '' });
    const reopenForm = useForm({ reason: '' });

    const submitExtend = (event: FormEvent) => {
        event.preventDefault();
        extendForm.transform((d) => ({ ...d, teacher_ids: selected }));
        extendForm.post(storeExtension(period.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setExtendOpen(false);
                setSelected([]);
                extendForm.reset('reason');
            },
        });
    };

    const submitReopen = (event: FormEvent) => {
        event.preventDefault();
        const row = reopenRow;

        if (!row?.evaluationId) {
            return;
        }

        void secure.run(() =>
            reopenForm.post(reopen(row.evaluationId!).url, {
                preserveScroll: true,
                onSuccess: () => {
                    setReopenRow(null);
                    reopenForm.reset();
                },
            }),
        );
    };

    const counts = teachers.reduce<Record<string, number>>((acc, row) => {
        acc[row.status] = (acc[row.status] ?? 0) + 1;

        return acc;
    }, {});

    return (
        <>
            <Head title={t('รอบ {{name}}', { name: period.name })} />
            <PageHeader
                title={t('รอบ {{name}} · ปีการศึกษา {{year}}', {
                    name: period.name,
                    year: period.academicYear,
                })}
                description={
                    <span className="flex flex-wrap items-center gap-2">
                        <PeriodStateBadge state={period.state} />
                        {period.formLabel}
                    </span>
                }
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                <ArrowLeft /> {t('รอบทั้งหมด')}
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            className="text-destructive"
                            onClick={() => setConfirmDelete(true)}
                        >
                            <Trash2 /> {t('ลบรอบ')}
                        </Button>
                        <Button asChild>
                            <Link href={edit(period.id)}>
                                <Pencil /> {t('แก้ไขรอบ')}
                            </Link>
                        </Button>
                    </>
                }
            />

            {(errors.period || errors.reason) && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    {errors.period ?? errors.reason}
                </p>
            )}

            <div className="mb-6 grid gap-4 md:grid-cols-3">
                <Info title={t('ช่วงผลงาน')}>
                    {period.startDate && formatThaiDate(period.startDate)} –{' '}
                    {period.endDate && formatThaiDate(period.endDate)}
                </Info>
                <Info title={t('ช่วงเปิดกรอก')}>
                    {period.opensAt
                        ? formatThaiDateTime(period.opensAt)
                        : t('ทันทีที่เปิด')}{' '}
                    →{' '}
                    {period.closesAt
                        ? formatThaiDateTime(period.closesAt)
                        : t('จนกว่าจะสั่งปิด')}
                    {left && (
                        <span
                            className={cn(
                                'block font-semibold',
                                left.urgent
                                    ? 'text-amber-700'
                                    : 'text-emerald-700',
                            )}
                        >
                            {left.text}
                        </span>
                    )}
                </Info>
                <Info title={t('ความคืบหน้า')}>
                    {t(
                        'ส่งแล้ว {{submitted}}/{{total}} · ประเมินแล้ว {{reviewed}} · กำลังกรอก {{draft}} · ยังไม่เริ่ม {{notStarted}}',
                        {
                            submitted:
                                (counts.submitted ?? 0) +
                                (counts.reviewed ?? 0),
                            total: teachers.length,
                            reviewed: counts.reviewed ?? 0,
                            draft: (counts.draft ?? 0) + (counts.returned ?? 0),
                            notStarted: counts.not_started ?? 0,
                        },
                    )}
                </Info>
            </div>

            {extensions.length > 0 && (
                <section className="mb-6 rounded-xl border bg-card p-5">
                    <h2 className="mb-3 font-semibold">
                        {t('การขยายเวลารายคน')}
                    </h2>
                    <ul className="divide-y text-sm">
                        {extensions.map((e) => (
                            <li
                                key={e.id}
                                className="flex items-center gap-3 py-2"
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="font-medium">
                                        {e.teacher}
                                    </span>{' '}
                                    {t('ถึง {{date}}', {
                                        date: formatThaiDateTime(e.until),
                                    })}
                                    {!e.active && ' (' + t('หมดอายุแล้ว') + ')'}
                                    <span className="block text-xs text-muted-foreground">
                                        {t('เหตุผล: {{reason}}', {
                                            reason: e.reason,
                                        })}
                                        {e.grantedBy &&
                                            ' · ' +
                                                t('โดย {{name}}', {
                                                    name: e.grantedBy,
                                                })}
                                    </span>
                                </span>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        router.delete(
                                            destroyExtension({
                                                period: period.id,
                                                extension: e.id,
                                            }).url,
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    <X /> {t('ยกเลิก')}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <TablePanel
                title={t('รายชื่อครูในรอบนี้')}
                meta={[
                    t('{{n}} คน', { n: teachers.length }),
                    selected.length > 0 &&
                        t('เลือกแล้ว {{n}} คน', { n: selected.length }),
                ]}
                search={{
                    value: query,
                    onChange: setQuery,
                    onSubmit: (value) =>
                        router.get(
                            show(period.id, {
                                query: value ? { search: value } : {},
                            }).url,
                            {},
                            { preserveState: true, replace: true },
                        ),
                    placeholder: t('ค้นหาชื่อครู หรือกลุ่มสาระ แล้วกด Enter'),
                }}
                actions={
                    <Button
                        disabled={selected.length === 0}
                        onClick={() => setExtendOpen(true)}
                    >
                        <CalendarClock />{' '}
                        {t('ขยายเวลา ({{n}})', { n: selected.length })}
                    </Button>
                }
            >
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-10">
                                <Checkbox
                                    aria-label={t('เลือกทั้งหมด')}
                                    checked={
                                        teachers.length > 0 &&
                                        selected.length === teachers.length
                                    }
                                    onCheckedChange={(c) =>
                                        setSelected(
                                            c
                                                ? teachers.map((row) => row.id)
                                                : [],
                                        )
                                    }
                                />
                            </TableHead>
                            <TableHead>{t('ครู')}</TableHead>
                            <TableHead>{t('สถานะในรอบนี้')}</TableHead>
                            <TableHead>{t('ขยายเวลา')}</TableHead>
                            <TableHead className="text-right">
                                {t('การทำงาน')}
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {teachers.map((row) => {
                            const status =
                                STATUS[row.status] ?? STATUS.not_started;

                            return (
                                <TableRow
                                    key={row.id}
                                    data-state={
                                        selected.includes(row.id)
                                            ? 'selected'
                                            : undefined
                                    }
                                >
                                    <TableCell>
                                        <Checkbox
                                            aria-label={t('เลือก {{name}}', {
                                                name: row.name,
                                            })}
                                            checked={selected.includes(row.id)}
                                            onCheckedChange={(c) =>
                                                setSelected(
                                                    c
                                                        ? [...selected, row.id]
                                                        : selected.filter(
                                                              (id) =>
                                                                  id !== row.id,
                                                          ),
                                                )
                                            }
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <span className="flex items-center gap-3">
                                            <PersonPhoto
                                                src={row.avatarUrl}
                                                name={row.name}
                                                firstName={row.name}
                                                size={32}
                                            />
                                            <span>
                                                <span className="block font-medium">
                                                    {row.name}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {row.department ?? '—'}
                                                </span>
                                            </span>
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <span
                                            className={cn(
                                                'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap',
                                                status.className,
                                            )}
                                        >
                                            <span
                                                aria-hidden
                                                className="size-2 rounded-full bg-current"
                                            />
                                            {t(status.label)}
                                        </span>
                                        {row.submittedAt && (
                                            <span className="block text-xs text-muted-foreground">
                                                {formatThaiDateTime(
                                                    row.submittedAt,
                                                )}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {row.extension
                                            ? t('ถึง {{date}}', {
                                                  date: formatThaiDateTime(
                                                      row.extension.until,
                                                  ),
                                              }) +
                                              (row.extension.active
                                                  ? ''
                                                  : ' (' + t('หมดอายุ') + ')')
                                            : '—'}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-1">
                                            {row.status === 'submitted' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setReopenRow(row)
                                                    }
                                                >
                                                    <RotateCcw />{' '}
                                                    {t('เปิดให้แก้ใหม่')}
                                                </Button>
                                            )}
                                            {row.evaluationId && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    asChild
                                                >
                                                    <Link
                                                        href={evaluationShow(
                                                            row.evaluationId,
                                                        )}
                                                    >
                                                        {t('ดูรายละเอียด')}
                                                    </Link>
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                        {teachers.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('ไม่พบครู')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TablePanel>

            <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
                <DialogContent className="force-light sm:max-w-md">
                    <form onSubmit={submitExtend} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>
                                {t('ขยายเวลาให้ครู {{n}} คน', {
                                    n: selected.length,
                                })}
                            </DialogTitle>
                            <DialogDescription>
                                {t(
                                    'ครูที่ได้รับการขยายเวลาจะสามารถกรอกและส่งแบบประเมินต่อได้หลังเวลาปิดรับ จนถึงเวลาที่กำหนด',
                                )}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-1.5">
                            <Label htmlFor="until">
                                {t('ขยายถึง (เวลาประเทศไทย)')}
                            </Label>
                            <Input
                                id="until"
                                type="datetime-local"
                                value={extendForm.data.until}
                                onChange={(e) =>
                                    extendForm.setData('until', e.target.value)
                                }
                            />
                            <InputError message={extendForm.errors.until} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="reason">{t('เหตุผล (บังคับ)')}</Label>
                            <Input
                                id="reason"
                                value={extendForm.data.reason}
                                onChange={(e) =>
                                    extendForm.setData('reason', e.target.value)
                                }
                                placeholder={t('เช่น ลาป่วยในช่วงปิดรับ')}
                                maxLength={255}
                            />
                            <InputError
                                message={
                                    extendForm.errors.reason ??
                                    (
                                        extendForm.errors as Record<
                                            string,
                                            string
                                        >
                                    ).teacher_ids
                                }
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setExtendOpen(false)}
                            >
                                {t('ยกเลิก')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    extendForm.processing ||
                                    !extendForm.data.reason
                                }
                            >
                                {t('บันทึกการขยายเวลา')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={reopenRow !== null}
                onOpenChange={(o) => !o && setReopenRow(null)}
            >
                <DialogContent className="force-light sm:max-w-md">
                    <form onSubmit={submitReopen} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>
                                {t('เปิดให้ {{name}} แก้ไขใหม่?', {
                                    name: reopenRow?.name,
                                })}
                            </DialogTitle>
                            <DialogDescription>
                                {t(
                                    'แบบประเมินจะกลับเป็นสถานะ “ร่าง” และครูต้องส่งใหม่อีกครั้ง',
                                )}
                                {period.state !== 'open' &&
                                    ' · ' +
                                        t('รอบนี้ปิดรับแล้ว ควรขยายเวลาให้ครูท่านนี้ด้วย')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-1.5">
                            <Label htmlFor="reopen-reason">
                                {t('เหตุผล (ครูจะเห็นข้อความนี้)')}
                            </Label>
                            <Textarea
                                id="reopen-reason"
                                value={reopenForm.data.reason}
                                onChange={(e) =>
                                    reopenForm.setData('reason', e.target.value)
                                }
                                maxLength={1000}
                            />
                            <InputError message={reopenForm.errors.reason} />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setReopenRow(null)}
                            >
                                {t('ยกเลิก')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    reopenForm.processing ||
                                    !reopenForm.data.reason
                                }
                            >
                                {t('เปิดให้แก้ใหม่')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <DeletePeriodDialog
                period={confirmDelete ? period : null}
                onClose={() => setConfirmDelete(false)}
            />
            {secure.dialog}
        </>
    );
}

function Info({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border bg-card p-4 text-sm">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">
                {title}
            </p>
            {children}
        </section>
    );
}
