import i18n, { intlLocale } from '@/i18n';

const TIME_ZONE = 'Asia/Bangkok';

/** Formatters follow the screen language — Thai keeps the Buddhist year, en/zh use Gregorian. */
const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(
    kind: 'date' | 'time',
    lng: string = i18n.language,
): Intl.DateTimeFormat {
    const key = `${kind}:${lng}`;
    let format = cache.get(key);

    if (!format) {
        format = new Intl.DateTimeFormat(
            intlLocale(lng),
            kind === 'date'
                ? {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      timeZone: TIME_ZONE,
                  }
                : {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                      timeZone: TIME_ZONE,
                  },
        );
        cache.set(key, format);
    }

    return format;
}

const dateFormat = { format: (d: Date) => formatter('date').format(d) };

/** "16:30 น." in Thai, "16:30" otherwise. */
function clock(date: Date): string {
    const time = formatter('time').format(date);

    // i18n-ignore — Thai-only clock suffix
    return i18n.language === 'th' ? `${time} น.` : time;
}

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });

/** YYYY-MM-DD of the given instant in Bangkok time. */
function dayKey(date: Date): string {
    return dayKeyFormat.format(date);
}

/** A plain date (YYYY-MM-DD) is the end of that day in Bangkok; anything else is parsed as ISO 8601. */
export function parseDue(value: string, hasTime: boolean): Date {
    return hasTime ? new Date(value) : new Date(`${value}T23:59:59+07:00`);
}

export type DueLabel = { text: string; urgent: boolean };

/** "วันนี้, 16:30 น." / "พรุ่งนี้" / "27 ต.ค. 2569" — urgent (red) for tomorrow-or-sooner and overdue. */
export function formatDue(
    value: string | null,
    hasTime: boolean,
    now: Date = new Date(),
): DueLabel {
    if (value === null) {
        return { text: i18n.t('ไม่กำหนด'), urgent: false };
    }

    const due = parseDue(value, hasTime);
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const time = hasTime ? `, ${clock(due)}` : '';

    if (due < now) {
        return { text: `${dateFormat.format(due)}${time}`, urgent: true };
    }

    if (dayKey(due) === dayKey(now)) {
        // i18n-ignore
        return { text: `${i18n.t('วันนี้')}${time}`, urgent: true };
    }

    if (dayKey(due) === dayKey(tomorrow)) {
        // i18n-ignore
        return { text: `${i18n.t('พรุ่งนี้')}${time}`, urgent: true };
    }

    return { text: `${dateFormat.format(due)}${time}`, urgent: false };
}

export function formatThaiDate(value: string): string {
    return dateFormat.format(parseDue(value, false));
}

/** "1 ต.ค. 2569 16:30 น." — for ISO timestamps. */
export function formatThaiDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    return `${dateFormat.format(date)} ${clock(date)}`;
}

const localInputFormat = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TIME_ZONE,
});

/** ISO timestamp → value of <input type="datetime-local"> in Bangkok time ("2026-10-15T16:30"). */
export function toLocalInput(value: string | null): string {
    if (!value) {
        return '';
    }

    const parts = Object.fromEntries(
        localInputFormat
            .formatToParts(new Date(value))
            .map((p) => [p.type, p.value]),
    );

    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`;
}

/** Today + n days at 16:30 Bangkok, as a datetime-local value (the school's closing time). */
export function daysFromNowAt1630(days: number): string {
    const date = new Date(Date.now() + days * 86_400_000);

    return `${dayKey(date)}T16:30`;
}
