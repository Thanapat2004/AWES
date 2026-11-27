import {
    CalendarClock,
    CircleCheck,
    CircleDashed,
    CircleSlash,
    TimerOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { cn } from '@/lib/utils';
import type { PeriodState } from '@/types/admin';

const STATES: Record<
    PeriodState,
    { label: string; icon: LucideIcon; className: string }
> = {
    draft: {
        label: 'ร่าง',
        icon: CircleDashed,
        className: 'text-muted-foreground',
    },
    scheduled: {
        label: 'ตั้งเวลาไว้',
        icon: CalendarClock,
        className: 'text-sky-700',
    },
    open: {
        label: 'เปิดอยู่',
        icon: CircleCheck,
        className: 'text-emerald-700',
    },
    ended: {
        label: 'หมดเวลา',
        icon: TimerOff,
        className: 'text-amber-700',
    },
    closed: {
        label: 'ปิดแล้ว',
        icon: CircleSlash,
        className: 'text-red-700',
    },
};

/** Round status badge — icon + text, never colour alone (docs/admin.md §7.1). */
export function PeriodStateBadge({ state }: { state: PeriodState }) {
    const { t } = useTranslation();
    const { label, icon: Icon, className } = STATES[state];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap',
                className,
            )}
        >
            <Icon className="size-3.5" />
            {t(label)}
        </span>
    );
}

/** "เหลือ 3 วัน 4 ชม." / "เลยกำหนด" — null when there is no deadline. */
export function timeLeft(
    closesAt: string | null,
    now: Date = new Date(),
): { text: string; urgent: boolean } | null {
    if (!closesAt) {
        return null;
    }

    const ms = new Date(closesAt).getTime() - now.getTime();

    if (ms <= 0) {
        return { text: i18n.t('เลยกำหนดแล้ว'), urgent: true };
    }

    const hours = Math.floor(ms / 3_600_000);
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    const minutes = Math.max(1, Math.floor((ms % 3_600_000) / 60_000));
    const text =
        days > 0
            ? rest > 0
                ? i18n.t('เหลือ {{days}} วัน {{hours}} ชม.', {
                      days,
                      hours: rest,
                  })
                : i18n.t('เหลือ {{days}} วัน', { days })
            : hours > 0
              ? i18n.t('เหลือ {{hours}} ชม.', { hours })
              : i18n.t('เหลือ {{minutes}} นาที', { minutes });

    return { text, urgent: hours < 48 };
}
