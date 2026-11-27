import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    KeyRound,
    LockOpen,
    Pencil,
    Power,
    Trash2,
    UserRoundCog,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { useSecureAction } from '@/components/admin/confirm-password';
import { PageHeader } from '@/components/admin/page-header';
import { AccountStatus, RoleBadge } from '@/components/admin/role-badge';
import { PersonPhoto } from '@/components/person-photo';
import { Button } from '@/components/ui/button';
import { formatThaiDateTime } from '@/lib/thai-date';
import {
    destroy,
    edit,
    impersonate,
    index,
    resetPassword,
    toggleActive,
    unlock,
} from '@/routes/admin/users';
import type { AdminUserRow } from '@/types/admin';

type Props = {
    user: AdminUserRow & {
        hasSignature: boolean;
        isLocked: boolean;
        isSelf: boolean;
        createdAt: string | null;
    };
    duties: {
        id: number;
        academicYear: string;
        group: string | null;
        section: string | null;
        roleTitle: string;
    }[];
    evaluations: {
        id: number;
        period: string;
        status: string;
        totalSupervisor: number | null;
        resultLevel: string | null;
        url: string;
    }[];
    logs: {
        id: number;
        action: string;
        description: string;
        by: string | null;
        ip: string | null;
        at: string | null;
    }[];
};

const STATUS_LABELS: Record<string, string> = {
    draft: 'ร่าง',
    submitted: 'ส่งแล้ว รอประเมิน',
    returned: 'ส่งกลับแก้ไข',
    reviewed: 'ประเมินแล้ว',
};

type Pending = 'delete' | 'toggle' | 'reset' | null;

export default function UserShow({ user, duties, evaluations, logs }: Props) {
    const { t } = useTranslation();
    const [pending, setPending] = useState<Pending>(null);
    const secure = useSecureAction();
    const errors = usePage().props.errors as Record<string, string>;
    const protectedAccount = user.isSelf;

    const confirmAction = () => {
        const action = pending;
        setPending(null);

        if (action === 'delete') {
            router.delete(destroy(user.id).url);
        } else if (action === 'toggle') {
            router.post(
                toggleActive(user.id).url,
                {},
                { preserveScroll: true },
            );
        } else if (action === 'reset') {
            void secure.run(() =>
                router.post(
                    resetPassword(user.id).url,
                    {},
                    { preserveScroll: true },
                ),
            );
        }
    };

    return (
        <>
            <Head title={user.name} />
            <PageHeader
                title={user.name}
                description={<RoleBadge role={user.role} />}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href={index()}>
                                <ArrowLeft /> {t('รายชื่อ')}
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={edit(user.id)}>
                                <Pencil /> {t('แก้ไข')}
                            </Link>
                        </Button>
                    </>
                }
            />

            {errors.user && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    {errors.user}
                </p>
            )}

            <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
                <div className="space-y-6">
                    <section className="rounded-xl border bg-card p-5">
                        <div className="mb-4 flex items-center gap-4">
                            <PersonPhoto
                                src={user.avatarUrl}
                                name={user.name}
                                firstName={user.name}
                                size={72}
                            />
                            <div className="min-w-0">
                                <p className="font-semibold">{user.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    {[user.position, user.academicStanding]
                                        .filter((v): v is string => Boolean(v))
                                        .map((v) => t(v))
                                        .join(' ')}
                                </p>
                                <div className="mt-1">
                                    <AccountStatus
                                        isActive={user.isActive}
                                        mustChangePassword={
                                            user.mustChangePassword
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                        <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
                            <Info label={t('ชื่อผู้ใช้')}>
                                <span>{user.username}</span>
                            </Info>
                            <Info label={t('อีเมล')}>{user.email}</Info>
                            <Info label={t('กลุ่มสาระ')}>
                                {user.department ? t(user.department) : '—'}
                                {user.isDepartmentHead &&
                                    ' (' + t('หัวหน้า') + ')'}
                            </Info>
                            <Info label={t('สังกัด')}>
                                {user.workGroup ? t(user.workGroup) : '—'}
                            </Info>
                            {user.role === 'supervisor' && (
                                <Info label={t('ลายเซ็น')}>
                                    {user.hasSignature ? t('มีแล้ว') : t('ยังไม่มี')}
                                </Info>
                            )}
                            <Info label={t('สร้างเมื่อ')}>
                                {formatThaiDateTime(user.createdAt)}
                            </Info>
                        </dl>
                    </section>

                    <section className="space-y-2 rounded-xl border bg-card p-5">
                        <h2 className="mb-2 font-semibold">
                            {t('การจัดการบัญชี')}
                        </h2>
                        <ActionButton
                            icon={<Power />}
                            disabled={protectedAccount}
                            onClick={() => setPending('toggle')}
                        >
                            {user.isActive ? t('ปิดใช้งานบัญชี') : t('เปิดใช้งานบัญชี')}
                        </ActionButton>
                        <ActionButton
                            icon={<KeyRound />}
                            disabled={protectedAccount}
                            onClick={() => setPending('reset')}
                        >
                            {t('รีเซ็ตเป็นรหัสผ่านเริ่มต้น')}
                        </ActionButton>
                        <ActionButton
                            icon={<LockOpen />}
                            onClick={() =>
                                router.post(
                                    unlock(user.id).url,
                                    {},
                                    {
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            {t('ล้างการล็อกการเข้าสู่ระบบ')}
                            {user.isLocked && (
                                <span className="ml-auto text-xs font-semibold text-red-700">
                                    {t('ถูกล็อกอยู่')}
                                </span>
                            )}
                        </ActionButton>
                        {user.role !== 'admin' && (
                            <ActionButton
                                icon={<UserRoundCog />}
                                disabled={!user.isActive}
                                onClick={() =>
                                    void secure.run(() =>
                                        router.post(impersonate(user.id).url),
                                    )
                                }
                            >
                                {t('เข้าใช้งานในนามผู้ใช้นี้')}
                            </ActionButton>
                        )}
                        <ActionButton
                            icon={<Trash2 />}
                            destructive
                            disabled={protectedAccount}
                            onClick={() => setPending('delete')}
                        >
                            {t('ลบผู้ใช้')}
                        </ActionButton>
                        {protectedAccount && (
                            <p className="text-xs text-muted-foreground">
                                {t(
                                    'บัญชีของท่านเอง — ไม่สามารถปิดใช้งาน รีเซ็ตรหัสผ่าน หรือลบได้',
                                )}
                            </p>
                        )}
                    </section>
                </div>

                <div className="space-y-6">
                    <Card
                        title={t('หน้าที่ตามคำสั่ง ({{n}})', { n: duties.length })}
                    >
                        {duties.length === 0 ? (
                            <Empty>{t('ยังไม่มีหน้าที่ตามคำสั่ง')}</Empty>
                        ) : (
                            <ul className="divide-y text-sm">
                                {duties.map((d) => (
                                    <li
                                        key={d.id}
                                        className="flex justify-between gap-3 py-2"
                                    >
                                        <span>
                                            <span className="block">
                                                {d.section ?? d.group}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {d.group} ·{' '}
                                                {t('ปี {{year}}', {
                                                    year: d.academicYear,
                                                })}
                                            </span>
                                        </span>
                                        <span className="h-fit rounded-full bg-muted px-2 py-0.5 text-xs whitespace-nowrap">
                                            {d.roleTitle}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <Card title={t('แบบประเมินทุกรอบ')}>
                        {evaluations.length === 0 ? (
                            <Empty>{t('ยังไม่มีแบบประเมิน')}</Empty>
                        ) : (
                            <ul className="divide-y text-sm">
                                {evaluations.map((ev) => (
                                    <li
                                        key={ev.id}
                                        className="flex items-center justify-between gap-3 py-2"
                                    >
                                        <Link
                                            href={ev.url}
                                            className="hover:underline"
                                        >
                                            {ev.period}
                                        </Link>
                                        <span className="text-xs text-muted-foreground">
                                            {STATUS_LABELS[ev.status]
                                                ? t(STATUS_LABELS[ev.status])
                                                : ev.status}
                                            {ev.totalSupervisor !== null &&
                                                ' · ' +
                                                    t(
                                                        '{{score}} คะแนน ({{level}})',
                                                        {
                                                            score: ev.totalSupervisor,
                                                            level: ev.resultLevel
                                                                ? t(
                                                                      ev.resultLevel,
                                                                  )
                                                                : '',
                                                        },
                                                    )}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <Card title={t('กิจกรรมล่าสุด 20 รายการ')}>
                        {logs.length === 0 ? (
                            <Empty>{t('ยังไม่มีบันทึก')}</Empty>
                        ) : (
                            <ul className="divide-y text-sm">
                                {logs.map((log) => (
                                    <li key={log.id} className="py-2">
                                        <span className="block">
                                            {log.description}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {formatThaiDateTime(log.at)}
                                            {log.by &&
                                                ' · ' +
                                                    t('โดย {{name}}', {
                                                        name: log.by,
                                                    })}
                                            {log.ip && ` · ${log.ip}`} ·{' '}
                                            <code>{log.action}</code>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={pending !== null}
                onOpenChange={(open) => !open && setPending(null)}
                title={
                    pending === 'delete'
                        ? t('ลบผู้ใช้ {{name}}?', { name: user.name })
                        : pending === 'reset'
                          ? t('รีเซ็ตรหัสผ่าน?')
                          : user.isActive
                            ? t('ปิดใช้งานบัญชีนี้?')
                            : t('เปิดใช้งานบัญชีนี้?')
                }
                description={
                    pending === 'delete'
                        ? t(
                              'ระบบจะลบบัญชี ข้อมูลครู รูปประจำตัว และลายเซ็นอย่างถาวร (ลบได้เฉพาะผู้ใช้ที่ยังไม่มีแบบประเมินหรือ SAR)',
                          )
                        : pending === 'reset'
                          ? t(
                                'รหัสผ่านจะกลับเป็นรหัสผ่านเริ่มต้นของโรงเรียน ผู้ใช้ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ และจะถูกออกจากระบบในทุกอุปกรณ์ (ระบบจะไม่แสดงรหัสผ่านบนหน้าจอ)',
                            )
                          : user.isActive
                            ? t('ผู้ใช้จะไม่สามารถเข้าสู่ระบบได้และจะถูกออกจากระบบทันที')
                            : undefined
                }
                confirmLabel={pending === 'delete' ? t('ลบถาวร') : t('ยืนยัน')}
                destructive={pending !== 'toggle' || user.isActive}
                onConfirm={confirmAction}
            />
            {secure.dialog}
        </>
    );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
    return (
        <>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{children}</dd>
        </>
    );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-3 font-semibold">{title}</h2>
            {children}
        </section>
    );
}

function Empty({ children }: { children: ReactNode }) {
    return <p className="text-sm text-muted-foreground">{children}</p>;
}

function ActionButton({
    icon,
    children,
    onClick,
    disabled,
    destructive,
}: {
    icon: ReactNode;
    children: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    destructive?: boolean;
}) {
    return (
        <Button
            variant="outline"
            className={
                destructive
                    ? 'w-full justify-start text-destructive hover:text-destructive'
                    : 'w-full justify-start'
            }
            disabled={disabled}
            onClick={onClick}
        >
            {icon}
            {children}
        </Button>
    );
}
