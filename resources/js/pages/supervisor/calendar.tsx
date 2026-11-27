import { Head } from '@inertiajs/react';
import { CalendarClock, ClipboardCheck, Inbox, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    CalendarBoard,
    SummaryTile,
    useMonthLabel,
} from '@/components/calendar/calendar-board';
import type { CalendarData } from '@/components/calendar/calendar-board';
import { formatThaiDateTime } from '@/lib/thai-date';
import { calendar } from '@/routes/supervisor';

type Props = CalendarData & {
    summary: {
        period: {
            name: string;
            closesAt: string | null;
            reviewClosesAt: string | null;
            accepting: boolean;
        } | null;
        pending: number;
        submittedThisMonth: number;
        reviewedThisMonth: number;
    };
};

/**
 * ปฏิทินผู้บริหาร — the month grid with every date the system already knows (rounds, deadlines,
 * extensions, daily submissions / finalized / acknowledged counts, announcements, SAR), the selected
 * day's details and the next deadlines.
 */
export default function SupervisorCalendar({ summary, ...data }: Props) {
    const { t } = useTranslation();
    const monthLabel = useMonthLabel(data.month);

    return (
        <>
            <Head title={t('ปฏิทิน')} />
            <div className="mb-6">
                <h1 className="page-title text-2xl font-semibold">
                    {t('ปฏิทิน')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {t(
                        'กำหนดการรอบการประเมิน กำหนดสิ้นสุด และความคืบหน้ารายวันจากข้อมูลในระบบ',
                    )}
                </p>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryTile
                    icon={CalendarClock}
                    label={
                        summary.period
                            ? t('รอบ{{name}} · ปิดรับ', {
                                  name: summary.period.name,
                              })
                            : t('รอบการประเมิน')
                    }
                    value={
                        summary.period?.closesAt
                            ? formatThaiDateTime(summary.period.closesAt)
                            : '—'
                    }
                    note={
                        summary.period
                            ? summary.period.accepting
                                ? t('กำลังเปิดรับแบบประเมิน')
                                : t('ปิดรับแล้ว')
                            : t('ยังไม่มีรอบในปีการศึกษาปัจจุบัน')
                    }
                />
                <SummaryTile
                    icon={Inbox}
                    label={t('รอการประเมิน')}
                    value={t('{{n}} คน', { n: summary.pending })}
                    note={
                        summary.period?.reviewClosesAt
                            ? t('ประเมินให้เสร็จภายใน {{date}}', {
                                  date: formatThaiDateTime(
                                      summary.period.reviewClosesAt,
                                  ),
                              })
                            : t('ยังไม่ได้กำหนดวันประเมินเสร็จ')
                    }
                />
                <SummaryTile
                    icon={Send}
                    label={t('ครูส่งแบบประเมินในเดือนนี้')}
                    value={t('{{n}} คน', { n: summary.submittedThisMonth })}
                    note={monthLabel}
                />
                <SummaryTile
                    icon={ClipboardCheck}
                    label={t('ยืนยันผลในเดือนนี้')}
                    value={t('{{n}} คน', { n: summary.reviewedThisMonth })}
                    note={monthLabel}
                />
            </div>

            <CalendarBoard
                {...data}
                href={(m) =>
                    calendar(m ? { query: { month: m } } : undefined).url
                }
            />
        </>
    );
}
