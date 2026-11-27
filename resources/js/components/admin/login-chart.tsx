import {
    ChartCard,
    ChartTooltip,
    useChartTooltip,
    VIZ,
} from '@/components/supervisor/chart-kit';
import { useTranslation } from 'react-i18next';
import { formatThaiDate } from '@/lib/thai-date';

export type LoginDay = { date: string; success: number; failed: number };
type Day = LoginDay;

/** Success vs failed sign-ins per day — grouped columns, one shared y scale, with a table below. */
export function LoginChart({ days }: { days: Day[] }) {
    const { t } = useTranslation();
    const { tip, bind } = useChartTooltip();
    const max = Math.max(1, ...days.flatMap((d) => [d.success, d.failed]));
    const step = max <= 5 ? 1 : Math.ceil(max / 4 / 5) * 5;
    const top = Math.ceil(max / step) * step;
    const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
    const series = [
        { key: 'success' as const, label: t('สำเร็จ'), color: VIZ.bar },
        { key: 'failed' as const, label: t('ล้มเหลว'), color: VIZ.critical },
    ];

    return (
        <div>
            <ul className="mb-3 flex gap-4 text-xs" aria-label={t('คำอธิบายสี')}>
                {series.map((s) => (
                    <li
                        key={s.key}
                        className="flex items-center gap-1.5"
                        style={{ color: VIZ.ink2 }}
                    >
                        <i
                            className="inline-block size-2.5 rounded-sm"
                            style={{ background: s.color }}
                            aria-hidden
                        />
                        {s.label}
                    </li>
                ))}
            </ul>
            <div className="relative h-48 pl-8">
                {ticks.map((tick) => (
                    <div
                        key={tick}
                        className="absolute right-0 left-8"
                        style={{
                            bottom: `${(tick / top) * 100}%`,
                            borderTop: `1px solid ${tick === 0 ? VIZ.axis : VIZ.grid}`,
                        }}
                    >
                        <span
                            className="absolute -top-2 -left-8 w-6 text-right text-[0.65rem] tabular-nums"
                            style={{ color: VIZ.muted }}
                        >
                            {tick}
                        </span>
                    </div>
                ))}
                <div className="relative flex h-full items-end gap-1">
                    {days.map((d) => (
                        <div
                            key={d.date}
                            className="flex h-full flex-1 cursor-default items-end justify-center gap-[2px] rounded outline-none hover:bg-black/[0.03] focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={t(
                                '{{date}}: สำเร็จ {{success}} ครั้ง ล้มเหลว {{failed}} ครั้ง',
                                {
                                    date: formatThaiDate(d.date),
                                    success: d.success,
                                    failed: d.failed,
                                },
                            )}
                            {...bind(formatThaiDate(d.date), [
                                {
                                    label: t('สำเร็จ'),
                                    value: t('{{n}} ครั้ง', { n: d.success }),
                                    color: VIZ.bar,
                                },
                                {
                                    label: t('ล้มเหลว'),
                                    value: t('{{n}} ครั้ง', { n: d.failed }),
                                    color: VIZ.critical,
                                },
                            ])}
                        >
                            {series.map((s) => (
                                <span
                                    key={s.key}
                                    className="w-full max-w-4"
                                    style={{
                                        height:
                                            d[s.key] > 0
                                                ? `${(d[s.key] / top) * 100}%`
                                                : 0,
                                        background: s.color,
                                        borderRadius: '4px 4px 0 0',
                                    }}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>
            <div className="mt-1 flex gap-1 pl-8">
                {days.map((d, i) => (
                    <span
                        key={d.date}
                        className="flex-1 text-center text-[0.65rem]"
                        style={{ color: VIZ.muted }}
                    >
                        {i % 2 === 0 || i === days.length - 1
                            ? d.date.slice(8, 10) + '/' + d.date.slice(5, 7)
                            : ''}
                    </span>
                ))}
            </div>
            <ChartTooltip tip={tip} />
            <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-muted-foreground">
                    {t('แสดงเป็นตาราง')}
                </summary>
                <table className="mt-2 w-full max-w-md">
                    <thead>
                        <tr className="text-left text-muted-foreground">
                            <th className="py-1">{t('วันที่')}</th>
                            <th className="py-1 text-right">{t('สำเร็จ')}</th>
                            <th className="py-1 text-right">{t('ล้มเหลว')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((d) => (
                            <tr key={d.date} className="border-t">
                                <td className="py-1">
                                    {formatThaiDate(d.date)}
                                </td>
                                <td className="py-1 text-right tabular-nums">
                                    {d.success}
                                </td>
                                <td className="py-1 text-right tabular-nums">
                                    {d.failed}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </div>
    );
}

/** The 14-day sign-in chart as a card (top of the activity log). */
export function LoginChartCard({ days }: { days: LoginDay[] }) {
    const { t } = useTranslation();
    const totals = days.reduce(
        (acc, d) => ({
            success: acc.success + d.success,
            failed: acc.failed + d.failed,
        }),
        { success: 0, failed: 0 },
    );

    return (
        <ChartCard
            title={t('การเข้าสู่ระบบ 14 วันล่าสุด')}
            note={t('สำเร็จ {{success}} ครั้ง · ล้มเหลว {{failed}} ครั้ง', {
                success: totals.success,
                failed: totals.failed,
            })}
        >
            <LoginChart days={days} />
        </ChartCard>
    );
}
