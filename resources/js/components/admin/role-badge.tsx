import { CircleCheck, CircleOff, KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export const ROLE_LABELS: Record<string, string> = {
    admin: 'ผู้ดูแลระบบ',
    supervisor: 'ผู้บริหาร',
    teacher: 'ครู',
};

const ROLE_STYLES: Record<string, string> = {
    admin: 'bg-violet-100 text-violet-900',
    supervisor: 'bg-sky-100 text-sky-900',
    teacher: 'bg-muted text-muted-foreground',
};

export function RoleBadge({ role }: { role: string | null }) {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
                ROLE_STYLES[role ?? ''] ?? ROLE_STYLES.teacher,
            )}
        >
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
        <span className="flex flex-wrap gap-1">
            <span
                className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
                    isActive
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-red-100 text-red-900',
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
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-900">
                    <KeyRound className="size-3.5" />
                    {t('ต้องเปลี่ยนรหัส')}
                </span>
            )}
        </span>
    );
}
