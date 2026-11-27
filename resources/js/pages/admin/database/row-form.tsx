import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, TriangleAlert } from 'lucide-react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSecureAction } from '@/components/admin/confirm-password';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { table as tableRoute } from '@/routes/admin/database';
import { store, update } from '@/routes/admin/database/rows';
import type { DbColumn, DbTableMeta } from '@/types/admin';

type Props = {
    table: DbTableMeta;
    columns: DbColumn[];
    row: Record<string, string | number | boolean | null> | null;
    foreignOptions: Record<string, { id: number; label: string }[]>;
};

/** Value from the DB → the string an <input> of that kind expects. */
function toInput(
    col: DbColumn,
    value: string | number | boolean | null | undefined,
): string {
    if (value === null || value === undefined) {
        return '';
    }

    const text = String(value);

    if (col.kind === 'datetime') {
        return text.replace(' ', 'T').slice(0, 16);
    }

    if (col.kind === 'date') {
        return text.slice(0, 10);
    }

    if (col.kind === 'boolean') {
        return text === '1' || text === 'true' ? '1' : '0';
    }

    if (col.kind === 'json') {
        try {
            return JSON.stringify(JSON.parse(text), null, 2);
        } catch {
            return text;
        }
    }

    return text;
}

export default function RowForm({
    table,
    columns,
    row,
    foreignOptions,
}: Props) {
    const { t } = useTranslation();
    const editable = columns.filter((c) => !c.readonly);
    const secure = useSecureAction();
    const form = useForm({
        values: Object.fromEntries(
            editable.map((c) => [
                c.name,
                row ? toInput(c, row[c.name]) : c.kind === 'boolean' ? '0' : '',
            ]),
        ) as Record<string, string>,
        nulls: Object.fromEntries(
            editable.map((c) => [
                c.name,
                row
                    ? row[c.name] === null && c.nullable
                    : c.nullable && !c.required,
            ]),
        ) as Record<string, boolean>,
        acknowledge: false,
    });
    const errors = form.errors as Record<string, string | undefined>;

    const setValue = (name: string, value: string) =>
        form.setData('values', { ...form.data.values, [name]: value });
    const setNull = (name: string, isNull: boolean) =>
        form.setData('nulls', { ...form.data.nulls, [name]: isNull });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform(
            (d) =>
                ({
                    values: Object.fromEntries(
                        Object.entries(d.values).map(([k, v]) => [
                            k,
                            d.nulls[k] ? null : v,
                        ]),
                    ),
                    acknowledge: d.acknowledge,
                }) as unknown as typeof d,
        );
        void secure.run(() => {
            if (row) {
                form.put(
                    update({ table: table.name, id: Number(row.id) }).url,
                    { preserveScroll: true },
                );
            } else {
                form.post(store(table.name).url, { preserveScroll: true });
            }
        });
    };

    const field = (c: DbColumn) => {
        const value = form.data.values[c.name] ?? '';
        const isNull = form.data.nulls[c.name];
        const common = {
            id: `col-${c.name}`,
            disabled: isNull,
            'aria-invalid': !!errors[`values.${c.name}`] || !!errors[c.name],
        };
        const options = foreignOptions[c.name];

        if (options) {
            return (
                <select
                    {...common}
                    className={cn(selectClass, 'w-full')}
                    value={value}
                    onChange={(e) => setValue(c.name, e.target.value)}
                >
                    <option value="">{t('— เลือก —')}</option>
                    {options.map((o) => (
                        <option key={o.id} value={o.id}>
                            {o.label}
                        </option>
                    ))}
                </select>
            );
        }

        switch (c.kind) {
            case 'boolean':
                return (
                    <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                            checked={value === '1'}
                            disabled={isNull}
                            onCheckedChange={(v) =>
                                setValue(c.name, v === true ? '1' : '0')
                            }
                        />
                        {value === '1' ? t('จริง (1)') : t('เท็จ (0)')}
                    </label>
                );
            case 'text':
            case 'json':
                return (
                    <Textarea
                        {...common}
                        rows={c.kind === 'json' ? 10 : 4}
                        className={c.kind === 'json' ? 'text-xs' : undefined}
                        value={value}
                        onChange={(e) => setValue(c.name, e.target.value)}
                    />
                );
            default:
                return (
                    <Input
                        {...common}
                        type={
                            {
                                integer: 'number',
                                number: 'number',
                                date: 'date',
                                datetime: 'datetime-local',
                                time: 'time',
                            }[c.kind as string] ?? 'text'
                        }
                        step={c.kind === 'number' ? 'any' : undefined}
                        maxLength={c.length ?? undefined}
                        value={value}
                        onChange={(e) => setValue(c.name, e.target.value)}
                    />
                );
        }
    };

    const title = row
        ? t('แก้ไขแถว #{{id}} — {{table}}', { id: row.id, table: table.name })
        : t('เพิ่มแถว — {{table}}', { table: table.name });

    return (
        <>
            <Head title={title} />
            <PageHeader
                title={title}
                description={table.label}
                actions={
                    <Button variant="outline" asChild>
                        <Link href={tableRoute(table.name)}>
                            <ArrowLeft /> {t('กลับไปตาราง')}
                        </Link>
                    </Button>
                }
            />

            <form
                onSubmit={submit}
                className="max-w-3xl space-y-4 rounded-xl border bg-card p-5"
            >
                {(errors.row || errors.user) && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                        {errors.row ?? errors.user}
                    </p>
                )}
                {columns
                    .filter((c) => c.readonly && row)
                    .map((c) => (
                        <div
                            key={c.name}
                            className="grid gap-1 sm:grid-cols-[200px_1fr] sm:items-center"
                        >
                            <Label className="text-muted-foreground">
                                {c.name}
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                {row?.[c.name] === null
                                    ? 'NULL'
                                    : String(row?.[c.name])}{' '}
                                {t('(ไม่สามารถแก้ไขได้)')}
                            </p>
                        </div>
                    ))}
                {editable.map((c) => (
                    <div
                        key={c.name}
                        className="grid gap-1 sm:grid-cols-[200px_1fr]"
                    >
                        <div>
                            <Label htmlFor={`col-${c.name}`}>
                                {c.name}
                                {c.required && (
                                    <span className="text-destructive"> *</span>
                                )}
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                {c.type}
                                {c.foreign && ` → ${c.foreign}`}
                                {c.unique && ' · ' + t('ไม่ซ้ำ')}
                            </p>
                        </div>
                        <div className="space-y-1">
                            {field(c)}
                            {c.nullable && (
                                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Checkbox
                                        checked={form.data.nulls[c.name]}
                                        onCheckedChange={(v) =>
                                            setNull(c.name, v === true)
                                        }
                                    />
                                    NULL
                                </label>
                            )}
                            <InputError
                                message={
                                    errors[`values.${c.name}`] ?? errors[c.name]
                                }
                            />
                        </div>
                    </div>
                ))}

                {table.warn && (
                    <div className="rounded-lg border border-amber-500 bg-amber-400 p-3 text-sm text-amber-950">
                        <p className="mb-2 flex items-center gap-2 font-semibold">
                            <TriangleAlert className="size-4" />{' '}
                            {t(
                                'การแก้ไขในส่วนนี้จะข้ามกฎของระบบ (เช่น คะแนนรวม, สถานะ) — ควรแก้ไขผ่านหน้าจัดการปกติ',
                            )}
                        </p>
                        <label className="flex items-center gap-2">
                            <Checkbox
                                checked={form.data.acknowledge}
                                onCheckedChange={(v) =>
                                    form.setData('acknowledge', v === true)
                                }
                            />
                            {t('รับทราบ')}
                        </label>
                        <InputError message={errors.acknowledge} />
                    </div>
                )}

                <Button
                    type="submit"
                    disabled={
                        form.processing ||
                        (table.warn && !form.data.acknowledge)
                    }
                >
                    {form.processing ? <Spinner /> : <Save />} {t('บันทึก')}
                </Button>
            </form>
            {secure.dialog}
        </>
    );
}
