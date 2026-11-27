import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Database,
    DatabaseBackup,
    Download,
    LogIn,
    ScrollText,
    ShieldCheck,
    CalendarCheck,
    CalendarPlus,
    FileUp,
    Megaphone,
    SquarePen,
    Terminal,
    UserPlus,
    Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Screwdriver } from '@/components/icons/screwdriver';
import { formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import {
    index as announcementsIndex,
    store as announcementsStore,
} from '@/routes/admin/announcements';
import { download as backupDownload } from '@/routes/admin/backup';
import { index as databaseIndex } from '@/routes/admin/database';
import { activity as activityRoute } from '@/routes/admin/logs';
import {
    create as periodsCreate,
    index as periodsIndex,
} from '@/routes/admin/periods';
import { create as usersCreate } from '@/routes/admin/users';
import { show as usersImport } from '@/routes/admin/users/import';

export type AdminTools = {
    database: {
        tables: number;
        editable: number;
        rows: number;
        size: string | null;
    };
    backup: { lastAt: string | null; lastBy: string | null; total: number };
    activity: {
        today: number;
        recent: {
            id: number;
            description: string;
            action: string;
            by: string | null;
            at: string | null;
        }[];
        lastBy: string | null;
        lastIp: string | null;
    };
    auth: {
        success14: number;
        failed14: number;
        failed24: number;
        lockouts24: number;
    };
};

type ToolKey = 'database' | 'backup' | 'activity' | 'auth';

const num = (n: number) => n.toLocaleString('th-TH');

/**
 * เครื่องมือผู้ดูแลระบบ (admin overview) as a bento grid: the four tools to pick from with the selected one's
 * details, sign-in figures, shortcuts to the pages used most and the latest activity. Every number comes from the server —
 * nothing is made up. Server health and log files are checked in Plesk, so they are not here.
 */
export function AdminToolsPanel({ tools }: { tools: AdminTools }) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState<ToolKey>('database');
    const authLogs = activityRoute({ query: { group: 'auth' } }).url;

    const items: Record<
        ToolKey,
        {
            icon: LucideIcon;
            title: string;
            value: string;
            description: string;
            big: string;
            rows: { label: string; value: string; tone?: 'ok' | 'bad' }[];
            action: ReactNode;
        }
    > = {
        database: {
            icon: Database,
            title: t('ฐานข้อมูล'),
            value: t('{{n}} ตาราง', { n: tools.database.tables }),
            description: t(
                'เรียกดู ค้นหา และแก้ไขข้อมูลในตารางที่ได้รับอนุญาต · ส่งออก CSV',
            ),
            big: tools.database.size ?? num(tools.database.rows),
            rows: [
                {
                    label: t('จำนวนแถวรวม'),
                    value: t('{{n}} แถว', { n: num(tools.database.rows) }),
                },
                {
                    label: t('ตารางที่แก้ไขได้'),
                    value: t('{{n}} ตาราง', { n: tools.database.editable }),
                },
                {
                    label: t('คอลัมน์ลับ (รหัสผ่าน / token)'),
                    value: t('ซ่อนเสมอ'),
                    tone: 'ok',
                },
            ],
            action: (
                <ActionLink href={databaseIndex().url}>
                    {t('เปิดฐานข้อมูล')}
                </ActionLink>
            ),
        },
        backup: {
            icon: DatabaseBackup,
            title: t('สำรองข้อมูล'),
            value: t('สำรองแล้ว {{n}} ครั้ง', { n: tools.backup.total }),
            description: t('ดาวน์โหลดไฟล์ ZIP (CSV ทุกตาราง) · ต้องยืนยันรหัสผ่าน'),
            big: tools.backup.lastAt
                ? formatThaiDateTime(tools.backup.lastAt)
                : t('ยังไม่เคยสำรองข้อมูล'),
            rows: [
                { label: t('โดย'), value: tools.backup.lastBy ?? '—' },
                {
                    label: t('จำนวนครั้งที่สำรอง'),
                    value: t('{{n}} ครั้ง', { n: tools.backup.total }),
                },
            ],
            action: (
                <a
                    href={backupDownload().url}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                    <Download className="size-4" /> {t('ดาวน์โหลดทันที')}
                </a>
            ),
        },
        activity: {
            icon: ScrollText,
            title: t('Log กิจกรรม'),
            value: t('วันนี้ {{n}} รายการ', { n: tools.activity.today }),
            description: t('บันทึกการแก้ไขข้อมูลทั้งหมดของผู้ดูแลระบบ พร้อมค่าเดิมและค่าใหม่'),
            big: num(tools.activity.today),
            rows: [
                {
                    label: t('ล่าสุดโดย: {{name}}', {
                        name: tools.activity.lastBy ?? '—',
                    }),
                    value: tools.activity.lastIp
                        ? `IP ${tools.activity.lastIp}`
                        : '—',
                },
            ],
            action: (
                <ActionLink href={activityRoute().url}>
                    {t('ดูทั้งหมด')}
                </ActionLink>
            ),
        },
        auth: {
            icon: LogIn,
            title: t('Log การเข้าสู่ระบบ'),
            value: t('{{n}} ครั้ง', { n: num(tools.auth.success14) }),
            description: t('ประวัติการเข้าสู่ระบบ 14 วัน · ปลดล็อกบัญชีที่ถูกล็อก'),
            big: num(tools.auth.success14),
            rows: [
                {
                    label: t('ล้มเหลว (14 วัน)'),
                    value: t('{{n}} ครั้ง', { n: num(tools.auth.failed14) }),
                    tone: tools.auth.failed14 > 0 ? 'bad' : undefined,
                },
                {
                    label: t('ถูกล็อกชั่วคราว (24 ชม.)'),
                    value: t('{{n}} ครั้ง', { n: tools.auth.lockouts24 }),
                },
            ],
            action: <ActionLink href={authLogs}>{t('ปลดล็อกผู้ใช้')}</ActionLink>,
        },
    };

    const current = items[selected];

    // quick ways into the pages admins use most — plain links, nothing changes until the page opens
    const shortcuts: {
        icon: LucideIcon;
        label: string;
        href: string;
        method?: 'get' | 'post';
    }[] = [
        { icon: UserPlus, label: t('เพิ่มผู้ใช้'), href: usersCreate().url },
        {
            icon: FileUp,
            label: t('นำเข้าผู้ใช้ (CSV)'),
            href: usersImport().url,
        },
        {
            icon: SquarePen,
            label: t('สร้างประกาศ'),
            href: announcementsStore().url,
            method: 'post',
        },
        {
            icon: Megaphone,
            label: t('จัดการประกาศ'),
            href: announcementsIndex().url,
        },
        {
            icon: CalendarPlus,
            label: t('สร้างรอบประเมิน'),
            href: periodsCreate().url,
        },
        {
            icon: CalendarCheck,
            label: t('เปิด / ปิดรอบประเมิน'),
            href: periodsIndex().url,
        },
    ];
    const bigCaption: Record<ToolKey, string> = {
        database: tools.database.size ? t('ขนาดรวม') : t('จำนวนแถวรวม'),
        backup: t('สำรองล่าสุด'),
        activity: t('กิจกรรมวันนี้'),
        auth: t('เข้าสู่ระบบสำเร็จ (14 วัน)'),
    };

    return (
        <section className="mb-8 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* ---------- เครื่องมือ (pick one) + รายละเอียด ---------- */}
            <div className="flex flex-col rounded-3xl border bg-card p-6 sm:p-8">
                <span className="inline-flex w-fit items-center gap-2 rounded-full border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
                    <Wrench className="size-3.5" /> {t('เครื่องมือผู้ดูแลระบบ')}
                </span>
                <h2 className="mt-4 text-2xl font-bold">
                    {t('จัดการและตรวจสอบระบบ')}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t('คลิกเครื่องมือเพื่อดูรายละเอียด')}
                </p>

                <div
                    role="tablist"
                    aria-label={t('เครื่องมือผู้ดูแลระบบ')}
                    className="mt-6 grid gap-3 sm:grid-cols-2"
                >
                    {(Object.keys(items) as ToolKey[]).map((key) => {
                        const item = items[key];
                        const Icon = item.icon;
                        const active = key === selected;

                        return (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setSelected(key)}
                                className={cn(
                                    'flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-colors',
                                    active
                                        ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
                                        : 'bg-card hover:bg-muted/50',
                                )}
                            >
                                <Icon
                                    className={cn(
                                        'size-6',
                                        active
                                            ? 'text-primary'
                                            : 'text-muted-foreground',
                                    )}
                                />
                                <span>
                                    <span className="block font-semibold">
                                        {item.title}
                                    </span>
                                    <span className="block text-sm text-muted-foreground">
                                        {item.value}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div
                    role="tabpanel"
                    className="mt-5 flex flex-1 flex-col rounded-2xl border bg-muted/40 p-5 sm:p-6"
                >
                    <p className="text-xs text-muted-foreground">
                        {t('รายการที่เลือก')}
                    </p>
                    <p className="mt-1 text-xl font-bold">{current.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {current.description}
                    </p>
                    <p className="mt-4 text-xs text-muted-foreground">
                        {bigCaption[selected]}
                    </p>
                    <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                        {current.big}
                    </p>
                    <dl className="mt-4 space-y-1.5 border-t pt-3">
                        {current.rows.map((row) => (
                            <div
                                key={row.label}
                                className="flex items-center justify-between gap-3 text-sm"
                            >
                                <dt className="min-w-0 truncate text-muted-foreground">
                                    {row.label}
                                </dt>
                                <dd
                                    className={cn(
                                        'shrink-0 font-semibold tabular-nums',
                                        row.tone === 'ok' && 'text-emerald-700',
                                        row.tone === 'bad' && 'text-red-700',
                                    )}
                                >
                                    {row.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                        {selected === 'backup' ? (
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" />
                                {t(
                                    'ไฟล์สำรองไม่มีข้อมูลรหัสผ่าน · การสำรองไฟล์แนบให้ใช้ Backup Manager ของ Plesk',
                                )}
                            </span>
                        ) : (
                            <span />
                        )}
                        {current.action}
                    </div>
                </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-rows-[auto_1fr]">
                {/* ---------- การเข้าสู่ระบบ ---------- */}
                <Bento
                    icon={LogIn}
                    title={t('การเข้าสู่ระบบ')}
                    subtitle={t('สถิติจาก Log การเข้าสู่ระบบ')}
                    chip={t('24 ชม. / 14 วัน')}
                >
                    <Stat
                        label={t('เข้าสู่ระบบสำเร็จ (14 วัน)')}
                        value={num(tools.auth.success14)}
                        tone="ok"
                    />
                    <Stat
                        label={t('ล้มเหลว (14 วัน)')}
                        value={num(tools.auth.failed14)}
                        tone={tools.auth.failed14 > 0 ? 'bad' : undefined}
                    />
                    <Stat
                        label={t('ล้มเหลว (24 ชม.)')}
                        value={num(tools.auth.failed24)}
                        tone={tools.auth.failed24 > 0 ? 'bad' : undefined}
                    />
                    <Stat
                        label={t('ถูกล็อกชั่วคราว (24 ชม.)')}
                        value={num(tools.auth.lockouts24)}
                    />
                </Bento>

                {/* ---------- ทางลัด ---------- */}
                <Bento
                    icon={Screwdriver}
                    title={t('ทางลัด')}
                    subtitle={t('ไปยังงานที่ใช้บ่อย')}
                >
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                        {shortcuts.map((s) => (
                            <Link
                                key={s.label}
                                href={s.href}
                                method={s.method}
                                as={s.method === 'post' ? 'button' : 'a'}
                                className="group flex flex-col items-center justify-center gap-2 rounded-xl border bg-muted/40 px-2 py-3.5 text-center transition-colors hover:border-primary/40 hover:bg-primary/5"
                            >
                                <s.icon className="size-5 text-primary transition-transform group-hover:-translate-y-0.5" />
                                <span className="text-xs leading-tight font-medium">
                                    {s.label}
                                </span>
                            </Link>
                        ))}
                    </div>
                </Bento>

                {/* ---------- กิจกรรมล่าสุด ---------- */}
                <div className="flex flex-col rounded-3xl border bg-card p-6 sm:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <span className="flex size-11 items-center justify-center rounded-xl border bg-muted/60 text-foreground">
                                <Terminal className="size-5" />
                            </span>
                            <p className="text-lg font-bold">
                                {t('กิจกรรมล่าสุด')}
                            </p>
                        </div>
                        <Link
                            href={activityRoute().url}
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        >
                            {t('ดูทั้งหมด')} <ArrowRight className="size-4" />
                        </Link>
                    </div>
                    <ol className="mt-5 flex-1 overflow-hidden rounded-2xl border bg-muted/40 py-3 text-sm">
                        {tools.activity.recent.length === 0 ? (
                            <li className="px-4 py-2 text-muted-foreground">
                                {t('ยังไม่มีกิจกรรม')}
                            </li>
                        ) : (
                            tools.activity.recent.map((log, i) => (
                                <li
                                    key={log.id}
                                    className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 px-4 py-1.5 sm:grid-cols-[2rem_minmax(0,1fr)_auto]"
                                >
                                    <span className="text-right text-muted-foreground/70 tabular-nums">
                                        {i + 1}
                                    </span>
                                    <span
                                        className="min-w-0 truncate"
                                        title={log.description}
                                    >
                                        {log.by && (
                                            <span className="font-semibold text-primary">
                                                {log.by}{' '}
                                            </span>
                                        )}
                                        {log.description}
                                    </span>
                                    <span className="col-start-2 text-xs text-muted-foreground sm:col-start-auto sm:text-sm">
                                        {log.at
                                            ? formatThaiDateTime(log.at)
                                            : ''}
                                    </span>
                                </li>
                            ))
                        )}
                    </ol>
                </div>
            </div>
        </section>
    );
}

function Bento({
    icon: Icon,
    title,
    subtitle,
    chip,
    children,
}: {
    icon: LucideIcon | ComponentType<{ className?: string }>;
    title: string;
    subtitle: string;
    chip?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex min-w-0 flex-col rounded-3xl border bg-card p-6">
            <div className="flex items-start justify-between gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl border bg-muted/60 text-foreground">
                    <Icon className="size-5" />
                </span>
                {chip && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                        {chip}
                    </span>
                )}
            </div>
            <p className="mt-4 text-lg font-bold">{title}</p>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
            <div className="mt-4 space-y-2.5">{children}</div>
        </div>
    );
}

function Stat({
    label,
    value,
    tone,
}: {
    label: string;
    value: string;
    tone?: 'ok' | 'bad';
}) {
    return (
        <div className="flex items-end justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-2.5">
            <span>
                <span className="block text-xs text-muted-foreground">
                    {label}
                </span>
                <span className="block text-xl font-bold tabular-nums">
                    {value}
                </span>
            </span>
            {tone && (
                <span
                    aria-hidden
                    className={cn(
                        'mb-2 size-2 rounded-full',
                        tone === 'ok' ? 'bg-emerald-500' : 'bg-red-500',
                    )}
                />
            )}
        </div>
    );
}

function ActionLink({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Link
            href={href}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
            {children} <ArrowRight className="size-4" />
        </Link>
    );
}
