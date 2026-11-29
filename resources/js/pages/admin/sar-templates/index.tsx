import { Head, router } from '@inertiajs/react';
import { Check, Pencil, Plus, Power, Star, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { SarLayoutKey, SarThemeConfig } from '@/types/sar';

type AdminTemplate = {
    id: number;
    academicYearId: number;
    academicYearLabel: string;
    formTitle: string;
    description: string | null;
    layoutKey: SarLayoutKey;
    themeConfig: SarThemeConfig;
    isActive: boolean;
    isDefault: boolean;
    submissionsCount: number;
};

type Props = {
    templates: AdminTemplate[];
    academicYears: { id: number; label: string; isCurrent: boolean }[];
    layouts: { key: SarLayoutKey; label: string }[];
    defaultTheme: SarThemeConfig;
};

const inputCls =
    'h-10 w-full rounded-none border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

export default function AdminSarTemplatesIndex({
    templates,
    academicYears,
    layouts,
    defaultTheme,
}: Props) {
    const { t } = useTranslation();
    const [editing, setEditing] = useState<AdminTemplate | null>(null);
    const [creating, setCreating] = useState(false);

    const currentYearId =
        academicYears.find((y) => y.isCurrent)?.id ?? academicYears[0]?.id ?? 1;

    const [form, setForm] = useState<{
        academic_year_id: number;
        form_title: string;
        description: string;
        layout_key: SarLayoutKey;
        is_active: boolean;
        is_default: boolean;
        theme_config: SarThemeConfig;
    }>({
        academic_year_id: currentYearId,
        form_title: '',
        description: '',
        layout_key: 'infographic-classic',
        is_active: true,
        is_default: false,
        theme_config: { ...defaultTheme },
    });

    const openCreate = () => {
        setEditing(null);
        setForm({
            academic_year_id: currentYearId,
            form_title: '',
            description: '',
            layout_key: 'infographic-classic',
            is_active: true,
            is_default: false,
            theme_config: { ...defaultTheme },
        });
        setCreating(true);
    };

    const openEdit = (tpl: AdminTemplate) => {
        setCreating(false);
        setEditing(tpl);
        setForm({
            academic_year_id: tpl.academicYearId,
            form_title: tpl.formTitle,
            description: tpl.description ?? '',
            layout_key: tpl.layoutKey,
            is_active: tpl.isActive,
            is_default: tpl.isDefault,
            theme_config: { ...tpl.themeConfig },
        });
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            router.put(`/admin/sar-templates/${editing.id}`, form, {
                onSuccess: () => setEditing(null),
            });
        } else {
            router.post('/admin/sar-templates', form, {
                onSuccess: () => setCreating(false),
            });
        }
    };

    const showForm = creating || editing !== null;

    return (
        <>
            <Head title={t('จัดการเทมเพลต SAR')} />

            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <h1 className="page-title text-2xl font-semibold">
                        {t('จัดการเทมเพลตรายงาน SAR (Infographic)')}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {t(
                            'เพิ่มหรือปรับแต่งเทมเพลตรูปแบบ Infographic เพื่อให้ครูเลือกใช้และสั่งพิมพ์ได้เอง',
                        )}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-[#4c1d95]"
                >
                    <Plus className="size-4" />
                    {t('เพิ่มเทมเพลตใหม่')}
                </button>
            </div>

            {/* ฟอร์มสร้าง / แก้ไขเทมเพลต */}
            {showForm && (
                <form
                    onSubmit={submitForm}
                    className="mb-6 space-y-4 border border-primary/30 bg-card p-6"
                >
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h2 className="text-lg font-semibold">
                            {editing
                                ? `แก้ไขเทมเพลต: ${editing.formTitle}`
                                : 'เพิ่มเทมเพลตรายงาน SAR ใหม่'}
                        </h2>
                        <button
                            type="button"
                            onClick={() => {
                                setCreating(false);
                                setEditing(null);
                            }}
                            className="p-1 text-muted-foreground hover:text-foreground"
                        >
                            <X className="size-5" />
                        </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                ชื่อเทมเพลต *
                            </label>
                            <input
                                required
                                className={inputCls}
                                value={form.form_title}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        form_title: e.target.value,
                                    })
                                }
                                placeholder="เช่น เทมเพลต Infographic ปี 2570"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                ปีการศึกษา
                            </label>
                            <select
                                className={inputCls}
                                value={form.academic_year_id}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        academic_year_id: Number(
                                            e.target.value,
                                        ),
                                    })
                                }
                            >
                                {academicYears.map((y) => (
                                    <option key={y.id} value={y.id}>
                                        {y.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                รูปแบบเลย์เอาต์
                            </label>
                            <select
                                className={inputCls}
                                value={form.layout_key}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        layout_key: e.target
                                            .value as SarLayoutKey,
                                    })
                                }
                            >
                                {layouts.map((l) => (
                                    <option key={l.key} value={l.key}>
                                        {l.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium">
                            คำอธิบายเทมเพลต
                        </label>
                        <input
                            className={inputCls}
                            value={form.description}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    description: e.target.value,
                                })
                            }
                            placeholder="คำอธิบายสั้น ๆ สำหรับให้ครูอ่านประกอบการเลือกเทมเพลต"
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                        {(
                            [
                                ['primary', 'สีหลัก / ลายมุม'],
                                ['pill', 'สีแถบหัวข้อตอน'],
                                ['pill_text', 'สีตัวอักษรหัวข้อ'],
                                ['sec1_bg', 'พื้นหลังตอนที่ 1-2 (ซ้าย)'],
                                ['sec2_bg', 'พื้นหลังตอนที่ 2 (ขวา) / 4'],
                                ['sec3_bg', 'พื้นหลังตอนที่ 3'],
                                ['sec5_bg', 'พื้นหลังตอนที่ 5'],
                                ['sec6_bg', 'พื้นหลังตอนที่ 6'],
                            ] as const
                        ).map(([key, label]) => (
                            <div key={key}>
                                <label className="mb-1 block text-xs font-medium">
                                    {label}
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={form.theme_config[key]}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                theme_config: {
                                                    ...form.theme_config,
                                                    [key]: e.target.value,
                                                },
                                            })
                                        }
                                        className="h-10 w-12 cursor-pointer border border-input bg-card p-1"
                                    />
                                    <input
                                        className={inputCls}
                                        value={form.theme_config[key]}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                theme_config: {
                                                    ...form.theme_config,
                                                    [key]: e.target.value,
                                                },
                                            })
                                        }
                                    />
                                </div>
                            </div>
                        ))}
                        <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-medium">
                                ข้อความเครดิตท้ายหน้า 2
                            </label>
                            <input
                                className={inputCls}
                                value={form.theme_config.footer_credit}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        theme_config: {
                                            ...form.theme_config,
                                            footer_credit: e.target.value,
                                        },
                                    })
                                }
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 pt-2 text-sm">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.is_active}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        is_active: e.target.checked,
                                    })
                                }
                            />
                            เปิดให้ครูเลือกใช้งานได้
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.is_default}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        is_default: e.target.checked,
                                    })
                                }
                            />
                            ตั้งเป็นเทมเพลตเริ่มต้น
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => {
                                setCreating(false);
                                setEditing(null);
                            }}
                            className="h-10 border border-input bg-card px-4 text-sm font-medium hover:bg-muted"
                        >
                            ยกเลิก
                        </button>
                        <button
                            type="submit"
                            className="inline-flex h-10 items-center gap-2 bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-[#4c1d95]"
                        >
                            <Check className="size-4" />
                            บันทึกเทมเพลต
                        </button>
                    </div>
                </form>
            )}

            {/* รายการเทมเพลต */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {templates.map((tpl) => (
                    <div
                        key={tpl.id}
                        className={cn(
                            'flex flex-col justify-between border bg-card p-5',
                            tpl.isDefault
                                ? 'border-primary ring-1 ring-primary/20'
                                : 'border-border',
                        )}
                    >
                        <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h3 className="text-base font-semibold text-foreground">
                                        {tpl.formTitle}
                                    </h3>
                                    <p className="text-xs text-muted-foreground">
                                        ปีการศึกษา {tpl.academicYearLabel} ·{' '}
                                        {
                                            layouts.find(
                                                (l) => l.key === tpl.layoutKey,
                                            )?.label
                                        }
                                    </p>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                    {tpl.isDefault && (
                                        <span className="bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">
                                            ค่าเริ่มต้น
                                        </span>
                                    )}
                                    <span
                                        className={cn(
                                            'px-2 py-0.5 text-[11px] font-semibold',
                                            tpl.isActive
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {tpl.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                                    </span>
                                </div>
                            </div>

                            {tpl.description && (
                                <p className="text-sm text-muted-foreground">
                                    {tpl.description}
                                </p>
                            )}

                            {/* แถบตัวอย่างสี */}
                            <div className="flex items-center gap-1.5 pt-1">
                                {(
                                    [
                                        tpl.themeConfig.primary,
                                        tpl.themeConfig.pill,
                                        tpl.themeConfig.sec1_bg,
                                        tpl.themeConfig.sec2_bg,
                                        tpl.themeConfig.sec3_bg,
                                        tpl.themeConfig.sec5_bg,
                                    ] as string[]
                                ).map((color, idx) => (
                                    <span
                                        key={idx}
                                        className="h-5 flex-1 border border-black/15"
                                        style={{ backgroundColor: color }}
                                        title={color}
                                    />
                                ))}
                            </div>

                            <p className="text-xs text-muted-foreground">
                                ครูที่เลือกใช้เทมเพลตนี้: {tpl.submissionsCount} คน
                            </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                            <button
                                type="button"
                                onClick={() => openEdit(tpl)}
                                className="inline-flex h-8 items-center gap-1 border border-input bg-card px-2.5 text-xs font-medium hover:bg-muted"
                            >
                                <Pencil className="size-3.5" /> แก้ไข
                            </button>
                            {!tpl.isDefault && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.post(
                                            `/admin/sar-templates/${tpl.id}/default`,
                                        )
                                    }
                                    className="inline-flex h-8 items-center gap-1 border border-input bg-card px-2.5 text-xs font-medium hover:bg-muted"
                                >
                                    <Star className="size-3.5" /> ตั้งเป็นหลัก
                                </button>
                            )}
                            {!tpl.isDefault && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.post(
                                            `/admin/sar-templates/${tpl.id}/toggle`,
                                        )
                                    }
                                    className="inline-flex h-8 items-center gap-1 border border-input bg-card px-2.5 text-xs font-medium hover:bg-muted"
                                >
                                    <Power className="size-3.5" />{' '}
                                    {tpl.isActive ? 'ปิด' : 'เปิด'}
                                </button>
                            )}
                            {!tpl.isDefault && tpl.submissionsCount === 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (
                                            confirm(
                                                `ต้องการลบเทมเพลต "${tpl.formTitle}" ใช่หรือไม่?`,
                                            )
                                        ) {
                                            router.delete(
                                                `/admin/sar-templates/${tpl.id}`,
                                            );
                                        }
                                    }}
                                    className="inline-flex h-8 items-center gap-1 border border-input bg-card px-2.5 text-xs font-medium text-destructive hover:bg-red-50"
                                >
                                    <Trash2 className="size-3.5" /> ลบ
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}
