import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { StatusCounts } from '@/types/supervisor-dashboard';
import { STAGES, stageCount } from './chart-kit';
import type { StageKey } from './chart-kit';

const C = 120; // centre of the 240×240 drawing
const R = 84; // outer radius
const IN = 50; // inner radius (the hole)
const POP = 8; // how far the selected slice grows
const GAP = 0.012; // radians between slices (the 2px surface gap)

/** SVG path of a ring sector from angle a0 to a1 (0 = 12 o'clock, clockwise). */
function sector(a0: number, a1: number, r0: number, r1: number): string {
    const pt = (a: number, r: number) =>
        `${C + r * Math.sin(a)} ${C - r * Math.cos(a)}`;
    const large = a1 - a0 > Math.PI ? 1 : 0;

    return [
        `M ${pt(a0, r1)}`,
        `A ${r1} ${r1} 0 ${large} 1 ${pt(a1, r1)}`,
        `L ${pt(a1, r0)}`,
        `A ${r0} ${r0} 0 ${large} 0 ${pt(a0, r0)}`,
        'Z',
    ].join(' ');
}

/**
 * Interactive donut of the school's evaluation status (same four stages and colours as the bars):
 * pick a stage in the select or click / hover a slice — it pops out with an outer ring and the centre
 * shows its head count and share. Real counts only (`totals`).
 */
export function StatusDonut({ totals }: { totals: StatusCounts }) {
    const { t } = useTranslation();
    const slices = STAGES.map((s) => ({ ...s, n: stageCount(totals, s.key) }));
    const total = slices.reduce((sum, s) => sum + s.n, 0);
    const [active, setActive] = useState<StageKey>(
        slices.find((s) => s.n > 0)?.key ?? 'not_started',
    );
    const current = slices.find((s) => s.key === active) ?? slices[0];
    const share = total > 0 ? Math.round((current.n / total) * 1000) / 10 : 0;

    let angle = 0;
    const drawn = slices
        .filter((s) => s.n > 0)
        .map((s) => {
            const sweep = (s.n / total) * Math.PI * 2;
            const a0 = angle;
            angle += sweep;
            const pad = sweep >= Math.PI * 2 - 0.001 ? 0 : GAP;

            return { ...s, a0: a0 + pad / 2, a1: angle - pad / 2 };
        });

    return (
        <div className="flex flex-col">
            <div className="flex justify-end">
                <Select
                    value={active}
                    onValueChange={(v) => setActive(v as StageKey)}
                >
                    <SelectTrigger
                        className="w-full sm:w-60"
                        aria-label={t('เลือกสถานะ')}
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {slices.map((s) => (
                            <SelectItem key={s.key} value={s.key}>
                                <span
                                    className="size-3 shrink-0 rounded-sm"
                                    style={{ background: s.color }}
                                />
                                {t(s.label)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="flex items-center justify-center py-4">
                {total === 0 ? (
                    <p className="py-16 text-sm text-muted-foreground">
                        {t('ยังไม่มีข้อมูลแบบประเมิน')}
                    </p>
                ) : (
                    <svg
                        viewBox="0 0 240 240"
                        className="w-full max-w-[280px]"
                        role="img"
                        aria-label={slices
                            .map((s) =>
                                t('{{label}} {{n}} คน', {
                                    label: t(s.label),
                                    n: s.n,
                                }),
                            )
                            .join(', ')}
                    >
                        {drawn.map((s) => {
                            const on = s.key === active;

                            return (
                                <g
                                    key={s.key}
                                    onClick={() => setActive(s.key)}
                                    onMouseEnter={() => setActive(s.key)}
                                    className="cursor-pointer"
                                >
                                    <path
                                        d={sector(
                                            s.a0,
                                            s.a1,
                                            IN,
                                            on ? R + POP : R,
                                        )}
                                        fill={s.color}
                                        className="transition-all duration-200"
                                    />
                                    {on && (
                                        <path
                                            d={sector(
                                                s.a0,
                                                s.a1,
                                                R + POP + 4,
                                                R + POP + 10,
                                            )}
                                            fill={s.color}
                                        />
                                    )}
                                </g>
                            );
                        })}
                        <text
                            x={C}
                            y={C + 4}
                            textAnchor="middle"
                            className="fill-foreground text-[34px] font-bold tabular-nums"
                        >
                            {current.n}
                        </text>
                        <text
                            x={C}
                            y={C + 26}
                            textAnchor="middle"
                            className="fill-muted-foreground text-[11px]"
                        >
                            {t('คน · {{share}}%', { share })}
                        </text>
                    </svg>
                )}
            </div>

            <ul className="mt-2 space-y-1 text-sm">
                {slices.map((s) => (
                    <li key={s.key}>
                        <button
                            type="button"
                            onClick={() => setActive(s.key)}
                            className={cn(
                                'flex w-full items-center gap-2 rounded-md px-1.5 py-0.5 text-left hover:bg-accent',
                                s.key === active && 'bg-accent font-semibold',
                            )}
                        >
                            <span
                                className="size-2.5 shrink-0 rounded-sm"
                                style={{ background: s.color }}
                            />
                            <span className="min-w-0 flex-1 truncate">
                                {t(s.label)}
                            </span>
                            <span className="tabular-nums">{s.n}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
