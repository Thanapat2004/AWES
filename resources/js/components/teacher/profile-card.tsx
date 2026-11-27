import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    AtSign,
    BadgeCheck,
    BookOpen,
    CalendarDays,
    ClipboardList,
    Building2,
    Check,
    Contact,
    Copy,
    FileText,
    KeyRound,
    Mail,
    MessageSquareText,
    Network,
    Phone,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PersonPhoto } from '@/components/person-photo';
import { StatusBadge } from '@/components/teacher/status-badge';
import { cn } from '@/lib/utils';
import { index as contactIndex } from '@/routes/contact';
import { edit as passwordEdit } from '@/routes/teacher/password';
import type {
    TeacherDuties,
    TeacherProfile,
    WorkItemStatus,
} from '@/types/teacher-dashboard';

/**
 * ข้อมูลส่วนตัวของครูที่ login อยู่ (หน้าภาพรวม): โปรไฟล์ · สังกัดและภาระงาน · ช่องทางติดต่อและบัญชีผู้ใช้.
 * Read-only — corrections go through ติดต่อผู้ดูแลระบบ.
 */
export function ProfileCard({
    profile,
    duties,
    facts,
}: {
    profile: TeacherProfile;
    duties?: TeacherDuties | null;
    /** real figures of this teacher shown along the bottom of the card */
    facts?: {
        term: string | null;
        roundName: string | null;
        evaluationStatus: WorkItemStatus | null;
    };
}) {
    const { t } = useTranslation();
    // outside a round the card still shows the school's current term
    const { currentTerm } = usePage().props;
    const role = [profile.position, profile.academicStanding]
        .filter((v): v is string => Boolean(v))
        .map((v) => t(v))
        .join(' ');
    const main = duties?.groups.find((g) => g.isMain) ?? duties?.groups[0];
    const keyDuty = main?.items.find((i) => i.isKey) ?? main?.items[0];
    const dutyCount =
        duties?.groups.reduce((n, g) => n + g.items.length, 0) ?? 0;

    return (
        <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,1fr)]">
            {/* โปรไฟล์ */}
            <div className="relative flex flex-col overflow-hidden rounded-2xl border bg-card p-6 shadow-xs md:col-span-2 xl:col-span-1">
                <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#3b0f70] via-primary to-[#a78bfa]"
                />
                <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
                    <div className="relative shrink-0">
                        <PersonPhoto
                            src={profile.avatarUrl}
                            name={profile.fullName}
                            firstName={profile.firstName}
                            size={136}
                            className="border-4 border-white shadow-md ring-4 ring-primary/15"
                        />
                        <span
                            className="absolute right-1.5 bottom-1.5 flex size-8 items-center justify-center rounded-full border-4 border-card bg-emerald-500 text-white"
                            title={t('บัญชีใช้งานอยู่')}
                        >
                            <Check className="size-4" strokeWidth={3} />
                        </span>
                    </div>
                    <div className="min-w-0">
                        <span className="inline-flex rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
                            {t('ยินดีต้อนรับ')}
                        </span>
                        <h1 className="mt-2 text-2xl leading-tight font-bold sm:text-[1.7rem]">
                            {/* wrap only between name parts, never inside one */}
                            {profile.fullName.split(' ').map((part, i) => (
                                <span key={i} className="whitespace-nowrap">
                                    {i > 0 && ' '}
                                    {part}
                                </span>
                            ))}
                        </h1>
                        <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-secondary-foreground sm:justify-start">
                            <BadgeCheck className="size-5 shrink-0 text-primary" />
                            <span className="font-medium">{role || '—'}</span>
                            {profile.academicRank && (
                                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-muted-foreground">
                                    {t('อันดับ {{rank}}', {
                                        rank: t(profile.academicRank),
                                    })}
                                </span>
                            )}
                        </p>
                        {profile.department && (
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t('กลุ่มสาระการเรียนรู้{{name}}', {
                                    name: t(profile.department),
                                })}
                            </p>
                        )}
                    </div>
                </div>
                {facts && (
                    <dl className="mt-6 divide-y rounded-xl border bg-muted/40">
                        <Fact
                            icon={CalendarDays}
                            label={t('ปีการศึกษา / ภาคเรียน')}
                        >
                            {facts.term ?? currentTerm ?? '—'}
                        </Fact>
                        <Fact
                            icon={ClipboardList}
                            label={
                                facts.roundName
                                    ? t('แบบประเมินรอบ{{name}}', {
                                          name: facts.roundName,
                                      })
                                    : t('แบบประเมินรอบนี้')
                            }
                        >
                            {facts.evaluationStatus ? (
                                <StatusBadge status={facts.evaluationStatus} />
                            ) : (
                                t('ยังไม่เปิดรอบการประเมิน')
                            )}
                        </Fact>
                        <Fact icon={FileText} label={t('หน้าที่ตามคำสั่ง')}>
                            {t('{{n}} รายการ', { n: dutyCount })}
                        </Fact>
                    </dl>
                )}
                <div className="mt-auto pt-5">
                    <p className="border-t pt-4 text-xs text-muted-foreground">
                        {t('หากข้อมูลไม่ถูกต้อง กรุณาแจ้งผู้ดูแลระบบ')}{' '}
                        <Link
                            href={contactIndex()}
                            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                        >
                            <MessageSquareText className="size-3.5" />
                            {t('ติดต่อผู้ดูแลระบบ')}
                        </Link>
                    </p>
                </div>
            </div>

            {/* สังกัดและภาระงาน */}
            <Panel
                icon={Network}
                title={t('สังกัดและภาระงาน')}
                subtitle={t('กลุ่มสาระการเรียนรู้และกลุ่มงานที่สังกัด')}
                footer={
                    duties && dutyCount > 0 ? (
                        <>
                            <span>
                                {t('หน้าที่ตามคำสั่ง {{n}} รายการ', {
                                    n: dutyCount,
                                })}
                            </span>
                            <a
                                href="#duties"
                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                            >
                                {t('ดูหน้าที่ตามคำสั่ง')}
                                <ArrowRight className="size-3.5" />
                            </a>
                        </>
                    ) : (
                        <span>{t('ยังไม่มีหน้าที่ตามคำสั่งในปีการศึกษานี้')}</span>
                    )
                }
            >
                <Tile
                    icon={BookOpen}
                    label={t('กลุ่มสาระการเรียนรู้')}
                    value={profile.department && t(profile.department)}
                />
                <Tile
                    icon={Building2}
                    label={t('สังกัดกลุ่มงานหลัก')}
                    value={profile.workGroup && t(profile.workGroup)}
                    chip={keyDuty?.title}
                />
            </Panel>

            {/* ช่องทางติดต่อและบัญชีผู้ใช้ */}
            <Panel
                icon={Contact}
                title={t('ช่องทางติดต่อและบัญชีผู้ใช้')}
                subtitle={t('ข้อมูลสำหรับติดต่อและเข้าสู่ระบบ')}
                footer={
                    <Link
                        href={passwordEdit()}
                        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                    >
                        <KeyRound className="size-3.5" />
                        {t('เปลี่ยนรหัสผ่าน')}
                    </Link>
                }
            >
                <Row icon={Mail} label={t('อีเมล')} value={profile.email} copy />
                <Row
                    icon={AtSign}
                    label={t('ชื่อผู้ใช้')}
                    value={profile.username}
                />
                <Row
                    icon={Phone}
                    label={t('หมายเลขโทรศัพท์')}
                    value={profile.phone}
                />
            </Panel>
        </section>
    );
}

function Fact({
    icon: Icon,
    label,
    children,
}: {
    icon: LucideIcon;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-center gap-3 px-4 py-2.5">
            <Icon className="size-4 shrink-0 text-primary" />
            <dt className="min-w-0 flex-1 text-sm text-muted-foreground">
                {label}
            </dt>
            <dd className="text-right text-sm font-semibold">{children}</dd>
        </div>
    );
}

function Panel({
    icon: Icon,
    title,
    subtitle,
    footer,
    children,
}: {
    icon: LucideIcon;
    title: string;
    subtitle: string;
    footer: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col rounded-2xl border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3 border-b pb-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                    <h2 className="leading-tight font-bold">{title}</h2>
                    <p className="text-xs text-muted-foreground">{subtitle}</p>
                </div>
            </div>
            <div className="flex flex-1 flex-col gap-3">{children}</div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                {footer}
            </div>
        </div>
    );
}

function Tile({
    icon: Icon,
    label,
    value,
    chip,
}: {
    icon: LucideIcon;
    label: string;
    value: string | null;
    chip?: string;
}) {
    const { t } = useTranslation();

    return (
        <div className="flex items-start gap-3 rounded-xl border bg-muted/50 p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-card text-primary">
                <Icon className="size-5" />
            </span>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="leading-snug font-semibold">
                    {value || t('ยังไม่ได้ระบุ')}
                </p>
                {chip && (
                    <span className="mt-1.5 inline-block max-w-full truncate rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {chip}
                    </span>
                )}
            </div>
        </div>
    );
}

function Row({
    icon: Icon,
    label,
    value,
    copy = false,
}: {
    icon: LucideIcon;
    label: string;
    value: string | null;
    copy?: boolean;
}) {
    const { t } = useTranslation();
    const [copied, setCopied] = useState(false);

    return (
        <div className="flex items-center gap-3 rounded-xl px-1 py-1.5">
            <Icon className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p
                    className={cn(
                        'truncate',
                        value ? 'font-medium' : 'text-muted-foreground italic',
                    )}
                    title={value ?? undefined}
                >
                    {value || t('ไม่ได้ระบุ')}
                </p>
            </div>
            {copy && value && (
                <button
                    type="button"
                    onClick={() => {
                        void navigator.clipboard?.writeText(value).then(() => {
                            setCopied(true);
                            window.setTimeout(() => setCopied(false), 1500);
                        });
                    }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    aria-label={copied ? t('คัดลอกแล้ว') : t('คัดลอก')}
                    title={copied ? t('คัดลอกแล้ว') : t('คัดลอก')}
                >
                    {copied ? (
                        <Check className="size-4 text-emerald-600" />
                    ) : (
                        <Copy className="size-4" />
                    )}
                </button>
            )}
        </div>
    );
}
