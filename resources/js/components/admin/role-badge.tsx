import {
    BadgeCheck,
    CircleCheck,
    CircleOff,
    GraduationCap,
    KeyRound,
    ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export const ROLE_LABELS: Record<string, string> = {
    admin: 'ผู้ดูแลระบบ',
    supervisor: 'ผู้บริหาร',
    teacher: 'ครู',
};

// role = icon + text (the table template), no pill
const ROLE_ICONS: Record<string, { icon: LucideIcon; className: string }> = {
    admin: { icon: ShieldCheck, className: 'text-violet-700' },
    supervisor: { icon: BadgeCheck, className: 'text-sky-700' },
    teacher: { icon: GraduationCap, className: 'text-foreground' },
};

export function RoleBadge({ role }: { role: string | null }) {
    const { t } = useTranslation();
    const { icon: Icon, className } =
        ROLE_ICONS[role ?? ''] ?? ROLE_ICONS.teacher;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-sm whitespace-nowrap',
                className,
            )}
        >
            <Icon className="size-4 shrink-0" />
            {t(ROLE_LABELS[role ?? ''] ?? role ?? '—')}
        </span>
    );
}

/** Active / inactive / must change password — icon + text, never colour alone. */
export function AccountStatus({
    isActive,
    mustChangePassword,
}: {
    isActive: boolean;
    mustChangePassword: boolean;
}) {
    const { t } = useTranslation();

    return (
        <span className="flex flex-wrap gap-x-3 gap-y-1">
            <span
                className={cn(
                    'inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap',
                    isActive ? 'text-emerald-700' : 'text-red-700',
                )}
            >
                {isActive ? (
                    <CircleCheck className="size-3.5" />
                ) : (
                    <CircleOff className="size-3.5" />
                )}
                {isActive ? t('ใช้งาน') : t('ปิดใช้งาน')}
            </span>
            {mustChangePassword && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-amber-700">
                    <KeyRound className="size-3.5" />
                    {t('ต้องเปลี่ยนรหัสผ่าน')}
                </span>
            )}
        </span>
    );
}
