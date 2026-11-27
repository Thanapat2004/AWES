import { Head } from '@inertiajs/react';
import { CalendarClock, CalendarPlus, ClipboardList, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
    CalendarBoard,
    SummaryTile,
} from '@/components/calendar/calendar-board';
import type { CalendarData } from '@/components/calendar/calendar-board';
import { STATUS } from '@/components/teacher/status-badge';
import { formatThaiDateTime } from '@/lib/thai-date';
import { calendar } from '@/routes/teacher';
import type { WorkItemStatus } from '@/types/teacher-dashboard';

type Props = CalendarData & {
    summary: {
        period: {
            name: string;
            closesAt: string | null;
            reviewClosesAt: string | null;
            accepting: boolean;
        } | null;
        status: WorkItemStatus | null;
        submittedAt: string | null;
        resultLevel: string | null;
        extensionUntil: string | null;
    };
};

/**
 * ปฏิทินของครู — the rounds and the teacher's own milestones (submitted, result out, acknowledged,
 * extension), announcements and SAR deadlines on the shared month grid.
 */
export default function TeacherCalendar({ summary, ...data }: Props) {
    const { t } = useTranslation();
    const statusLabel = summary.status ? STATUS[summary.status]?.label : null;

    return (
        <>
            <Head title={t('ปฏิทิน')} />
            <div className="mb-6">
                <h1 className="page-title text-2xl font-semibold">
                    {t('ปฏิทิน')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {t('กำหนดการรอบการประเมินและความคืบหน้าแบบประเมินของท่าน')}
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
                    icon={ClipboardList}
                    label={t('แบบประเมินรอบนี้')}
                    value={statusLabel ? t(statusLabel) : '—'}
                    note={
                        summary.resultLevel
                            ? t('ผลการประเมิน: {{level}}', {
                                  level: t(summary.resultLevel),
                              })
                            : t('สถานะแบบประเมินของท่าน')
                    }
                />
                <SummaryTile
                    icon={Send}
                    label={t('ส่งแบบประเมินเมื่อ')}
                    value={
                        summary.submittedAt
                            ? formatThaiDateTime(summary.submittedAt)
                            : t('ยังไม่ได้ส่ง')
                    }
                    note={
                        summary.period?.reviewClosesAt
                            ? t('ผู้บริหารประเมินเสร็จภายใน {{date}}', {
                                  date: formatThaiDateTime(
                                      summary.period.reviewClosesAt,
                                  ),
                              })
                            : t('ผลการประเมินจะแสดงเมื่อผู้บริหารยืนยันผล')
                    }
                />
                <SummaryTile
                    icon={CalendarPlus}
                    label={t('การขยายเวลา')}
                    value={
                        summary.extensionUntil
                            ? formatThaiDateTime(summary.extensionUntil)
                            : t('ไม่มี')
                    }
                    note={
                        summary.extensionUntil
                            ? t('ท่านส่งได้ถึงวันเวลานี้')
                            : t('หากต้องการขยายเวลา กรุณาติดต่อผู้ดูแลระบบ')
                    }
                />
            </div>

            <CalendarBoard
                {...data}
                href={(m) =>
                    calendar(m ? { query: { month: m } } : undefined).url
                }
                labels={{
                    submitted: 'ท่านส่งแบบประเมิน',
                    reviewed: 'ผลการประเมินออก',
                    acknowledged: 'ท่านรับทราบผล',
                    extension: 'ท่านได้รับการขยายเวลา',
                }}
            />
        </>
    );
}
