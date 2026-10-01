import { timeLeft } from '@/components/admin/period-state';
import i18n from '@/i18n';
import { formatThaiDateTime } from '@/lib/thai-date';
import type { PeriodWindow } from '@/types/teacher-dashboard';

/** "ปิดรับใน 3 วัน 4 ชม." — same rounding as timeLeft(), worded for the submission window. */
function closesIn(closesAt: string): string {
    const ms = new Date(closesAt).getTime() - Date.now();

    if (ms <= 0) {
        return i18n.t('เลยกำหนดแล้ว');
    }

    const hours = Math.floor(ms / 3_600_000);
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    const minutes = Math.max(1, Math.floor((ms % 3_600_000) / 60_000));

    if (days > 0) {
        return rest > 0
            ? i18n.t('ปิดรับใน {{days}} วัน {{hours}} ชม.', {
                  days,
                  hours: rest,
              })
            : i18n.t('ปิดรับใน {{days}} วัน', { days });
    }

    return hours > 0
        ? i18n.t('ปิดรับใน {{hours}} ชม.', { hours })
        : i18n.t('ปิดรับใน {{minutes}} นาที', { minutes });
}

/**
 * "ปิดรับใน 3 วัน 4 ชม. (15 ต.ค. 2569 16:30 น.)" — warns under 48 h, shows an extension and the admin's notice.
 * Runs at render time, so the text follows the current language.
 */
export function windowSummary(w: PeriodWindow): {
    headline: string;
    detail: string | null;
    tone: 'primary' | 'error' | 'neutral';
} {
    if (w.extensionUntil) {
        return {
            headline: i18n.t('ได้รับการขยายเวลา'),
            detail: i18n.t('ถึง {{date}}', {
                date: formatThaiDateTime(w.extensionUntil),
            }),
            tone: 'primary',
        };
    }

    if (!w.accepting) {
        return {
            headline:
                w.state === 'scheduled'
                    ? i18n.t('ยังไม่เปิดรับ')
                    : i18n.t('ปิดรับแล้ว'),
            detail:
                w.state === 'scheduled'
                    ? null
                    : i18n.t('หมดเวลาส่งแบบประเมิน — ติดต่อผู้ดูแลระบบ'),
            tone: 'neutral',
        };
    }

    const left = timeLeft(w.closesAt);

    if (!left || !w.closesAt) {
        return {
            headline: i18n.t('เปิดรับอยู่'),
            detail: i18n.t('ไม่มีกำหนดปิด'),
            tone: 'primary',
        };
    }

    return {
        headline: closesIn(w.closesAt),
        detail: `(${formatThaiDateTime(w.closesAt)})`,
        tone: left.urgent ? 'error' : 'primary',
    };
}
