import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { VisualElement, VisualConfig } from '@/types/sar';
import {
    Move,
    Type,
    Image as ImageIcon,
    Table as TableIcon,
    BarChart,
    Square,
    Layers,
    Trash2,
    Copy,
    ChevronUp,
    ChevronDown,
    Settings2,
} from 'lucide-react';

type Props = {
    elements: VisualElement[];
    config: VisualConfig;
    selectedId: string | number | null;
    onSelect: (id: string | number | null) => void;
    onUpdateStyle: (id: string | number, style: any) => void;
    onUpdateContent: (id: string | number, content: any) => void;
    onRemove: (id: string | number) => void;
};

export function SarVisualCanvas({
    elements,
    config,
    selectedId,
    onSelect,
    onUpdateStyle,
    onUpdateContent,
    onRemove,
}: Props) {
    const { t } = useTranslation();
    const [dragState, setDragState] = useState<{
        id: string | number;
        startX: number;
        startY: number;
        initialX: number;
        initialY: number;
    } | null>(null);
    const canvasRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent, el: VisualElement) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        onSelect(el.id);

        setDragState({
            id: el.id,
            startX: e.clientX,
            startY: e.clientY,
            initialX: el.style.x,
            initialY: el.style.y,
        });
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!dragState) return;

            const dx = (e.clientX - dragState.startX) / config.zoom;
            const dy = (e.clientY - dragState.startY) / config.zoom;

            onUpdateStyle(dragState.id, {
                x: Math.round(dragState.initialX + dx),
                y: Math.round(dragState.initialY + dy),
            });
        };

        const handleMouseUp = () => {
            setDragState(null);
        };

        if (dragState) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [dragState, config.zoom, onUpdateStyle]);

    // A4 dimensions in pixels at 96 DPI: 794 x 1123
    const a4Width = 794;
    const a4Height = 1123;

    return (
        <div
            className="relative flex min-h-full flex-col items-center gap-10 overflow-auto bg-muted/30 p-10"
            onClick={() => onSelect(null)}
        >
            {[1, 2].map((page) => (
                <div
                    key={page}
                    className="relative border border-border bg-white shadow-2xl"
                    style={{
                        width: a4Width * config.zoom,
                        height: a4Height * config.zoom,
                        minWidth: a4Width * config.zoom,
                        minHeight: a4Height * config.zoom,
                    }}
                >
                    <div
                        className="absolute top-0 left-0 origin-top-left"
                        style={{ transform: `scale(${config.zoom})` }}
                    >
                        {/* Page Content Grid */}
                        {config.showGrid && (
                            <div
                                className="pointer-events-none absolute inset-0 opacity-10"
                                style={{
                                    backgroundImage:
                                        'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
                                    backgroundSize: '20px 20px',
                                    width: a4Width,
                                    height: a4Height,
                                }}
                            />
                        )}

                        {/* Elements */}
                        {elements
                            .filter((el) => el.pageNumber === page)
                            .map((el) => (
                                <div
                                    key={el.id}
                                    className={cn(
                                        'group absolute cursor-move',
                                        selectedId === el.id &&
                                            'ring-2 ring-primary ring-offset-1',
                                    )}
                                    style={{
                                        left: el.style.x,
                                        top: el.style.y,
                                        width: el.style.width,
                                        height: el.style.height,
                                        zIndex: el.zIndex,
                                        rotate: `${el.style.rotate || 0}deg`,
                                        opacity: el.style.opacity ?? 1,
                                    }}
                                    onMouseDown={(e) => handleMouseDown(e, el)}
                                >
                                    {el.type === 'text' && (
                                        <div
                                            className="h-full w-full p-1 outline-none"
                                            style={{
                                                fontSize:
                                                    el.style.fontSize || 14,
                                                fontWeight:
                                                    el.style.fontWeight ||
                                                    'normal',
                                                color: el.style.color || '#000',
                                                textAlign:
                                                    (el.style
                                                        .textAlign as any) ||
                                                    'left',
                                                fontFamily: 'Kanit, sans-serif',
                                            }}
                                            contentEditable
                                            suppressContentEditableWarning
                                            onBlur={(e) =>
                                                onUpdateContent(el.id, {
                                                    text: e.target.innerText,
                                                })
                                            }
                                        >
                                            {el.content.text}
                                        </div>
                                    )}

                                    {el.type === 'image' && (
                                        <img
                                            src={el.content.url}
                                            alt=""
                                            className="pointer-events-none h-full w-full object-cover"
                                        />
                                    )}

                                    {el.type === 'shape' && (
                                        <div
                                            className="h-full w-full"
                                            style={{
                                                backgroundColor:
                                                    el.style.backgroundColor ||
                                                    '#ddd',
                                                borderRadius:
                                                    el.content.shape ===
                                                    'circle'
                                                        ? '50%'
                                                        : el.style
                                                              .borderRadius ||
                                                          0,
                                                border: `${el.style.borderWidth || 0}px ${el.style.borderStyle || 'solid'} ${el.style.borderColor || '#000'}`,
                                            }}
                                        />
                                    )}

                                    {selectedId === el.id && (
                                        <div className="absolute -top-10 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded bg-primary px-2 py-1 text-xs whitespace-nowrap text-primary-foreground shadow-lg">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onRemove(el.id);
                                                }}
                                                className="rounded p-1 hover:bg-primary-foreground/20"
                                            >
                                                <Trash2 className="size-3" />
                                            </button>
                                            <div className="mx-1 h-3 w-px bg-primary-foreground/30" />
                                            <span>
                                                {Math.round(el.style.x)},{' '}
                                                {Math.round(el.style.y)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))}
                    </div>

                    {/* Page Number Indicator */}
                    <div className="absolute top-0 -left-12 text-lg font-bold text-muted-foreground">
                        {page}
                    </div>
                </div>
            ))}
        </div>
    );
}
