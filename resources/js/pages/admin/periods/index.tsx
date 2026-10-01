import { Head, Link, router } from '@inertiajs/react';
import { CalendarPlus, Eye, Pencil, Play, Square, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { DeletePeriodDialog } from '@/components/admin/delete-period-dialog';
import { PageHeader } from '@/components/admin/page-header';
import { PeriodStateBadge, timeLeft } from '@/components/admin/period-state';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatThaiDate, formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { close, create, edit, open, show } from '@/routes/admin/periods';
import type { AdminPeriod } from '@/types/admin';

type Row = AdminPeriod & {
    submitted: number;
    reviewed: number;
    evaluations: number;
    extensions: number;
    evaluatees: number;
};

type Pending = { period: Row; action: 'open' | 'close' } | null;

export default function PeriodsIndex({ periods }: { periods: Row[] }) {
    const { t } = useTranslation();
    const [pending, setPending] = useState<Pending>(null);
    const [closeOthers, setCloseOthers] = useState(false);
    const [deleting, setDeleting] = useState<Row | null>(null);

    // one section per ปีการศึกษา / ภาคเรียน (the server sends them newest first)
    const groups = periods.reduce<
        {
            key: string;
            yearName: string;
            semester: number;
            isCurrent: boolean;
            items: Row[];
        }[]
    >((acc, p) => {
        const key = `${p.yearName}/${p.semester}`;
        const group = acc.find((g) => g.key === key);

        if (group) {
            group.items.push(p);
        } else {
            acc.push({
                key,
                yearName: p.yearName ?? '—',
                semester: p.semester ?? 0,
                isCurrent: p.isCurrentYear,
                items: [p],
            });
        }

        return acc;
    }, []);

    const confirm = () => {
        if (!pending) {
            return;
        }

        const { period, action } = pending;
        setPending(null);
        router.post(
            (action === 'open' ? open : close)(period.id).url,
            action === 'open' ? { close_others: closeOthers } : {},
            {
                preserveScroll: true,
                onError: (errors) =>
                    errors.close_others &&
                    (setCloseOthers(true), setPending({ period, action })),
            },
        );
    };

    return (
        <>
            <Head title={t('รอบการประเมิน')} />
            <PageHeader
                title={t('รอบการประเมิน')}
                description={t(
                    'ช่วงผลงาน = ช่วงเวลาของงานที่ถูกประเมิน · ช่วงเปิดกรอก = เวลาที่ครูกรอกและส่งแบบประเมินได้ (ปิดรับอัตโนมัติตามเวลา)',
                )}
                actions={
                    <Button asChild>
                        <Link href={create()}>
                            <CalendarPlus /> {t('สร้างรอบใหม่')}
                        </Link>
                    </Button>
                }
            />

            {periods.length === 0 && (
                <p className="rounded-xl border bg-card py-10 text-center text-muted-foreground">
                    {t('ยังไม่มีรอบการประเมิน')}
                </p>
            )}

            <div className="space-y-6">
                {groups.map((group) => (
                    <section key={group.key}>
                        <h2 className="mb-2 flex flex-wrap items-center gap-2 text-lg font-semibold">
                            {t('ปีการศึกษา {{year}} · ภาคเรียนที่ {{semester}}', {
                                year: group.yearName,
                                semester: group.semester,
                            })}
                            {group.isCurrent && (
                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                    {t('ปีการศึกษาปัจจุบัน')}
                                </span>
                            )}
                            <span className="text-sm font-normal text-muted-foreground">
                                {t('{{n}} รอบ', { n: group.items.length })}
                            </span>
                        </h2>
                        <div className="overflow-hidden rounded-xl border bg-card">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>
                                            {t('รอบ · ปีการศึกษา')}
                                        </TableHead>
                                        <TableHead>{t('ช่วงผลงาน')}</TableHead>
                                        <TableHead>{t('ช่วงเปิดกรอก')}</TableHead>
                                        <TableHead>{t('สถานะ')}</TableHead>
                                        <TableHead>{t('ความคืบหน้า')}</TableHead>
                                        <TableHead className="text-right">
                                            {t('การทำงาน')}
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {group.items.map((p) => {
                                        const left =
                                            p.state === 'open'
                                                ? timeLeft(p.closesAt)
                                                : null;

                                        return (
                                            <TableRow key={p.id}>
                                                <TableCell>
                                                    <Link
                                                        href={show(p.id)}
                                                        className="font-semibold hover:underline"
                                                    >
                                                        {p.name}
                                                    </Link>
                                                    <span className="block text-xs text-muted-foreground">
                                                        {t('ปีการศึกษา')}{' '}
                                                        {p.academicYear}
                                                        {p.isCurrentYear &&
                                                            ' (' +
                                                                t('ปัจจุบัน') +
                                                                ')'}{' '}
                                                        · {p.formLabel}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-xs whitespace-nowrap">
                                                    {p.startDate &&
                                                        formatThaiDate(
                                                            p.startDate,
                                                        )}{' '}
                                                    –{' '}
                                                    {p.endDate &&
                                                        formatThaiDate(
                                                            p.endDate,
                                                        )}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    <span className="block whitespace-nowrap">
                                                        {p.opensAt
                                                            ? formatThaiDateTime(
                                                                  p.opensAt,
                                                              )
                                                            : t('ทันทีที่เปิด')}
                                                    </span>
                                                    <span className="block whitespace-nowrap">
                                                        →{' '}
                                                        {p.closesAt
                                                            ? formatThaiDateTime(
                                                                  p.closesAt,
                                                              )
                                                            : t('จนกว่าจะปิดเอง')}
                                                    </span>
                                                    {left && (
                                                        <span
                                                            className={cn(
                                                                'font-semibold',
                                                                left.urgent
                                                                    ? 'text-amber-700'
                                                                    : 'text-emerald-700',
                                                            )}
                                                        >
                                                            {left.text}
                                                        </span>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <PeriodStateBadge
                                                        state={p.state}
                                                    />
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    <span className="block">
                                                        {t(
                                                            'ส่งแล้ว {{submitted}}/{{total}}',
                                                            {
                                                                submitted:
                                                                    p.submitted,
                                                                total: p.evaluatees,
                                                            },
                                                        )}
                                                    </span>
                                                    <span className="block text-muted-foreground">
                                                        {t('ประเมินแล้ว {{n}}', {
                                                            n: p.reviewed,
                                                        })}
                                                        {p.extensions > 0 &&
                                                            ' · ' +
                                                                t(
                                                                    'ขยายเวลา {{n}} คน',
                                                                    {
                                                                        n: p.extensions,
                                                                    },
                                                                )}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex justify-end gap-1">
                                                        {p.status !== 'open' ? (
                                                            <Button
                                                                size="sm"
                                                                onClick={() => {
                                                                    setCloseOthers(
                                                                        false,
                                                                    );
                                                                    setPending({
                                                                        period: p,
                                                                        action: 'open',
                                                                    });
                                                                }}
                                                            >
                                                                <Play />{' '}
                                                                {t('เปิดตอนนี้')}
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                size="sm"
                                                                variant="secondary"
                                                                onClick={() =>
                                                                    setPending({
                                                                        period: p,
                                                                        action: 'close',
                                                                    })
                                                                }
                                                            >
                                                                <Square />{' '}
                                                                {t('ปิดตอนนี้')}
                                                            </Button>
                                                        )}
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={edit(
                                                                    p.id,
                                                                )}
                                                                aria-label={t(
                                                                    'แก้ไข',
                                                                )}
                                                            >
                                                                <Pencil />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={show(
                                                                    p.id,
                                                                )}
                                                                aria-label={t(
                                                                    'ดูรายชื่อและขยายเวลา',
                                                                )}
                                                            >
                                                                <Eye />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="text-destructive"
                                                            aria-label={t(
                                                                'ลบรอบ {{name}}',
                                                                {
                                                                    name: p.name,
                                                                },
                                                            )}
                                                            onClick={() =>
                                                                setDeleting(p)
                                                            }
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </section>
                ))}
            </div>

            <DeletePeriodDialog
                period={deleting}
                onClose={() => setDeleting(null)}
            />

            <ConfirmDialog
                open={pending !== null}
                onOpenChange={(o) => !o && setPending(null)}
                title={
                    pending?.action === 'open'
                        ? t('เปิดรอบ {{name}} ตอนนี้?', {
                              name: pending.period.name,
                          })
                        : t('ปิดรอบ {{name}} ตอนนี้?', {
                              name: pending?.period.name ?? '',
                          })
                }
                description={
                    pending?.action === 'open'
                        ? closeOthers
                            ? t(
                                  'ปีการศึกษานี้มีรอบอื่นเปิดอยู่ — ระบบจะปิดรอบเดิมให้ก่อน แล้วเปิดรอบนี้',
                              )
                            : t(
                                  'ครูจะเริ่มกรอกและส่งแบบประเมินได้ทันที (ปิดรับอัตโนมัติตามเวลาปิดที่ตั้งไว้)',
                              )
                        : t(
                              'ครูจะแก้ไขและส่งแบบประเมินไม่ได้อีก (ยกเว้นคนที่ได้รับการขยายเวลา) แต่ผู้อำนวยการยังประเมินต่อได้',
                          )
                }
                confirmLabel={
                    pending?.action === 'open'
                        ? closeOthers
                            ? t('ปิดรอบเดิมแล้วเปิดรอบนี้')
                            : t('เปิดรอบ')
                        : t('ปิดรอบ')
                }
                destructive={pending?.action === 'close'}
                onConfirm={confirm}
            />
        </>
    );
}
