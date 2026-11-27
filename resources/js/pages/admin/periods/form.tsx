import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { daysFromNowAt1630, toLocalInput } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { index, show, store, update } from '@/routes/admin/periods';
import type { AdminPeriod } from '@/types/admin';

type Props = {
    period:
        | (AdminPeriod & { notice: string | null; hasEvaluations: boolean })
        | null;
    options: {
        yearChoices: string[];
        current: { yearName: string; semester: number } | null;
        forms: { key: string; label: string }[];
    };
};

export default function PeriodForm({ period, options }: Props) {
    const { t } = useTranslation();
    const form = useForm({
        year_name: String(
            period?.yearName ??
                options.current?.yearName ??
                options.yearChoices[0] ??
                '',
        ),
        semester: String(period?.semester ?? options.current?.semester ?? 1),
        make_current: period?.isCurrentYear ?? false,
        period_name: period?.name ?? '',
        form_key: period?.formKey ?? 'auto',
        start_date: period?.startDate ?? '',
        end_date: period?.endDate ?? '',
        opens_at: toLocalInput(period?.opensAt ?? null),
        closes_at: toLocalInput(period?.closesAt ?? null),
        review_closes_at: toLocalInput(period?.reviewClosesAt ?? null),
        notice: period?.notice ?? '',
    });
    const { data, setData, errors, processing } = form;

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (period) {
            form.put(update(period.id).url);
        } else {
            form.post(store().url);
        }
    };

    const title = period
        ? t('แก้ไขรอบ — {{name}}', { name: period.name })
        : t('สร้างรอบการประเมิน');

    return (
        <>
            <Head title={title} />
            <PageHeader
                title={title}
                description={t(
                    'เวลาทั้งหมดเป็นเวลาประเทศไทย (Asia/Bangkok) · รอบใหม่จะมีสถานะ “ร่าง” จนกว่าจะเปิดรอบ',
                )}
                actions={
                    <Button variant="outline" asChild>
                        <Link href={period ? show(period.id) : index()}>
                            <ArrowLeft /> {t('กลับ')}
                        </Link>
                    </Button>
                }
            />

            <form onSubmit={submit} className="max-w-3xl space-y-6">
                <Section title={t('ข้อมูลรอบ')}>
                    <Field label={t('ชื่อรอบ')} error={errors.period_name}>
                        <Input
                            value={data.period_name}
                            onChange={(e) =>
                                setData('period_name', e.target.value)
                            }
                            placeholder={t('เช่น ครั้งที่ 1')}
                            required
                        />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label={t('ปีการศึกษา')} error={errors.year_name}>
                            <select
                                className={cn(selectClass, 'w-full')}
                                value={data.year_name}
                                onChange={(e) =>
                                    setData('year_name', e.target.value)
                                }
                            >
                                {options.yearChoices.map((y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label={t('ภาคเรียน')} error={errors.semester}>
                            <select
                                className={cn(selectClass, 'w-full')}
                                value={data.semester}
                                onChange={(e) =>
                                    setData('semester', e.target.value)
                                }
                            >
                                <option value="1">{t('ภาคเรียนที่ 1')}</option>
                                <option value="2">{t('ภาคเรียนที่ 2')}</option>
                            </select>
                        </Field>
                    </div>
                    <label className="flex items-center gap-2 self-end pb-2 text-sm">
                        <Checkbox
                            checked={data.make_current}
                            onCheckedChange={(v) =>
                                setData('make_current', v === true)
                            }
                        />
                        {t('ตั้งเป็นปีการศึกษา / ภาคเรียนปัจจุบัน')}
                        {options.current && (
                            <span className="text-xs text-muted-foreground">
                                {t('(ตอนนี้: {{year}}/{{semester}})', {
                                    year: options.current.yearName,
                                    semester: options.current.semester,
                                })}
                            </span>
                        )}
                    </label>
                    <Field
                        label={t('แบบฟอร์ม')}
                        error={errors.form_key}
                        hint={
                            period?.hasEvaluations
                                ? t('รอบนี้มีแบบประเมินแล้ว เปลี่ยนแบบฟอร์มไม่ได้')
                                : t(
                                      'ข้อความตัวชี้วัดอยู่ใน config/evaluation_forms.php (ต้องตรงกับแบบฟอร์มราชการ)',
                                  )
                        }
                        wide
                    >
                        <select
                            className={cn(selectClass, 'w-full')}
                            value={data.form_key}
                            disabled={period?.hasEvaluations}
                            onChange={(e) =>
                                setData('form_key', e.target.value)
                            }
                        >
                            {options.forms.map((f) => (
                                <option key={f.key} value={f.key}>
                                    {f.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label={t('ช่วงผลงาน — เริ่ม')}
                        error={errors.start_date}
                    >
                        <Input
                            type="date"
                            value={data.start_date}
                            onChange={(e) =>
                                setData('start_date', e.target.value)
                            }
                            required
                        />
                    </Field>
                    <Field label={t('ช่วงผลงาน — สิ้นสุด')} error={errors.end_date}>
                        <Input
                            type="date"
                            value={data.end_date}
                            onChange={(e) =>
                                setData('end_date', e.target.value)
                            }
                            required
                        />
                    </Field>
                </Section>

                <Section title={t('ช่วงเปิดให้ครูกรอก')}>
                    <Field
                        label={t('เปิดกรอก')}
                        error={errors.opens_at}
                        hint={t('เว้นว่าง = เปิดเมื่อคลิก “เปิดทันที”')}
                    >
                        <Input
                            type="datetime-local"
                            value={data.opens_at}
                            onChange={(e) =>
                                setData('opens_at', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label={t('ปิดรับอัตโนมัติ')}
                        error={errors.closes_at}
                        hint={t('เว้นว่าง = เปิดจนกว่าจะคลิก “ปิดทันที”')}
                    >
                        <Input
                            type="datetime-local"
                            value={data.closes_at}
                            onChange={(e) =>
                                setData('closes_at', e.target.value)
                            }
                        />
                        <div className="flex flex-wrap gap-1 pt-1">
                            {[7, 14, 30].map((n) => (
                                <Button
                                    key={n}
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        setData(
                                            'closes_at',
                                            daysFromNowAt1630(n),
                                        )
                                    }
                                >
                                    {t('{{n}} วัน', { n })}
                                </Button>
                            ))}
                        </div>
                    </Field>
                    <Field
                        label={t('กำหนดผู้อำนวยการประเมินเสร็จ')}
                        error={errors.review_closes_at}
                        hint={t('ใช้สำหรับการแจ้งเตือนเท่านั้น ไม่มีผลปิดการประเมิน')}
                    >
                        <Input
                            type="datetime-local"
                            value={data.review_closes_at}
                            onChange={(e) =>
                                setData('review_closes_at', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label={t('ข้อความถึงครู')}
                        error={errors.notice}
                        hint={t(
                            'แสดงบนแดชบอร์ดครู เช่น “ส่งภายใน 15 ต.ค. เวลา 16.30 น.”',
                        )}
                        wide
                    >
                        <Textarea
                            value={data.notice}
                            onChange={(e) => setData('notice', e.target.value)}
                            maxLength={1000}
                        />
                    </Field>
                </Section>

                <Button type="submit" disabled={processing}>
                    {processing ? <Spinner /> : <Save />} {t('บันทึก')}
                </Button>
            </form>
        </>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-4 font-semibold">{title}</h2>
            <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        </section>
    );
}

function Field({
    label,
    error,
    hint,
    wide,
    children,
}: {
    label: string;
    error?: string;
    hint?: string;
    wide?: boolean;
    children: ReactNode;
}) {
    return (
        <div className={cn('space-y-1.5', wide && 'sm:col-span-2')}>
            <Label>{label}</Label>
            {children}
            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
