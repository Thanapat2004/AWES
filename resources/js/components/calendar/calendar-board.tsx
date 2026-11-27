import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { intlLocale } from '@/i18n';
import { cn } from '@/lib/utils';

export type EventType =
    | 'round'
    | 'deadline'
    | 'extension'
    | 'submitted'
    | 'reviewed'
    | 'acknowledged'
    | 'announcement'
    | 'sar';

export type CalendarEvent = {
    date: string;
    time: string | null;
    type: EventType;
    title: string;
    detail: string | null;
    url: string | null;
};

export type CalendarRange = {
    type: 'window' | 'review';
    start: string;
    end: string;
    label: string;
};

export type CalendarData = {
    month: string;
    from: string;
    today: string;
    events: CalendarEvent[];
    ranges: CalendarRange[];
    upcoming: (CalendarEvent & { daysLeft: number })[];
    types: EventType[];
};

/** legend: label + colours (chip / dot) — status colours stay reserved for status, so these are categorical */
const TYPE_STYLE: Record<
    EventType,
    { label: string; chip: string; dot: string }
> = {
    round: {
        label: 'เปิดรับแบบประเมิน',
        chip: 'bg-primary/10 text-primary',
        dot: 'bg-primary',
    },
    deadline: {
        label: 'กำหนดสิ้นสุด',
        chip: 'bg-red-100 text-red-800',
        dot: 'bg-red-600',
    },
    extension: {
        label: 'ขยายเวลา',
        chip: 'bg-amber-400 text-amber-950',
        dot: 'bg-amber-600',
    },
    submitted: {
        label: 'ครูส่งแบบประเมิน',
        chip: 'bg-sky-100 text-sky-800',
        dot: 'bg-sky-600',
    },
    reviewed: {
        label: 'ยืนยันผลการประเมิน',
        chip: 'bg-emerald-100 text-emerald-800',
        dot: 'bg-emerald-600',
    },
    acknowledged: {
        label: 'ครูรับทราบผล',
        chip: 'bg-teal-100 text-teal-800',
        dot: 'bg-teal-600',
    },
    announcement: {
        label: 'ประกาศ',
        chip: 'bg-slate-100 text-slate-700',
        dot: 'bg-slate-500',
    },
    sar: {
        label: 'กำหนดส่ง SAR',
        chip: 'bg-orange-100 text-orange-800',
        dot: 'bg-orange-600',
    },
};

/** "2026-10-05" → local Date (no time-zone shift) */
export const parseDay = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);

    return new Date(y, m - 1, day);
};
const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shiftMonth = (month: string, by: number) => {
    const d = parseDay(`${month}-01`);
    d.setMonth(d.getMonth() + by);

    return key(d).slice(0, 7);
};

/** The month name of a "YYYY-MM" value in the screen language (Thai → Buddhist year). */
export function useMonthLabel(month: string): string {
    const { i18n } = useTranslation();

    return new Intl.DateTimeFormat(intlLocale(i18n.language), {
        month: 'long',
        year: 'numeric',
    }).format(parseDay(`${month}-01`));
}

/**
 * Month grid + selected-day panel + "กำหนดการถัดไป" — shared by the supervisor and teacher calendars.
 * `href(month)` builds the link of another month; `labels` renames legend entries for the audience.
 */
export function CalendarBoard({
    month,
    from,
    today,
    events,
    ranges,
    upcoming,
    types,
    href,
    labels = {},
}: CalendarData & {
    href: (month?: string) => string;
    labels?: Partial<Record<EventType, string>>;
}) {
    const { t, i18n } = useTranslation();
    const locale = intlLocale(i18n.language);
    const [hidden, setHidden] = useState<EventType[]>([]);
    const [selected, setSelected] = useState<string>(
        today.startsWith(month) ? today : `${month}-01`,
    );

    const days = useMemo(
        () =>
            Array.from({ length: 42 }, (_, i) => {
                const d = parseDay(from);
                d.setDate(d.getDate() + i);

                return key(d);
            }),
        [from],
    );
    const byDay = useMemo(() => {
        const map: Record<string, CalendarEvent[]> = {};
        events
            .filter((e) => !hidden.includes(e.type))
            .forEach((e) => (map[e.date] ??= []).push(e));

        return map;
    }, [events, hidden]);
    const rangeOf = (day: string) =>
        ranges.find((r) => day >= r.start && day <= r.end);

    const monthLabel = new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
    }).format(parseDay(`${month}-01`));
    const weekdays = Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
            new Date(2023, 0, 1 + i),
        ),
    );
    const dayLabel = (d: string) =>
        new Intl.DateTimeFormat(locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(parseDay(d));

    const selectedEvents = byDay[selected] ?? [];
    const selectedRange = rangeOf(selected);

    const label = (type: EventType) =>
        t(labels[type] ?? TYPE_STYLE[type].label);

    return (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            {/* ---------- ปฏิทินรายเดือน ---------- */}
            <section className="rounded-2xl border bg-card p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">{monthLabel}</h2>
                    <div className="flex items-center gap-2">
                        <Link
                            href={href(shiftMonth(month, -1))}
                            preserveScroll
                            aria-label={t('เดือนก่อนหน้า')}
                            className="flex size-9 items-center justify-center rounded-lg border hover:bg-accent"
                        >
                            <ChevronLeft className="size-4" />
                        </Link>
                        <Link
                            href={href()}
                            preserveScroll
                            className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-accent"
                        >
                            {t('วันนี้')}
                        </Link>
                        <Link
                            href={href(shiftMonth(month, 1))}
                            preserveScroll
                            aria-label={t('เดือนถัดไป')}
                            className="flex size-9 items-center justify-center rounded-lg border hover:bg-accent"
                        >
                            <ChevronRight className="size-4" />
                        </Link>
                    </div>
                </div>

                {/* legend = filters */}
                <div
                    className="mb-4 flex flex-wrap gap-2"
                    aria-label={t('หมวดในปฏิทิน')}
                >
                    {types.map((type) => {
                        const off = hidden.includes(type);

                        return (
                            <button
                                key={type}
                                type="button"
                                aria-pressed={!off}
                                onClick={() =>
                                    setHidden(
                                        off
                                            ? hidden.filter((h) => h !== type)
                                            : [...hidden, type],
                                    )
                                }
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-opacity',
                                    off && 'opacity-40',
                                )}
                            >
                                <span
                                    className={cn(
                                        'size-2 rounded-full',
                                        TYPE_STYLE[type].dot,
                                    )}
                                />
                                {label(type)}
                            </button>
                        );
                    })}
                    <span className="inline-flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
                        <span className="h-2 w-4 rounded-sm bg-primary/10" />
                        {t('ช่วงเปิดรับ')}
                        <span className="ml-2 h-2 w-4 rounded-sm bg-red-100" />
                        {t('ช่วงผู้บริหารประเมิน')}
                    </span>
                </div>

                <div className="grid grid-cols-7 border-t border-l text-sm">
                    {weekdays.map((w) => (
                        <div
                            key={w}
                            className="border-r border-b bg-muted/40 px-2 py-2 text-center text-xs font-semibold text-muted-foreground"
                        >
                            {w}
                        </div>
                    ))}
                    {days.map((day) => {
                        const inMonth = day.startsWith(month);
                        const dayEvents = byDay[day] ?? [];
                        const range = rangeOf(day);
                        const isToday = day === today;

                        return (
                            <button
                                key={day}
                                type="button"
                                onClick={() => setSelected(day)}
                                aria-pressed={day === selected}
                                aria-label={t('{{day}} · {{n}} รายการ', {
                                    day: dayLabel(day),
                                    n: dayEvents.length,
                                })}
                                className={cn(
                                    'flex min-h-24 flex-col gap-1 border-r border-b p-1.5 text-left align-top transition-colors hover:bg-accent/60 sm:min-h-28',
                                    range?.type === 'window' &&
                                        'bg-primary/[0.04]',
                                    range?.type === 'review' && 'bg-red-50',
                                    !inMonth && 'text-muted-foreground/60',
                                    day === selected &&
                                        'ring-2 ring-primary ring-inset',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-7 items-center justify-center rounded-full text-xs font-semibold',
                                        isToday &&
                                            'bg-primary text-primary-foreground',
                                    )}
                                >
                                    {parseDay(day).getDate()}
                                </span>
                                <span className="flex min-w-0 flex-col gap-0.5">
                                    {dayEvents.slice(0, 3).map((e, i) => (
                                        <span
                                            key={i}
                                            className={cn(
                                                'truncate rounded px-1.5 py-0.5 text-[0.7rem] leading-tight font-medium',
                                                TYPE_STYLE[e.type].chip,
                                                !inMonth && 'opacity-60',
                                            )}
                                            title={e.title}
                                        >
                                            {e.title}
                                        </span>
                                    ))}
                                    {dayEvents.length > 3 && (
                                        <span className="px-1.5 text-[0.7rem] text-muted-foreground">
                                            {t('+{{n}} รายการ', {
                                                n: dayEvents.length - 3,
                                            })}
                                        </span>
                                    )}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <aside className="flex flex-col gap-6">
                {/* ---------- วันที่เลือก ---------- */}
                <section className="rounded-2xl border bg-card p-5">
                    <p className="text-xs font-semibold text-muted-foreground">
                        {t('วันที่เลือก')}
                    </p>
                    <h2 className="mt-1 font-bold">{dayLabel(selected)}</h2>
                    {selectedRange && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            {selectedRange.label}
                        </p>
                    )}
                    {selectedEvents.length === 0 ? (
                        <p className="mt-4 text-sm text-muted-foreground">
                            {t('ไม่มีรายการในวันนี้')}
                        </p>
                    ) : (
                        <ul className="mt-4 space-y-2.5">
                            {selectedEvents.map((e, i) => (
                                <EventRow key={i} event={e} />
                            ))}
                        </ul>
                    )}
                </section>

                {/* ---------- กำหนดการถัดไป ---------- */}
                <section className="rounded-2xl border bg-card p-5">
                    <h2 className="font-bold">{t('กำหนดการถัดไป')}</h2>
                    <p className="text-xs text-muted-foreground">
                        {t('กำหนดสิ้นสุดใน 60 วันข้างหน้า')}
                    </p>
                    {upcoming.length === 0 ? (
                        <p className="mt-4 text-sm text-muted-foreground">
                            {t('ไม่มีกำหนดการใน 60 วันข้างหน้า')}
                        </p>
                    ) : (
                        <ul className="mt-4 space-y-2.5">
                            {upcoming.map((e, i) => (
                                <EventRow
                                    key={i}
                                    event={e}
                                    when={
                                        e.daysLeft === 0
                                            ? t('วันนี้')
                                            : t('อีก {{n}} วัน', {
                                                  n: e.daysLeft,
                                              })
                                    }
                                    date={dayLabel(e.date)}
                                />
                            ))}
                        </ul>
                    )}
                </section>
            </aside>
        </div>
    );
}

export function SummaryTile({
    icon: Icon,
    label,
    value,
    note,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
    note: string;
}) {
    return (
        <div className="flex items-start gap-4 rounded-2xl border bg-card p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" />
            </span>
            <div className="min-w-0">
                <p
                    className="truncate text-sm text-muted-foreground"
                    title={label}
                >
                    {label}
                </p>
                <p className="text-xl font-bold">{value}</p>
                <p
                    className="truncate text-xs text-muted-foreground"
                    title={note}
                >
                    {note}
                </p>
            </div>
        </div>
    );
}

function EventRow({
    event: e,
    when,
    date,
}: {
    event: CalendarEvent;
    when?: string;
    date?: string;
}) {
    const { t } = useTranslation();
    const style = TYPE_STYLE[e.type];
    const body = (
        <>
            <span
                className={cn('mt-1.5 size-2 shrink-0 rounded-full', style.dot)}
            />
            <span className="min-w-0 flex-1">
                <span className="block text-sm leading-snug font-medium">
                    {e.title}
                </span>
                <span className="block text-xs text-muted-foreground">
                    {[
                        date,
                        e.time && t('เวลา {{time}} น.', { time: e.time }),
                        e.detail,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </span>
            </span>
            {when && (
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                    {when}
                </span>
            )}
        </>
    );

    return (
        <li>
            {e.url ? (
                <Link
                    href={e.url}
                    className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-accent"
                >
                    {body}
                </Link>
            ) : (
                <div className="flex items-start gap-3 py-1.5">{body}</div>
            )}
        </li>
    );
}
