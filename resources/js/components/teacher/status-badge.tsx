import { cn } from '@/lib/utils';
import type { WorkItemStatus } from '@/types/teacher-dashboard';
import { useTranslation } from 'react-i18next';

type Tone = 'gray' | 'blue' | 'amber' | 'green' | 'red';

export const STATUS: Record<
    WorkItemStatus,
    { label: string; tone: Tone; action: string; primary: boolean }
> = {
    // evaluation not handed in, and the round is closed for this teacher
    expired: {
        label: 'หมดเวลาส่ง',
        tone: 'red',
        action: 'ทำต่อ',
        primary: true,
    },
    not_started: {
        label: 'ยังไม่เริ่ม',
        tone: 'gray',
        action: 'เริ่มทำ',
        primary: true,
    },
    draft: {
        label: 'กำลังดำเนินการ',
        tone: 'blue',
        action: 'ทำต่อ',
        primary: true,
    },
    submitted: {
        label: 'ส่งแล้ว รอประเมิน',
        tone: 'amber',
        action: 'รายละเอียด',
        primary: false,
    },
    reviewed: {
        label: 'ประเมินแล้ว',
        tone: 'green',
        action: 'รายละเอียด',
        primary: false,
    },
    not_submitted: {
        label: 'ยังไม่ส่ง',
        tone: 'amber',
        action: 'ส่งงาน',
        primary: true,
    },
    overdue: { label: 'เลยกำหนด', tone: 'red', action: 'ส่งงาน', primary: true },
    pending: {
        label: 'รอตรวจ',
        tone: 'blue',
        action: 'รายละเอียด',
        primary: false,
    },
    returned: {
        label: 'ส่งกลับแก้ไข',
        tone: 'red',
        action: 'แก้ไขส่งใหม่',
        primary: true,
    },
};

const TONES: Record<Tone, { badge: string; dot: string }> = {
    gray: {
        badge: 'bg-surface-container text-muted-foreground',
        dot: 'bg-muted-foreground',
    },
    blue: { badge: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    amber: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
    green: { badge: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
    red: {
        badge: 'bg-error-container text-destructive',
        dot: 'bg-destructive',
    },
};

export function StatusBadge({ status }: { status: WorkItemStatus }) {
    const { t } = useTranslation();
    const { label, tone } = STATUS[status];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1 text-sm font-semibold whitespace-nowrap',
                TONES[tone].badge,
            )}
        >
            <span className={cn('size-1.5 rounded-full', TONES[tone].dot)} />
            {t(label)}
        </span>
    );
}
