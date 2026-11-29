import { Head, router } from '@inertiajs/react';
import {
    Check,
    Eye,
    Layout,
    PencilLine,
    Plus,
    Printer,
    RotateCcw,
    Save,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SarInfographic } from '@/components/sar/sar-infographic';
import { SarVisualCanvas } from '@/components/sar/sar-visual-canvas';
import { SarVisualSidebar } from '@/components/sar/sar-visual-sidebar';
import { SarVisualToolbar } from '@/components/sar/sar-visual-toolbar';
import { SarVisualProperties } from '@/components/sar/sar-visual-properties';
import { useVisualEditor } from '@/hooks/use-visual-editor';
import { xsrfToken } from '@/lib/csrf';
import { cn } from '@/lib/utils';
import type {
    SarData,
    SarTemplate,
    VisualElement,
    VisualConfig,
} from '@/types/sar';

type Props = {
    templates: SarTemplate[];
    selectedTemplateId: number | null;
    sarData: SarData;
    defaults: SarData;
    useVisualEditor: boolean;
    visualElements: VisualElement[];
    visualConfig: VisualConfig;
};

const inputCls =
    'h-10 w-full rounded-none border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
const textareaCls =
    'w-full rounded-none border border-input bg-card p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';

export default function TeacherSarIndex({
    templates,
    selectedTemplateId,
    sarData: initialData,
    defaults,
    useVisualEditor: initialUseVisual,
    visualElements: initialElements,
    visualConfig: initialConfig,
}: Props) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'preview' | 'edit' | 'visual'>('preview');
    const [templateId, setTemplateId] = useState<number>(
        selectedTemplateId ?? templates[0]?.id ?? 0,
    );
    const [data, setData] = useState<SarData>(initialData);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    // Visual Editor State
    const [useVisual, setUseVisual] = useState(initialUseVisual);
    const [config, setConfig] = useState<VisualConfig>(initialConfig);
    const [selectedElementId, setSelectedElementId] = useState<
        string | number | null
    >(null);
    const {
        elements,
        undo,
        redo,
        canUndo,
        canRedo,
        addElement,
        removeElement,
        updateElementStyle,
        updateElementContent,
        setElements,
    } = useVisualEditor(initialElements);

    const activeTemplate =
        templates.find((tpl) => tpl.id === templateId) ?? templates[0];

    useEffect(() => {
        if (useVisual && tab === 'edit') {
            setTab('visual');
        }
    }, [useVisual]);

    const saveSar = () => {
        if (!activeTemplate) {
            return;
        }
        setSaving(true);
        router.put(
            '/teacher/sar',
            {
                form_id: activeTemplate.id,
                data,
                use_visual_editor: useVisual,
                visual_config: config,
                elements: useVisual ? elements : null,
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            },
        );
    };

    const handleAddElement = (type: VisualElement['type'], options?: any) => {
        const defaultStyles: Record<string, any> = {
            text: { width: 200, height: 40, fontSize: 16, color: '#000000' },
            image: { width: 300, height: 200 },
            shape: {
                width: 100,
                height: 100,
                backgroundColor: '#3b82f6',
                borderRadius: 0,
            },
            table: { width: 400, height: 200 },
            chart: { width: 400, height: 300 },
        };

        addElement({
            pageNumber: 1,
            type,
            content: options || {},
            style: {
                x: 100,
                y: 100,
                ...defaultStyles[type],
            },
        });
    };

    const handlePrint = () => {
        if (useVisual) {
            window.print();
        } else {
            setTab('preview');
            setTimeout(() => window.print(), 100);
        }
    };

    const selectedElement =
        elements.find((el) => el.id === selectedElementId) || null;

    if (useVisual && tab === 'visual') {
        return (
            <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background font-sans">
                <Head title={t('Visual Editor - SAR')} />

                <SarVisualToolbar
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onUndo={undo}
                    onRedo={redo}
                    onSave={saveSar}
                    onPrint={handlePrint}
                    saving={saving}
                    zoom={config.zoom}
                    onZoomChange={(zoom) => setConfig({ ...config, zoom })}
                    showGrid={config.showGrid}
                    onGridToggle={() =>
                        setConfig({ ...config, showGrid: !config.showGrid })
                    }
                    onExit={() => {
                        setUseVisual(false);
                        setTab('edit');
                    }}
                />

                <div className="flex flex-1 overflow-hidden">
                    <SarVisualSidebar onAddElement={handleAddElement} />

                    <div className="flex-1 overflow-hidden">
                        <SarVisualCanvas
                            elements={elements}
                            config={config}
                            selectedId={selectedElementId}
                            onSelect={setSelectedElementId}
                            onUpdateStyle={updateElementStyle}
                            onUpdateContent={updateElementContent}
                            onRemove={removeElement}
                        />
                    </div>

                    <SarVisualProperties
                        element={selectedElement}
                        onUpdateStyle={(style) =>
                            selectedElementId &&
                            updateElementStyle(selectedElementId, style)
                        }
                        onUpdateContent={(content) =>
                            selectedElementId &&
                            updateElementContent(selectedElementId, content)
                        }
                        onRemove={() =>
                            selectedElementId &&
                            removeElement(selectedElementId)
                        }
                    />
                </div>
            </div>
        );
    }

    return (
        <>
            <Head title={t('รายงาน SAR')} />

            {/* แถบเครื่องมือด้านบน (ซ่อนตอนพิมพ์) */}
            <div className="mb-6 space-y-4 print:hidden">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                    <div>
                        <h1 className="page-title text-2xl font-semibold">
                            {t('รายงานผลการปฏิบัติงาน (SAR Infographic)')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t(
                                'เลือกเทมเพลต ปรับปรุงข้อมูล และสั่งพิมพ์ออกเป็น Infographic 2 หน้าขนาด A4 ได้ทันที',
                            )}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {!useVisual && (
                            <button
                                type="button"
                                onClick={() =>
                                    setTab(
                                        tab === 'preview' ? 'edit' : 'preview',
                                    )
                                }
                                className="inline-flex h-10 items-center gap-2 border border-input bg-card px-4 text-sm font-medium hover:bg-muted"
                            >
                                {tab === 'preview' ? (
                                    <>
                                        <PencilLine className="size-4" />
                                        {t('แก้ไขข้อมูล')}
                                    </>
                                ) : (
                                    <>
                                        <Eye className="size-4" />
                                        {t('ดูตัวอย่าง Infographic')}
                                    </>
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                setUseVisual(true);
                                setTab('visual');
                            }}
                            className="inline-flex h-10 items-center gap-2 border border-primary bg-primary/5 px-4 text-sm font-semibold text-primary hover:bg-primary/10"
                        >
                            <Layout className="size-4" />
                            {t('Visual Editor (Canva Mode)')}
                        </button>

                        <button
                            type="button"
                            onClick={saveSar}
                            disabled={saving || !activeTemplate}
                            className="inline-flex h-10 items-center gap-2 border border-primary bg-card px-4 text-sm font-semibold text-primary hover:bg-primary/5 disabled:opacity-50"
                        >
                            <Save className="size-4" />
                            {saving ? t('กำลังบันทึก...') : t('บันทึกข้อมูล')}
                        </button>
                        <button
                            type="button"
                            onClick={handlePrint}
                            disabled={!activeTemplate}
                            className="inline-flex h-10 items-center gap-2 bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-[#4c1d95] disabled:opacity-50"
                        >
                            <Printer className="size-4" />
                            {t('พิมพ์ / บันทึก PDF')}
                        </button>
                    </div>
                </div>

                {/* เลือกเทมเพลต */}
                {templates.length > 0 ? (
                    <div className="border border-border bg-card p-4">
                        <p className="mb-3 text-sm font-semibold text-foreground">
                            {t('เลือกเทมเพลตรายงาน SAR')}
                        </p>
                        <div className="grid gap-3 md:grid-cols-3">
                            {templates.map((tpl) => {
                                const selected = tpl.id === activeTemplate?.id;
                                return (
                                    <button
                                        key={tpl.id}
                                        type="button"
                                        onClick={() => setTemplateId(tpl.id)}
                                        className={cn(
                                            'flex flex-col items-start gap-2 border p-3.5 text-left transition-colors',
                                            selected
                                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                                : 'border-border bg-card hover:bg-muted/40',
                                        )}
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <span className="text-sm font-semibold text-foreground">
                                                {tpl.formTitle}
                                            </span>
                                            {selected && (
                                                <Check className="size-4 shrink-0 text-primary" />
                                            )}
                                        </div>
                                        {tpl.description && (
                                            <p className="line-clamp-2 text-xs text-muted-foreground">
                                                {tpl.description}
                                            </p>
                                        )}
                                        <div className="mt-1 flex items-center gap-1.5">
                                            <span
                                                className="size-4 border border-black/15"
                                                style={{
                                                    backgroundColor:
                                                        tpl.themeConfig.primary,
                                                }}
                                            />
                                            <span
                                                className="size-4 border border-black/15"
                                                style={{
                                                    backgroundColor:
                                                        tpl.themeConfig.pill,
                                                }}
                                            />
                                            <span
                                                className="size-4 border border-black/15"
                                                style={{
                                                    backgroundColor:
                                                        tpl.themeConfig.sec1_bg,
                                                }}
                                            />
                                            <span
                                                className="size-4 border border-black/15"
                                                style={{
                                                    backgroundColor:
                                                        tpl.themeConfig.sec2_bg,
                                                }}
                                            />
                                            <span
                                                className="size-4 border border-black/15"
                                                style={{
                                                    backgroundColor:
                                                        tpl.themeConfig.sec3_bg,
                                                }}
                                            />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="border border-amber-500 bg-amber-400 p-4 text-sm text-amber-950">
                        {t('ยังไม่มีเทมเพลต SAR ที่เปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ')}
                    </div>
                )}
            </div>

            {/* เนื้อหาหลัก: Preview หรือ Edit */}
            {activeTemplate && tab === 'preview' && (
                <div className="overflow-x-auto pb-8 print:overflow-visible print:pb-0">
                    <div className="sar-print-page">
                        <SarInfographic template={activeTemplate} data={data} />
                    </div>
                </div>
            )}

            {activeTemplate && tab === 'edit' && (
                <div className="space-y-6 pb-10 print:hidden">
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={() => setData(defaults)}
                            className="inline-flex h-9 items-center gap-2 border border-input bg-card px-3 text-xs font-medium hover:bg-muted"
                        >
                            <RotateCcw className="size-3.5" />
                            {t('ดึงข้อมูลล่าสุดจากระบบใหม่')}
                        </button>
                    </div>

                    {/* ตอนที่ 1 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 1 ข้อมูลเบื้องต้น
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    ปีการศึกษา
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.academicYear}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            academicYear: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    ชื่อ-สกุล
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.fullName}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            fullName: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    ตำแหน่ง / วิทยฐานะ
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.positionTitle}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            positionTitle: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    อายุราชการ
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.serviceDuration}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            serviceDuration: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    คุณวุฒิการศึกษา
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.education}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            education: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    วิชาเอก/สาขา
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.major}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            major: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    สถาบัน
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.institution}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            institution: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    กลุ่มสาระการเรียนรู้
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.department}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            department: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                รูปประจำตัวในรายงาน SAR (อัปโหลดเปลี่ยนใหม่ได้)
                            </label>
                            <div className="flex items-center gap-3">
                                <label className="inline-flex h-9 cursor-pointer items-center gap-2 border border-input bg-muted/40 px-3 text-xs font-medium hover:bg-muted">
                                    <Upload className="size-3.5" />
                                    {uploading
                                        ? 'กำลังอัปโหลด...'
                                        : 'อัปโหลดรูปภาพ'}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) {
                                                void handlePhotoUpload(
                                                    f,
                                                    'profile',
                                                );
                                            }
                                        }}
                                    />
                                </label>
                                {data.profilePhoto && (
                                    <img
                                        src={data.profilePhoto}
                                        alt="Preview"
                                        className="size-10 border object-cover"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    1.2 ผลงาน/รางวัล ภาคเรียนที่ 1 (บรรทัดละข้อ)
                                </label>
                                <textarea
                                    rows={4}
                                    className={textareaCls}
                                    value={data.awardsTerm1.join('\n')}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            awardsTerm1: e.target.value
                                                .split('\n')
                                                .filter((x) => x.trim() !== ''),
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    1.2 ผลงาน/รางวัล ภาคเรียนที่ 2 (บรรทัดละข้อ)
                                </label>
                                <textarea
                                    rows={4}
                                    className={textareaCls}
                                    value={data.awardsTerm2.join('\n')}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            awardsTerm2: e.target.value
                                                .split('\n')
                                                .filter((x) => x.trim() !== ''),
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    1.3 ความภาคภูมิใจในปีการศึกษา
                                </label>
                                <textarea
                                    rows={4}
                                    className={textareaCls}
                                    value={data.pride}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            pride: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>
                    </section>

                    {/* ตอนที่ 2 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 2 การปฏิบัติงานตามที่ได้รับมอบหมาย
                        </h2>
                        <div className="grid gap-6 lg:grid-cols-2">
                            <TeachingEditor
                                label="ภาคเรียนที่ 1 (วิชา / กิจกรรม)"
                                rows={data.term1Teaching}
                                onChange={(rows) =>
                                    setData({ ...data, term1Teaching: rows })
                                }
                            />
                            <TeachingEditor
                                label="ภาคเรียนที่ 2 (วิชา / กิจกรรม)"
                                rows={data.term2Teaching}
                                onChange={(rows) =>
                                    setData({ ...data, term2Teaching: rows })
                                }
                            />
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    2.2 ครูที่ปรึกษาระดับชั้น
                                </label>
                                <input
                                    className={inputCls}
                                    value={data.advisorClass}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            advisorClass: e.target.value,
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    2.4 งานโครงการ/กิจกรรมที่รับผิดชอบ
                                    (บรรทัดละโครงการ)
                                </label>
                                <textarea
                                    rows={3}
                                    className={textareaCls}
                                    value={data.projects.join('\n')}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            projects: e.target.value
                                                .split('\n')
                                                .filter((x) => x.trim() !== ''),
                                        })
                                    }
                                />
                            </div>
                        </div>

                        {/* รูปภาพกิจกรรมสูงสุด 3 รูป */}
                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                รูปภาพประกอบกิจกรรม (สูงสุด 3 รูป)
                            </label>
                            <div className="flex flex-wrap items-center gap-3">
                                {data.activityPhotos.length < 3 && (
                                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 border border-input bg-muted/40 px-3 text-xs font-medium hover:bg-muted">
                                        <Upload className="size-3.5" />
                                        เพิ่มรูปกิจกรรม
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                    void handlePhotoUpload(
                                                        f,
                                                        'activity',
                                                    );
                                                }
                                            }}
                                        />
                                    </label>
                                )}
                                {data.activityPhotos.map((url, idx) => (
                                    <div
                                        key={idx}
                                        className="relative border border-border"
                                    >
                                        <img
                                            src={url}
                                            alt=""
                                            className="h-16 w-24 object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setData({
                                                    ...data,
                                                    activityPhotos:
                                                        data.activityPhotos.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                })
                                            }
                                            className="absolute top-0 right-0 bg-destructive p-0.5 text-white"
                                        >
                                            <Trash2 className="size-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* ตอนที่ 3 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 3 การพัฒนางานและการพัฒนาตนเอง
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    3.1 การพัฒนาตนเอง / อบรม (บรรทัดละรายการ)
                                </label>
                                <textarea
                                    rows={4}
                                    className={textareaCls}
                                    value={data.selfDevelopment.join('\n')}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            selfDevelopment: e.target.value
                                                .split('\n')
                                                .filter((x) => x.trim() !== ''),
                                        })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">
                                    3.2 งานวิจัยและงานวิจัยในชั้นเรียน (บรรทัดละรายการ)
                                </label>
                                <textarea
                                    rows={4}
                                    className={textareaCls}
                                    value={data.research.join('\n')}
                                    onChange={(e) =>
                                        setData({
                                            ...data,
                                            research: e.target.value
                                                .split('\n')
                                                .filter((x) => x.trim() !== ''),
                                        })
                                    }
                                />
                            </div>
                        </div>
                    </section>

                    {/* ตอนที่ 4 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 4 ผลการปฏิบัติงานตามหน้าที่และภารกิจ
                        </h2>
                        <div>
                            <label className="mb-1 block text-xs font-medium">
                                4.1 ระดับผลการประเมินตนเอง / ในระบบ
                            </label>
                            <input
                                className={cn(inputCls, 'max-w-sm')}
                                value={data.selfEvalText}
                                onChange={(e) =>
                                    setData({
                                        ...data,
                                        selfEvalText: e.target.value,
                                    })
                                }
                            />
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                            {data.specialDuties.map((g, idx) => (
                                <div
                                    key={idx}
                                    className="space-y-2 border border-border p-3"
                                >
                                    <p className="text-xs font-semibold">
                                        4.2.{idx + 1} {g.category}
                                    </p>
                                    <select
                                        className={inputCls}
                                        value={g.rating}
                                        onChange={(e) => {
                                            const next = [
                                                ...data.specialDuties,
                                            ];
                                            next[idx] = {
                                                ...g,
                                                rating: e.target
                                                    .value as SarData['specialDuties'][number]['rating'],
                                            };
                                            setData({
                                                ...data,
                                                specialDuties: next,
                                            });
                                        }}
                                    >
                                        <option value="ดีมาก">ดีมาก</option>
                                        <option value="ดี">ดี</option>
                                        <option value="พอใช้">พอใช้</option>
                                        <option value="ควรพัฒนา">ควรพัฒนา</option>
                                    </select>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* ตอนที่ 5 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 5 ผลสัมฤทธิ์ทางการเรียนและคุณภาพนักเรียน
                        </h2>
                        <div className="grid gap-6 lg:grid-cols-2">
                            <AchievementEditor
                                label="ภาคเรียนที่ 1"
                                rows={data.achievementTerm1}
                                onChange={(rows) =>
                                    setData({ ...data, achievementTerm1: rows })
                                }
                            />
                            <AchievementEditor
                                label="ภาคเรียนที่ 2"
                                rows={data.achievementTerm2}
                                onChange={(rows) =>
                                    setData({ ...data, achievementTerm2: rows })
                                }
                            />
                        </div>
                    </section>

                    {/* ตอนที่ 6 */}
                    <section className="space-y-4 border border-border bg-card p-5">
                        <h2 className="text-base font-semibold">
                            ตอนที่ 6 แนวทางการพัฒนาคุณภาพนักเรียน
                        </h2>
                        <textarea
                            rows={3}
                            className={textareaCls}
                            value={data.improvementPlan}
                            onChange={(e) =>
                                setData({
                                    ...data,
                                    improvementPlan: e.target.value,
                                })
                            }
                        />
                    </section>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={saveSar}
                            disabled={saving}
                            className="inline-flex h-10 items-center gap-2 bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-[#4c1d95]"
                        >
                            <Save className="size-4" />
                            {saving ? 'กำลังบันทึก...' : 'บันทึกและดูตัวอย่าง'}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

function TeachingEditor({
    label,
    rows,
    onChange,
}: {
    label: string;
    rows: SarData['term1Teaching'];
    onChange: (rows: SarData['term1Teaching']) => void;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">{label}</p>
                <button
                    type="button"
                    onClick={() =>
                        onChange([...rows, { subject: '', hours: 2 }])
                    }
                    className="inline-flex items-center gap-1 border border-input px-2 py-1 text-xs hover:bg-muted"
                >
                    <Plus className="size-3" /> เพิ่มวิชา
                </button>
            </div>
            {rows.map((r, i) => (
                <div key={i} className="flex gap-2">
                    <input
                        placeholder="ชื่อวิชา / กิจกรรม"
                        className={inputCls}
                        value={r.subject}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = { ...r, subject: e.target.value };
                            onChange(next);
                        }}
                    />
                    <input
                        type="number"
                        placeholder="คาบ"
                        className={cn(inputCls, 'w-24')}
                        value={r.hours}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = { ...r, hours: Number(e.target.value) };
                            onChange(next);
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => onChange(rows.filter((_, j) => j !== i))}
                        className="border border-input px-2 text-destructive hover:bg-red-50"
                    >
                        <Trash2 className="size-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}

function AchievementEditor({
    label,
    rows,
    onChange,
}: {
    label: string;
    rows: SarData['achievementTerm1'];
    onChange: (rows: SarData['achievementTerm1']) => void;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">{label}</p>
                <button
                    type="button"
                    onClick={() =>
                        onChange([
                            ...rows,
                            { code: '', students: 0, pass3Up: 0, fail: 0 },
                        ])
                    }
                    className="inline-flex items-center gap-1 border border-input px-2 py-1 text-xs hover:bg-muted"
                >
                    <Plus className="size-3" /> เพิ่มรหัสวิชา
                </button>
            </div>
            {rows.map((r, i) => (
                <div
                    key={i}
                    className="grid grid-cols-[1fr_70px_80px_80px_36px] gap-2"
                >
                    <input
                        placeholder="รหัสวิชา"
                        className={inputCls}
                        value={r.code}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = { ...r, code: e.target.value };
                            onChange(next);
                        }}
                    />
                    <input
                        type="number"
                        placeholder="คน"
                        className={inputCls}
                        value={r.students}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = {
                                ...r,
                                students: Number(e.target.value),
                            };
                            onChange(next);
                        }}
                    />
                    <input
                        type="number"
                        step="0.01"
                        placeholder=">=3 (%)"
                        className={inputCls}
                        value={r.pass3Up}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = {
                                ...r,
                                pass3Up: Number(e.target.value),
                            };
                            onChange(next);
                        }}
                    />
                    <input
                        type="number"
                        step="0.01"
                        placeholder="ไม่ผ่าน (%)"
                        className={inputCls}
                        value={r.fail}
                        onChange={(e) => {
                            const next = [...rows];
                            next[i] = { ...r, fail: Number(e.target.value) };
                            onChange(next);
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => onChange(rows.filter((_, j) => j !== i))}
                        className="flex items-center justify-center border border-input text-destructive hover:bg-red-50"
                    >
                        <Trash2 className="size-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}
