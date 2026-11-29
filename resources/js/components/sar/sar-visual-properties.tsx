import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Type,
    Palette,
    Layout,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Bold,
    Italic,
    Layers,
    Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VisualElement } from '@/types/sar';

type Props = {
    element: VisualElement | null;
    onUpdateStyle: (style: any) => void;
    onUpdateContent: (content: any) => void;
    onRemove: () => void;
};

export function SarVisualProperties({
    element,
    onUpdateStyle,
    onUpdateContent,
    onRemove,
}: Props) {
    if (!element) {
        return (
            <div className="flex w-64 flex-col items-center justify-center border-l border-border bg-card p-6 text-center">
                <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
                    <Layers className="size-8 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-bold text-muted-foreground">
                    เลือกองค์ประกอบ
                </p>
                <p className="mt-1 text-xs text-muted-foreground/60">
                    เพื่อแก้ไขสไตล์และคุณสมบัติ
                </p>
            </div>
        );
    }

    return (
        <div className="flex h-full w-64 flex-col overflow-hidden border-l border-border bg-card">
            <div className="flex items-center justify-between border-b border-border p-4">
                <h3 className="text-sm font-bold">คุณสมบัติ</h3>
                <button
                    onClick={onRemove}
                    className="rounded p-1.5 text-destructive transition-colors hover:bg-destructive/10"
                >
                    <Trash2 className="size-4" />
                </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-4">
                <section>
                    <h4 className="mb-3 flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                        <Layout className="size-3" /> ตำแหน่งและขนาด
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                        <PropertyField
                            label="X"
                            value={element.style.x}
                            onChange={(v) => onUpdateStyle({ x: parseInt(v) })}
                        />
                        <PropertyField
                            label="Y"
                            value={element.style.y}
                            onChange={(v) => onUpdateStyle({ y: parseInt(v) })}
                        />
                        <PropertyField
                            label="กว้าง"
                            value={element.style.width}
                            onChange={(v) =>
                                onUpdateStyle({ width: parseInt(v) })
                            }
                        />
                        <PropertyField
                            label="สูง"
                            value={element.style.height}
                            onChange={(v) =>
                                onUpdateStyle({ height: parseInt(v) })
                            }
                        />
                    </div>
                </section>

                {element.type === 'text' && (
                    <section className="space-y-4">
                        <h4 className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                            <Type className="size-3" /> ข้อความ
                        </h4>
                        <div>
                            <label className="mb-1.5 block text-[11px] font-medium">
                                ขนาดตัวอักษร
                            </label>
                            <input
                                type="number"
                                className="w-full rounded border-none bg-muted px-2 py-1.5 text-sm"
                                value={element.style.fontSize || 14}
                                onChange={(e) =>
                                    onUpdateStyle({
                                        fontSize: parseInt(e.target.value),
                                    })
                                }
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[11px] font-medium">
                                สี
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    className="size-8 border-none bg-transparent p-0"
                                    value={element.style.color || '#000000'}
                                    onChange={(e) =>
                                        onUpdateStyle({ color: e.target.value })
                                    }
                                />
                                <input
                                    type="text"
                                    className="flex-1 rounded border-none bg-muted px-2 py-1.5 font-mono text-xs"
                                    value={element.style.color || '#000000'}
                                    onChange={(e) =>
                                        onUpdateStyle({ color: e.target.value })
                                    }
                                />
                            </div>
                        </div>
                        <div className="flex gap-1">
                            <ToolbarButton
                                active={element.style.textAlign === 'left'}
                                onClick={() =>
                                    onUpdateStyle({ textAlign: 'left' })
                                }
                                icon={<AlignLeft className="size-4" />}
                            />
                            <ToolbarButton
                                active={element.style.textAlign === 'center'}
                                onClick={() =>
                                    onUpdateStyle({ textAlign: 'center' })
                                }
                                icon={<AlignCenter className="size-4" />}
                            />
                            <ToolbarButton
                                active={element.style.textAlign === 'right'}
                                onClick={() =>
                                    onUpdateStyle({ textAlign: 'right' })
                                }
                                icon={<AlignRight className="size-4" />}
                            />
                        </div>
                    </section>
                )}

                {element.type === 'shape' && (
                    <section className="space-y-4">
                        <h4 className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase">
                            <Palette className="size-3" /> สไตล์
                        </h4>
                        <div>
                            <label className="mb-1.5 block text-[11px] font-medium">
                                สีพื้นหลัง
                            </label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    className="size-8 border-none bg-transparent p-0"
                                    value={
                                        element.style.backgroundColor ||
                                        '#dddddd'
                                    }
                                    onChange={(e) =>
                                        onUpdateStyle({
                                            backgroundColor: e.target.value,
                                        })
                                    }
                                />
                                <input
                                    type="text"
                                    className="flex-1 rounded border-none bg-muted px-2 py-1.5 font-mono text-xs"
                                    value={
                                        element.style.backgroundColor ||
                                        '#dddddd'
                                    }
                                    onChange={(e) =>
                                        onUpdateStyle({
                                            backgroundColor: e.target.value,
                                        })
                                    }
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[11px] font-medium">
                                ขอบโค้ง
                            </label>
                            <input
                                type="range"
                                min="0"
                                max="100"
                                className="w-full accent-primary"
                                value={element.style.borderRadius || 0}
                                onChange={(e) =>
                                    onUpdateStyle({
                                        borderRadius: parseInt(e.target.value),
                                    })
                                }
                            />
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

function PropertyField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: any;
    onChange: (v: string) => void;
}) {
    return (
        <div className="space-y-1">
            <label className="text-[10px] font-bold text-muted-foreground">
                {label}
            </label>
            <input
                type="number"
                className="w-full rounded border-none bg-muted px-2 py-1 text-sm font-medium"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    );
}

function ToolbarButton({
    icon,
    onClick,
    active,
}: {
    icon: React.ReactNode;
    onClick: () => void;
    active?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            className={cn(
                'flex flex-1 items-center justify-center rounded p-2 transition-colors',
                active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80',
            )}
        >
            {icon}
        </button>
    );
}
