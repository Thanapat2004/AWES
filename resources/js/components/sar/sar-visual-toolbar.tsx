import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Undo2,
    Redo2,
    Save,
    Printer,
    Plus,
    Minus,
    Grid,
    ChevronDown,
    Share2,
    Eye,
    Layout,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onSave: () => void;
    onPrint: () => void;
    saving: boolean;
    zoom: number;
    onZoomChange: (zoom: number) => void;
    showGrid: boolean;
    onGridToggle: () => void;
    onExit: () => void;
};

export function SarVisualToolbar({
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onSave,
    onPrint,
    saving,
    zoom,
    onZoomChange,
    showGrid,
    onGridToggle,
    onExit,
}: Props) {
    const { t } = useTranslation();

    return (
        <div className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 shadow-sm">
            <div className="flex items-center gap-4">
                <button
                    onClick={onExit}
                    className="flex items-center gap-2 rounded p-2 transition-colors hover:bg-muted"
                >
                    <Layout className="size-5 text-primary" />
                    <span className="hidden text-sm font-bold sm:inline">
                        Visual Editor
                    </span>
                </button>

                <div className="mx-1 h-6 w-px bg-border" />

                <div className="flex items-center gap-1">
                    <ToolbarButton
                        icon={<Undo2 className="size-4" />}
                        onClick={onUndo}
                        disabled={!canUndo}
                        tooltip="Undo (Ctrl+Z)"
                    />
                    <ToolbarButton
                        icon={<Redo2 className="size-4" />}
                        onClick={onRedo}
                        disabled={!canRedo}
                        tooltip="Redo (Ctrl+Y)"
                    />
                </div>

                <div className="mx-1 h-6 w-px bg-border" />

                <div className="flex items-center gap-1">
                    <ToolbarButton
                        icon={<Minus className="size-4" />}
                        onClick={() => onZoomChange(Math.max(0.1, zoom - 0.1))}
                    />
                    <button className="w-16 rounded py-1 text-xs font-medium hover:bg-muted">
                        {Math.round(zoom * 100)}%
                    </button>
                    <ToolbarButton
                        icon={<Plus className="size-4" />}
                        onClick={() => onZoomChange(Math.min(3, zoom + 0.1))}
                    />
                    <ToolbarButton
                        icon={
                            <Grid
                                className={cn(
                                    'size-4',
                                    showGrid && 'text-primary',
                                )}
                            />
                        }
                        onClick={onGridToggle}
                        active={showGrid}
                    />
                </div>
            </div>

            <div className="flex items-center gap-2">
                <div className="mr-4 hidden flex-col items-end md:flex">
                    <span className="text-[10px] font-bold tracking-tighter text-muted-foreground uppercase">
                        สถานะการบันทึก
                    </span>
                    <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                        <div className="size-1.5 animate-pulse rounded-full bg-green-500" />
                        บันทึกแล้ว
                    </span>
                </div>

                <button
                    onClick={onSave}
                    disabled={saving}
                    className="flex h-9 items-center gap-2 rounded bg-muted px-4 text-sm font-semibold transition-colors hover:bg-muted/80 disabled:opacity-50"
                >
                    <Save className="size-4" />
                    {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>

                <button
                    onClick={onPrint}
                    className="flex h-9 items-center gap-2 rounded bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 active:scale-95"
                >
                    <Printer className="size-4" />
                    พิมพ์ / PDF
                </button>
            </div>
        </div>
    );
}

function ToolbarButton({
    icon,
    onClick,
    disabled = false,
    active = false,
    tooltip,
}: {
    icon: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    active?: boolean;
    tooltip?: string;
}) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            title={tooltip}
            className={cn(
                'rounded p-2 transition-all',
                active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                disabled &&
                    'cursor-not-allowed opacity-30 hover:bg-transparent',
            )}
        >
            {icon}
        </button>
    );
}
