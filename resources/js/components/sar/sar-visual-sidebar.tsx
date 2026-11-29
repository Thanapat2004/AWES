import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Type,
    Image as ImageIcon,
    Square,
    Table as TableIcon,
    BarChart,
    LayoutTemplate,
    Search,
    Plus,
    X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
    onAddElement: (
        type: 'text' | 'image' | 'table' | 'chart' | 'shape',
        options?: any,
    ) => void;
};

export function SarVisualSidebar({ onAddElement }: Props) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = React.useState<
        'elements' | 'templates' | 'uploads'
    >('elements');

    return (
        <div className="flex h-full w-72 flex-col overflow-hidden border-r border-border bg-card">
            <div className="flex border-b border-border">
                <button
                    onClick={() => setActiveTab('elements')}
                    className={cn(
                        'flex flex-1 flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors',
                        activeTab === 'elements'
                            ? 'border-b-2 border-primary bg-primary/5 text-primary'
                            : 'text-muted-foreground hover:bg-muted',
                    )}
                >
                    <Plus className="size-4" />
                    องค์ประกอบ
                </button>
                <button
                    onClick={() => setActiveTab('templates')}
                    className={cn(
                        'flex flex-1 flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors',
                        activeTab === 'templates'
                            ? 'border-b-2 border-primary bg-primary/5 text-primary'
                            : 'text-muted-foreground hover:bg-muted',
                    )}
                >
                    <LayoutTemplate className="size-4" />
                    เทมเพลต
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
                {activeTab === 'elements' && (
                    <div className="space-y-6">
                        <section>
                            <h3 className="mb-3 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                                พื้นฐาน
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                                <ElementButton
                                    icon={<Type className="size-5" />}
                                    label="ข้อความ"
                                    onClick={() =>
                                        onAddElement('text', {
                                            text: 'คลิกเพื่อแก้ไขข้อความ',
                                        })
                                    }
                                />
                                <ElementButton
                                    icon={<ImageIcon className="size-5" />}
                                    label="รูปภาพ"
                                    onClick={() =>
                                        onAddElement('image', {
                                            url: 'https://via.placeholder.com/150',
                                        })
                                    }
                                />
                                <ElementButton
                                    icon={<Square className="size-5" />}
                                    label="รูปร่าง"
                                    onClick={() =>
                                        onAddElement('shape', { shape: 'rect' })
                                    }
                                />
                                <ElementButton
                                    icon={<TableIcon className="size-5" />}
                                    label="ตาราง"
                                    onClick={() => onAddElement('table')}
                                />
                                <ElementButton
                                    icon={<BarChart className="size-5" />}
                                    label="กราฟ"
                                    onClick={() => onAddElement('chart')}
                                />
                            </div>
                        </section>

                        <section>
                            <h3 className="mb-3 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                                รูปร่างยอดนิยม
                            </h3>
                            <div className="grid grid-cols-4 gap-2">
                                <button
                                    onClick={() =>
                                        onAddElement('shape', { shape: 'rect' })
                                    }
                                    className="flex aspect-square items-center justify-center rounded border border-border hover:border-primary hover:bg-primary/5"
                                >
                                    <div className="size-6 bg-muted-foreground/30" />
                                </button>
                                <button
                                    onClick={() =>
                                        onAddElement('shape', {
                                            shape: 'circle',
                                        })
                                    }
                                    className="flex aspect-square items-center justify-center rounded border border-border hover:border-primary hover:bg-primary/5"
                                >
                                    <div className="size-6 rounded-full bg-muted-foreground/30" />
                                </button>
                                <button
                                    onClick={() =>
                                        onAddElement('shape', { shape: 'rect' })
                                    }
                                    className="flex aspect-square items-center justify-center rounded border border-border hover:border-primary hover:bg-primary/5"
                                >
                                    <div className="size-6 rotate-45 rounded-sm bg-muted-foreground/30" />
                                </button>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'templates' && (
                    <div className="space-y-4">
                        <div className="relative">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                className="w-full rounded-full border-none bg-muted/50 py-2 pr-4 pl-9 text-sm focus:ring-1 focus:ring-primary"
                                placeholder="ค้นหาเทมเพลต..."
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            {[
                                'Modern',
                                'Minimal',
                                'Academic',
                                'Government',
                            ].map((name) => (
                                <div
                                    key={name}
                                    className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border border-border bg-muted transition-colors hover:border-primary"
                                >
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-lg">
                                            ใช้งาน
                                        </button>
                                    </div>
                                    <div className="p-3">
                                        <div className="mb-2 h-4 w-full rounded bg-muted-foreground/20" />
                                        <div className="mb-4 h-3 w-2/3 rounded bg-muted-foreground/10" />
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="h-20 rounded bg-muted-foreground/5" />
                                            <div className="h-20 rounded bg-muted-foreground/5" />
                                        </div>
                                    </div>
                                    <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/20 to-transparent p-2">
                                        <span className="text-[10px] font-bold text-card-foreground">
                                            {name} SAR
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function ElementButton({
    icon,
    label,
    onClick,
}: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className="group flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-4 transition-all hover:border-primary hover:bg-primary/5"
        >
            <div className="text-muted-foreground transition-colors group-hover:text-primary">
                {icon}
            </div>
            <span className="text-[11px] font-medium text-foreground">
                {label}
            </span>
        </button>
    );
}
