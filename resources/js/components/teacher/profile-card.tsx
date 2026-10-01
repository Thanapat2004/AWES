import { AtSign, Building2, Mail, Network, Phone } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PersonPhoto } from '@/components/person-photo';
import type { TeacherProfile } from '@/types/teacher-dashboard';
import { useTranslation } from 'react-i18next';

/** ข้อมูลส่วนตัวของครูที่ login อยู่ (หน้าภาพรวม). */
export function ProfileCard({ profile }: { profile: TeacherProfile }) {
    const { t } = useTranslation();
    const role = [profile.position, profile.academicStanding]
        .filter(Boolean)
        .map((value) => t(value as string))
        .join(' ');

    return (
        <section className="mb-8 flex flex-col gap-6 rounded-xl border bg-card p-6 md:flex-row md:items-center">
            <PersonPhoto
                src={profile.avatarUrl}
                name={profile.fullName}
                firstName={profile.firstName}
                size={80}
                className="border-4 border-primary/15"
            />
            <div className="min-w-0 flex-1">
                <p className="text-sm text-muted-foreground">{t('ยินดีต้อนรับ')}</p>
                <h1 className="text-2xl font-semibold">{profile.fullName}</h1>
                <p className="mt-1 text-secondary-foreground">
                    {role || '—'}
                    {profile.academicRank && (
                        <span className="text-muted-foreground">
                            {' '}
                            ·{' '}
                            {t('อันดับ {{rank}}', {
                                rank: t(profile.academicRank),
                            })}
                        </span>
                    )}
                </p>
                <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <Item
                        icon={Building2}
                        label={t('กลุ่มสาระ')}
                        value={profile.department && t(profile.department)}
                    />
                    <Item
                        icon={Network}
                        label={t('สังกัดกลุ่มงาน')}
                        value={profile.workGroup && t(profile.workGroup)}
                    />
                    <Item icon={Mail} label={t('อีเมล')} value={profile.email} />
                    <Item
                        icon={AtSign}
                        label={t('ชื่อผู้ใช้')}
                        value={profile.username}
                    />
                    <Item
                        icon={Phone}
                        label={t('โทรศัพท์')}
                        value={profile.phone}
                    />
                </dl>
            </div>
        </section>
    );
}

function Item({
    icon: Icon,
    label,
    value,
}: {
    icon: LucideIcon;
    label: string;
    value: string | null;
}) {
    return (
        <div className="flex min-w-0 items-center gap-2">
            <Icon className="size-4 shrink-0 text-primary" />
            <dt className="sr-only">{label}</dt>
            <dd className="truncate" title={value ?? undefined}>
                <span className="text-muted-foreground">{label}: </span>
                {value || '—'}
            </dd>
        </div>
    );
}
