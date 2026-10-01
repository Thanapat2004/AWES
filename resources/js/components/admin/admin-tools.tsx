import { Link } from '@inertiajs/react';
import {
    ChevronRight,
    CircleAlert,
    Database,
    DatabaseBackup,
    Download,
    LogIn,
    ScrollText,
    Search,
    ShieldCheck,
    Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatThaiDateTime } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { download as backupDownload } from '@/routes/admin/backup';
import { index as databaseIndex } from '@/routes/admin/database';
import { activity as activityRoute } from '@/routes/admin/logs';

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
        recent: { id: number; description: string; at: string | null }[];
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

/**
 * เครื่องมือผู้ดูแลระบบ (admin overview): database browser, backup and the activity / sign-in log.
 * Server health and log files are checked in Plesk, so they are not here. Every number is real.
 */
export function AdminToolsPanel({ tools }: { tools: AdminTools }) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const authLogs = activityRoute({ query: { group: 'auth' } }).url;

    const cards: { key: string; keywords: string; node: ReactNode }[] = [
        {
            key: 'database',
            keywords: 'ฐานข้อมูล database csv ตาราง', // i18n-ignore
            node: (
                <ToolCard
                    accent="#2a78d6"
                    icon={Database}
                    title={t('ฐานข้อมูล')}
                    caption={t('ดูและแก้ไขข้อมูล')}
                    description={t(
                        'ดู ค้นหา และแก้ไขข้อมูลในตารางที่อนุญาต · ส่งออก CSV',
                    )}
                    href={databaseIndex().url}
                    footer={
                        <>
                            <span className="font-semibold text-foreground">
                                {t('{{n}} ตาราง', { n: tools.database.tables })}{' '}
                                <span className="font-normal text-muted-foreground">
                                    {t('(แก้ไขได้ {{n}})', {
                                        n: tools.database.editable,
                                    })}
                                </span>
                            </span>
                            <FooterLink href={databaseIndex().url}>
                                {t('เปิดฐานข้อมูล')}
                            </FooterLink>
                        </>
                    }
                >
                    <Metric
                        label={t('ขนาดรวม')}
                        value={tools.database.size ?? '—'}
                    />
                    <Metric
                        label={t('จำนวนแถวรวม')}
                        value={t('{{n}} แถว', {
                            n: tools.database.rows.toLocaleString('th-TH'),
                        })}
                    />
                    <Metric
                        label={t('คอลัมน์ลับ (รหัสผ่าน / token)')}
                        value={t('ซ่อนเสมอ')}
                        tone="ok"
                    />
                </ToolCard>
            ),
        },
        {
            key: 'backup',
            keywords: 'สำรองข้อมูล backup zip', // i18n-ignore
            node: (
                <ToolCard
                    accent="#1baf7a"
                    icon={DatabaseBackup}
                    title={t('สำรองข้อมูล')}
                    caption={t('ดาวน์โหลดไฟล์สำรอง')}
                    description={t(
                        'ดาวน์โหลดไฟล์ ZIP (CSV ทุกตาราง) · ต้องยืนยันรหัสผ่าน',
                    )}
                    href={backupDownload().url}
                    external
                    footer={
                        <>
                            <a
                                href={backupDownload().url}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10"
                            >
                                <Download className="size-4" />{' '}
                                {t('ดาวน์โหลดตอนนี้')}
                            </a>
                            <span className="text-xs">
                                {t('สำรองแล้ว {{n}} ครั้ง', {
                                    n: tools.backup.total,
                                })}
                            </span>
                        </>
                    }
                >
                    <Metric
                        label={t('สำรองล่าสุด')}
                        value={
                            tools.backup.lastAt
                                ? formatThaiDateTime(tools.backup.lastAt)
                                : t('ยังไม่เคยสำรอง')
                        }
                    />
                    <Metric
                        label={t('โดย')}
                        value={tools.backup.lastBy ?? '—'}
                    />
                    <p className="mt-1 flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground">
                        <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" />
                        {t(
                            'ไม่มีรหัสผ่านในไฟล์ · สำรองไฟล์แนบใช้ Backup Manager ของ Plesk',
                        )}
                    </p>
                </ToolCard>
            ),
        },
        {
            key: 'activity',
            keywords: 'log กิจกรรม activity', // i18n-ignore
            node: (
                <ToolCard
                    accent="#0ea5e9"
                    icon={ScrollText}
                    title={t('Log กิจกรรม')}
                    caption={t('กิจกรรมล่าสุด')}
                    description={t(
                        'ทุกการแก้ไขข้อมูลของผู้ดูแลระบบ พร้อมค่าเดิมและค่าใหม่',
                    )}
                    href={activityRoute().url}
                    footer={
                        <>
                            <span className="font-semibold text-foreground">
                                {t('วันนี้ {{n}} รายการ', {
                                    n: tools.activity.today,
                                })}
                            </span>
                            <FooterLink href={activityRoute().url}>
                                {t('ดูทั้งหมด')}
                            </FooterLink>
                        </>
                    }
                >
                    {tools.activity.recent.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t('ยังไม่มีกิจกรรม')}
                        </p>
                    ) : (
                        tools.activity.recent.map((a) => (
                            <Metric
                                key={a.id}
                                label={a.description}
                                value={a.at ? formatThaiDateTime(a.at) : ''}
                                muted
                            />
                        ))
                    )}
                    {tools.activity.lastBy && (
                        <p className="mt-1 flex items-center justify-between gap-2 border-t pt-2 text-xs">
                            <span className="truncate text-primary">
                                {t('ล่าสุดโดย: {{name}}', {
                                    name: tools.activity.lastBy,
                                })}
                            </span>
                            {tools.activity.lastIp && (
                                <span className="shrink-0 rounded bg-primary/10 px-1.5 text-primary">
                                    IP {tools.activity.lastIp}
                                </span>
                            )}
                        </p>
                    )}
                </ToolCard>
            ),
        },
        {
            key: 'auth',
            keywords: 'log การเข้าสู่ระบบ login ปลดล็อก', // i18n-ignore
            node: (
                <ToolCard
                    accent="#6366f1"
                    icon={LogIn}
                    title={t('Log การเข้าสู่ระบบ')}
                    caption={t('ประวัติการเข้าสู่ระบบ')}
                    description={t('ประวัติการเข้าสู่ระบบ 14 วัน · ปลดล็อกบัญชีที่ถูกล็อก')}
                    href={authLogs}
                    footer={
                        <>
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm font-medium whitespace-nowrap',
                                    tools.auth.failed24 > 20
                                        ? 'border-red-200 bg-red-50 text-red-700'
                                        : 'border-muted bg-muted text-muted-foreground',
                                )}
                            >
                                <CircleAlert className="size-4" />
                                {t('ล้มเหลว 24 ชม. {{n}} ครั้ง', {
                                    n: tools.auth.failed24,
                                })}
                            </span>
                            <FooterLink href={authLogs}>
                                {t('ปลดล็อกผู้ใช้')}
                            </FooterLink>
                        </>
                    }
                >
                    <Metric
                        label={t('เข้าสู่ระบบสำเร็จ (14 วัน)')}
                        value={t('{{n}} ครั้ง', { n: tools.auth.success14 })}
                        tone="ok"
                    />
                    <Metric
                        label={t('ล้มเหลว (14 วัน)')}
                        value={t('{{n}} ครั้ง', { n: tools.auth.failed14 })}
                        tone={tools.auth.failed14 > 0 ? 'bad' : undefined}
                    />
                    <Metric
                        label={t('ถูกล็อกชั่วคราว (24 ชม.)')}
                        value={t('{{n}} ครั้ง', { n: tools.auth.lockouts24 })}
                    />
                </ToolCard>
            ),
        },
    ];

    const needle = query.trim().toLowerCase();
    const visible = needle
        ? cards.filter((c) => c.keywords.toLowerCase().includes(needle))
        : cards;

    return (
        <section className="mb-8 rounded-3xl border bg-card p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-4 border-b pb-5 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Wrench className="size-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold">
                            {t('เครื่องมือผู้ดูแลระบบ')}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {t(
                                'จัดการฐานข้อมูล สำรองข้อมูล และตรวจสอบกิจกรรมของระบบ',
                            )}
                        </p>
                    </div>
                </div>
                <label className="relative lg:w-80">
                    <span className="sr-only">{t('ค้นหาเครื่องมือ')}</span>
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('ค้นหาเครื่องมือ...')}
                        className="h-10 w-full rounded-xl border bg-card pr-3 pl-9 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                </label>
            </div>

            {visible.length > 0 ? (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                    {visible.map((c) => (
                        <div key={c.key} className="min-w-0">
                            {c.node}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {t('ไม่พบเครื่องมือที่ค้นหา')}
                </p>
            )}
        </section>
    );
}

function ToolCard({
    accent,
    icon: Icon,
    title,
    caption,
    description,
    href,
    external = false,
    footer,
    children,
}: {
    accent: string;
    icon: LucideIcon;
    title: string;
    caption: string;
    description: string;
    href: string;
    external?: boolean;
    footer: ReactNode;
    children: ReactNode;
}) {
    const heading = (
        <>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{title}</span>
                <span className="block text-xs text-muted-foreground">
                    {caption}
                </span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </>
    );

    return (
        <div
            className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-xs"
            style={{ borderTop: `4px solid ${accent}` }}
        >
            <div className="flex flex-1 flex-col p-5">
                {external ? (
                    <a href={href} className="group flex items-center gap-3">
                        {heading}
                    </a>
                ) : (
                    <Link href={href} className="group flex items-center gap-3">
                        {heading}
                    </Link>
                )}
                <p className="mt-3 text-sm text-muted-foreground">
                    {description}
                </p>
                <div className="mt-4 flex-1 space-y-2 rounded-xl border bg-muted/40 p-3">
                    {children}
                </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t px-5 py-3.5 text-sm text-muted-foreground">
                {footer}
            </div>
        </div>
    );
}

function Metric({
    label,
    value,
    tone,
    muted = false,
}: {
    label: string;
    value: string;
    tone?: 'ok' | 'bad';
    muted?: boolean;
}) {
    return (
        <p className="flex items-center justify-between gap-3 text-sm">
            <span
                className="min-w-0 truncate text-muted-foreground"
                title={label}
            >
                {label}
            </span>
            <span
                className={cn(
                    'shrink-0 font-semibold tabular-nums',
                    muted && 'font-normal text-muted-foreground',
                    tone === 'ok' && 'text-emerald-700',
                    tone === 'bad' && 'text-red-700',
                )}
            >
                {value}
            </span>
        </p>
    );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Link
            href={href}
            className="shrink-0 font-medium text-primary hover:underline"
        >
            {children}
        </Link>
    );
}
