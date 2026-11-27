import { Head, router } from '@inertiajs/react';
import { ChevronDown, ChevronRight, Download, LockOpen } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoginChartCard } from '@/components/admin/login-chart';
import type { LoginDay } from '@/components/admin/login-chart';
import {
    ADMIN_OVERVIEW,
    PageHeader,
    selectClass,
} from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { TablePanel } from '@/components/table-panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatThaiDateTime } from '@/lib/thai-date';
import { activity as activityRoute } from '@/routes/admin/logs';
import { exportMethod } from '@/routes/admin/logs/activity';
import { unlock } from '@/routes/admin/users';
import type { Paginated } from '@/types/admin';

type Log = {
    id: number;
    at: string | null;
    user: string | null;
    impersonator: string | null;
    action: string;
    subject: string | null;
    description: string;
    ip: string | null;
    diff: { key: string; old: string | null; new: string | null }[];
    extra: Record<string, string | null>;
    /** sign-in rows */
    login: string | null;
    device: string | null;
    accountId: number | null;
    unlockable: boolean;
};

type Filters = {
    user: number | null;
    group: string | null;
    subject: string | null;
    from: string | null;
    to: string | null;
    search: string | null;
};

const GROUP_LABELS: Record<string, string> = {
    user: 'ผู้ใช้',
    period: 'รอบการประเมิน',
    announcement: 'ประกาศ',
    db: 'ฐานข้อมูล',
    system: 'ระบบ',
    evaluation: 'แบบประเมิน',
    auth: 'การเข้าสู่ระบบ',
};

export default function ActivityLogs({
    daily,
    logs,
    filters,
    groups,
    users,
    subjectTypes,
}: {
    daily: LoginDay[];
    logs: Paginated<Log>;
    filters: Filters;
    groups: string[];
    users: { id: number; name: string }[];
    subjectTypes: { value: string; label: string }[];
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState<number[]>([]);
    const [search, setSearch] = useState(filters.search ?? '');
    const query = (next: Partial<Filters>) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(
                ([, v]) => v !== null && v !== '',
            ),
        );
    const apply = (next: Partial<Filters>) =>
        router.get(
            activityRoute({ query: query(next) }).url,
            {},
            { preserveState: true, replace: true },
        );

    return (
        <>
            <Head title={t('Log กิจกรรม')} />
            <PageHeader
                back={ADMIN_OVERVIEW}
                title={t('Log กิจกรรมและการเข้าสู่ระบบ')}
                description={t(
                    'กิจกรรมของผู้ดูแลระบบ เหตุการณ์สำคัญ และการเข้าสู่ระบบ (ไม่สามารถแก้ไขหรือลบได้ · ไม่จัดเก็บรหัสผ่านที่กรอก)',
                )}
            />

            <div className="mb-6">
                <LoginChartCard days={daily} />
            </div>

            <TablePanel
                title={t('บันทึกกิจกรรม')}
                meta={[t('{{n}} รายการ', { n: logs.total })]}
                search={{
                    value: search,
                    onChange: setSearch,
                    onSubmit: (value) => apply({ search: value || null }),
                    placeholder: t('ค้นหาข้อความ แล้วกด Enter'),
                }}
                actions={
                    <Button variant="outline" asChild>
                        <a href={exportMethod({ query: query({}) }).url}>
                            <Download /> {t('ส่งออก CSV')}
                        </a>
                    </Button>
                }
                toolbar={
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label={t('ผู้ใช้')}
                            className={selectClass}
                            value={filters.user ?? ''}
                            onChange={(e) =>
                                apply({
                                    user: e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                })
                            }
                        >
                            <option value="">{t('ทุกผู้ใช้')}</option>
                            {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.name}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label={t('กลุ่ม')}
                            className={selectClass}
                            value={filters.group ?? ''}
                            onChange={(e) =>
                                apply({ group: e.target.value || null })
                            }
                        >
                            <option value="">{t('ทุกกลุ่ม')}</option>
                            {groups.map((g) => (
                                <option key={g} value={g}>
                                    {GROUP_LABELS[g] ? t(GROUP_LABELS[g]) : g}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label={t('ประเภทข้อมูล')}
                            className={selectClass}
                            value={filters.subject ?? ''}
                            onChange={(e) =>
                                apply({ subject: e.target.value || null })
                            }
                        >
                            <option value="">{t('ทุกประเภทข้อมูล')}</option>
                            {subjectTypes.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                        <Input
                            type="date"
                            className="w-40"
                            aria-label={t('ตั้งแต่วันที่')}
                            value={filters.from ?? ''}
                            onChange={(e) =>
                                apply({ from: e.target.value || null })
                            }
                        />
                        <Input
                            type="date"
                            className="w-40"
                            aria-label={t('ถึงวันที่')}
                            value={filters.to ?? ''}
                            onChange={(e) =>
                                apply({ to: e.target.value || null })
                            }
                        />
                    </div>
                }
                footer={<Pagination page={logs} />}
            >
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-8" />
                            <TableHead>{t('เวลา')}</TableHead>
                            <TableHead>{t('ผู้กระทำ')}</TableHead>
                            <TableHead>{t('รายการ')}</TableHead>
                            <TableHead>action</TableHead>
                            <TableHead>{t('IP / อุปกรณ์')}</TableHead>
                            <TableHead />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {logs.data.map((log) => {
                            const expandable =
                                log.diff.length > 0 ||
                                Object.keys(log.extra).length > 0;
                            const isOpen = open.includes(log.id);

                            return (
                                <Fragment key={log.id}>
                                    <TableRow>
                                        <TableCell>
                                            {expandable && (
                                                <button
                                                    type="button"
                                                    aria-expanded={isOpen}
                                                    aria-label={t('ดูรายละเอียด')}
                                                    onClick={() =>
                                                        setOpen(
                                                            isOpen
                                                                ? open.filter(
                                                                      (id) =>
                                                                          id !==
                                                                          log.id,
                                                                  )
                                                                : [
                                                                      ...open,
                                                                      log.id,
                                                                  ],
                                                        )
                                                    }
                                                    className="rounded p-1 hover:bg-muted"
                                                >
                                                    {isOpen ? (
                                                        <ChevronDown className="size-4" />
                                                    ) : (
                                                        <ChevronRight className="size-4" />
                                                    )}
                                                </button>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs whitespace-nowrap">
                                            {formatThaiDateTime(log.at)}
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            {log.user ?? (
                                                <span className="text-muted-foreground">
                                                    {t('ระบบ / ไม่ได้เข้าสู่ระบบ')}
                                                </span>
                                            )}
                                            {log.impersonator && (
                                                <span className="block text-amber-700">
                                                    {t('ในนามโดย {{name}}', {
                                                        name: log.impersonator,
                                                    })}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            {log.description}
                                            {log.login && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {t('ชื่อที่ใช้เข้าสู่ระบบ:')}{' '}
                                                    <span>{log.login}</span>
                                                </span>
                                            )}
                                            {log.subject && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {log.subject}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <code className="text-xs">
                                                {log.action}
                                            </code>
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {log.ip ?? '—'}
                                            {log.device && (
                                                <span className="block">
                                                    {log.device}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {log.unlockable &&
                                                log.accountId !== null && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            router.post(
                                                                unlock(
                                                                    log.accountId!,
                                                                ).url,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <LockOpen />{' '}
                                                        {t('ปลดล็อก')}
                                                    </Button>
                                                )}
                                        </TableCell>
                                    </TableRow>
                                    {isOpen && (
                                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                                            <TableCell />
                                            <TableCell colSpan={6}>
                                                {log.diff.length > 0 && (
                                                    <Table className="mb-2 text-xs">
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead className="h-8 w-1/4 px-0 pr-2 text-xs">
                                                                    {t('ฟิลด์')}
                                                                </TableHead>
                                                                <TableHead className="h-8 px-0 pr-2 text-xs">
                                                                    {t('ค่าเดิม')}
                                                                </TableHead>
                                                                <TableHead className="h-8 px-0 text-xs">
                                                                    {t('ค่าใหม่')}
                                                                </TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {log.diff.map(
                                                                (d) => (
                                                                    <TableRow
                                                                        key={
                                                                            d.key
                                                                        }
                                                                        className="align-top hover:bg-transparent"
                                                                    >
                                                                        <TableCell className="px-0 py-1 pr-2">
                                                                            {
                                                                                d.key
                                                                            }
                                                                        </TableCell>
                                                                        <TableCell className="px-0 py-1 pr-2 break-all text-red-800">
                                                                            {d.old ??
                                                                                '—'}
                                                                        </TableCell>
                                                                        <TableCell className="px-0 py-1 break-all text-emerald-800">
                                                                            {d.new ??
                                                                                '—'}
                                                                        </TableCell>
                                                                    </TableRow>
                                                                ),
                                                            )}
                                                        </TableBody>
                                                    </Table>
                                                )}
                                                {Object.entries(log.extra).map(
                                                    ([k, v]) => (
                                                        <p
                                                            key={k}
                                                            className="text-xs"
                                                        >
                                                            <span className="text-muted-foreground">
                                                                {k}:
                                                            </span>{' '}
                                                            {v}
                                                        </p>
                                                    ),
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </Fragment>
                            );
                        })}
                        {logs.data.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('ไม่พบบันทึก')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TablePanel>
        </>
    );
}
