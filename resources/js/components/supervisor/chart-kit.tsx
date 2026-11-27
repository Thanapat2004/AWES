import { TriangleAlert } from 'lucide-react';
import type { CSSProperties, FocusEvent, PointerEvent } from 'react';
import { useState } from 'react';
import type {
    DepartmentRow,
    Overall,
    StatusCounts,
} from '@/types/supervisor-dashboard';
import { useTranslation } from 'react-i18next';

/**
 * Shared pieces of the MIS charts (docs/supervisor.md §4.3): the 4-step ordinal status
 * ramp (validated light→dark, one hue), legend, tooltip and the overall badge.
 * Plain div + Tailwind — no chart library.
 */

export const VIZ = {
    grid: '#e1e0d9',
    axis: '#c3c2b7',
    target: '#52514e',
    bar: '#7c3aed',
    critical: '#d03b3b',
    ink2: '#52514e',
    muted: '#898781',
};

/** Workflow order = colour order (one purple ramp, light → dark — school colours). "กำลังทำ" includes returned evaluations. */
export const STAGES = [
    { key: 'not_started', label: 'ยังไม่เริ่ม', color: '#c4b5fd', text: '#2e1065' },
    {
        key: 'in_progress',
        label: 'อยู่ระหว่างจัดทำ (ยังไม่ส่ง)',
        color: '#8b5cf6',
        text: '#ffffff',
    },
    {
        key: 'submitted',
        label: 'ส่งแล้ว รอประเมิน',
        color: '#5b21b6',
        text: '#ffffff',
    },
    { key: 'reviewed', label: 'ประเมินแล้ว', color: '#2e1065', text: '#ffffff' },
] as const;

export type StageKey = (typeof STAGES)[number]['key'];

export function stageCount(row: StatusCounts, key: StageKey): number {
    return key === 'in_progress' ? row.draft + row.returned : row[key];
}

export const pct = (part: number, whole: number) =>
    whole > 0 ? (part / whole) * 100 : 0;

export const OVERALL: Record<Overall, { label: string; className: string }> = {
    all_reviewed: {
        label: 'ประเมินครบแล้ว',
        className: 'bg-green-700 text-white',
    },
    all_submitted: {
        label: 'ส่งครบแล้ว',
        className: 'bg-green-100 text-green-800',
    },
    almost: { label: 'ใกล้ครบ', className: 'bg-lime-100 text-lime-800' },
    in_progress: {
        label: 'กำลังดำเนินการ',
        className: 'bg-amber-400 text-amber-950',
    },
    needs_attention: {
        label: 'ต้องติดตาม',
        className: 'bg-red-100 text-red-800',
    },
};

export function OverallBadge({ row }: { row: DepartmentRow }) {
    const { t } = useTranslation();
    const badge = OVERALL[row.overall];

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${badge.className}`}
        >
            {row.overall === 'needs_attention' && (
                <TriangleAlert className="size-3.5" aria-hidden />
            )}
            {t(badge.label)}
        </span>
    );
}

export function StageLegend() {
    const { t } = useTranslation();

    return (
        <ul
            className="flex flex-wrap gap-x-4 gap-y-1 text-xs"
            style={{ color: VIZ.ink2 }}
            aria-label={t('คำอธิบายสี')}
        >
            {STAGES.map((stage) => (
                <li key={stage.key} className="flex items-center gap-1.5">
                    <span
                        className="inline-block size-3 rounded-sm"
                        style={{ background: stage.color }}
                        aria-hidden
                    />
                    {t(stage.label)}
                </li>
            ))}
        </ul>
    );
}

/* ---------- tooltip (hover + keyboard focus) ---------- */

export type TipRow = { label: string; value: string; color?: string };
type Tip = { title: string; rows: TipRow[]; x: number; y: number } | null;

export function useChartTooltip() {
    const [tip, setTip] = useState<Tip>(null);

    /** Props for any mark: shows the tooltip on pointer move and on focus. */
    const bind = (title: string, rows: TipRow[]) => ({
        tabIndex: 0,
        onPointerMove: (e: PointerEvent) =>
            setTip({ title, rows, x: e.clientX, y: e.clientY }),
        onPointerLeave: () => setTip(null),
        onFocus: (e: FocusEvent<HTMLElement>) => {
            const r = e.currentTarget.getBoundingClientRect();
            setTip({ title, rows, x: r.left + r.width / 2, y: r.bottom });
        },
        onBlur: () => setTip(null),
    });

    return { tip, bind };
}

export function ChartTooltip({ tip }: { tip: Tip }) {
    if (!tip) {
        return null;
    }

    const style: CSSProperties = {
        left: Math.min(
            tip.x + 14,
            (typeof window !== 'undefined' ? window.innerWidth : 1200) - 220,
        ),
        top: tip.y + 14,
    };

    return (
        <div
            role="tooltip"
            style={style}
            className="pointer-events-none fixed z-[60] min-w-[190px] rounded-lg border border-black/10 bg-white px-3 py-2 text-xs shadow-lg"
        >
            <p className="mb-1 font-semibold">{tip.title}</p>
            {tip.rows.map((row) => (
                <div
                    key={row.label}
                    className="flex items-center justify-between gap-4"
                >
                    <span
                        className="flex items-center"
                        style={{ color: VIZ.ink2 }}
                    >
                        {row.color && (
                            <i
                                className="mr-1.5 inline-block h-[3px] w-3 rounded-sm"
                                style={{ background: row.color }}
                                aria-hidden
                            />
                        )}
                        {row.label}
                    </span>
                    <b className="text-sm tabular-nums">{row.value}</b>
                </div>
            ))}
        </div>
    );
}

export function ChartCard({
    title,
    note,
    aside,
    children,
}: {
    title: string;
    note?: string;
    aside?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl border bg-card p-5">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{title}</h2>
                {aside}
            </div>
            {note && (
                <p className="mb-4 text-xs text-muted-foreground">{note}</p>
            )}
            {children}
        </section>
    );
}
