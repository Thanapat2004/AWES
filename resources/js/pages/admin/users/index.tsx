import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    Download,
    FileUp,
    Search,
    UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { useSecureAction } from '@/components/admin/confirm-password';
import { PageHeader, selectClass } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { AccountStatus, RoleBadge } from '@/components/admin/role-badge';
import { PersonPhoto } from '@/components/person-photo';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { bulk, create, exportMethod, index, show } from '@/routes/admin/users';
import { show as importShow } from '@/routes/admin/users/import';
import type {
    AdminUserRow,
    Paginated,
    UserFilters,
    UserFormOptions,
} from '@/types/admin';

type Props = {
    users: Paginated<AdminUserRow>;
    filters: UserFilters;
    options: UserFormOptions;
    counts: { total: number; inactive: number; mustChange: number };
};

type BulkAction = 'activate' | 'deactivate' | 'reset-password';

const BULK_LABELS: Record<BulkAction, string> = {
    activate: 'เปิดใช้งานบัญชี',
    deactivate: 'ปิดใช้งานบัญชี',
    'reset-password': 'รีเซ็ตรหัสผ่าน',
};

export default function UsersIndex({ users, filters, options, counts }: Props) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const [selected, setSelected] = useState<number[]>([]);
    const [bulkAction, setBulkAction] = useState<BulkAction | null>(null);
    const secure = useSecureAction();

    const query = (next: Partial<UserFilters>) => {
        const merged = { ...filters, ...next };

        return Object.fromEntries(
            Object.entries(merged).filter(
                ([, v]) => v !== null && v !== '' && v !== undefined,
            ),
        );
    };

    const apply = (next: Partial<UserFilters>) => {
        setSelected([]);
        router.get(
            index({ query: query(next) }).url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const sortBy = (column: UserFilters['sort']) =>
        apply({
            sort: column,
            direction:
                filters.sort === column && filters.direction === 'asc'
                    ? 'desc'
                    : 'asc',
        });

    const pageIds = users.data.map((u) => u.id);
    const allChecked =
        pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

    const runBulk = () => {
        const action = bulkAction;
        setBulkAction(null);

        if (!action) {
            return;
        }

        void secure.run(() =>
            router.post(
                bulk().url,
                { action, ids: selected },
                {
                    preserveScroll: true,
                    onSuccess: () => setSelected([]),
                },
            ),
        );
    };

    const SortHead = ({
        column,
        children,
    }: {
        column: UserFilters['sort'];
        children: React.ReactNode;
    }) => (
        <TableHead>
            <button
                type="button"
                onClick={() => sortBy(column)}
                className="inline-flex items-center gap-1 hover:text-foreground"
            >
                {children}
                {filters.sort === column &&
                    (filters.direction === 'asc' ? (
                        <ArrowUp className="size-3" />
                    ) : (
                        <ArrowDown className="size-3" />
                    ))}
            </button>
        </TableHead>
    );

    return (
        <>
            <Head title={t('ผู้ใช้งาน')} />
            <PageHeader
                title={t('ผู้ใช้งาน')}
                description={t(
                    'ทั้งหมด {{total}} บัญชี · ปิดใช้งาน {{inactive}} · ต้องเปลี่ยนรหัสผ่าน {{mustChange}}',
                    {
                        total: counts.total,
                        inactive: counts.inactive,
                        mustChange: counts.mustChange,
                    },
                )}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <a href={exportMethod({ query: query({}) }).url}>
                                <Download /> {t('ส่งออก CSV')}
                            </a>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href={importShow()}>
                                <FileUp /> {t('นำเข้า CSV')}
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={create()}>
                                <UserPlus /> {t('เพิ่มผู้ใช้')}
                            </Link>
                        </Button>
                    </>
                }
            />

            <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-wrap items-center gap-2 border-b p-3">
                    <form
                        className="relative min-w-56 flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply({ search });
                        }}
                    >
                        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onBlur={() =>
                                search !== (filters.search ?? '') &&
                                apply({ search })
                            }
                            placeholder={t('ค้นหา ชื่อ / ชื่อผู้ใช้ / อีเมล')}
                            className="pl-9"
                            aria-label={t('ค้นหาผู้ใช้')}
                        />
                    </form>
                    <select
                        aria-label={t('บทบาท')}
                        className={selectClass}
                        value={filters.role ?? ''}
                        onChange={(e) =>
                            apply({ role: e.target.value || null })
                        }
                    >
                        <option value="">{t('ทุกบทบาท')}</option>
                        {options.roles.map((r) => (
                            <option key={r.id} value={r.name}>
                                {r.label}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label={t('กลุ่มสาระ')}
                        className={selectClass}
                        value={filters.department ?? ''}
                        onChange={(e) =>
                            apply({ department: e.target.value || null })
                        }
                    >
                        <option value="">{t('ทุกกลุ่มสาระ')}</option>
                        {options.departments.map((d) => (
                            <option key={d} value={d}>
                                {t(d)}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label={t('สังกัดกลุ่มงาน')}
                        className={selectClass}
                        value={filters.workGroup ?? ''}
                        onChange={(e) =>
                            apply({
                                workGroup: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                            })
                        }
                    >
                        <option value="">{t('ทุกสังกัด')}</option>
                        {options.workGroups.map((w) => (
                            <option key={w.id} value={w.id}>
                                {t(w.name)}
                            </option>
                        ))}
                    </select>
                    <select
                        aria-label={t('สถานะ')}
                        className={selectClass}
                        value={filters.status ?? ''}
                        onChange={(e) =>
                            apply({ status: e.target.value || null })
                        }
                    >
                        <option value="">{t('ทุกสถานะ')}</option>
                        <option value="active">{t('ใช้งาน')}</option>
                        <option value="inactive">{t('ปิดใช้งาน')}</option>
                        <option value="must_change">
                            {t('ต้องเปลี่ยนรหัสผ่าน')}
                        </option>
                    </select>
                </div>

                {selected.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 border-b bg-primary-container/40 px-4 py-2 text-sm">
                        <span className="font-semibold">
                            {t('เลือก {{n}} บัญชี', { n: selected.length })}
                        </span>
                        {(Object.keys(BULK_LABELS) as BulkAction[]).map((a) => (
                            <Button
                                key={a}
                                size="sm"
                                variant={
                                    a === 'activate' ? 'outline' : 'secondary'
                                }
                                onClick={() => setBulkAction(a)}
                            >
                                {t(BULK_LABELS[a])}
                            </Button>
                        ))}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelected([])}
                        >
                            {t('ล้างที่เลือก')}
                        </Button>
                    </div>
                )}

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-10">
                                <Checkbox
                                    aria-label={t('เลือกทั้งหน้า')}
                                    checked={allChecked}
                                    onCheckedChange={(checked) =>
                                        setSelected(
                                            checked
                                                ? [
                                                      ...new Set([
                                                          ...selected,
                                                          ...pageIds,
                                                      ]),
                                                  ]
                                                : selected.filter(
                                                      (id) =>
                                                          !pageIds.includes(id),
                                                  ),
                                        )
                                    }
                                />
                            </TableHead>
                            <SortHead column="name">{t('ชื่อ')}</SortHead>
                            <SortHead column="username">{t('ชื่อผู้ใช้')}</SortHead>
                            <TableHead>{t('บทบาท')}</TableHead>
                            <TableHead>{t('กลุ่มสาระ / สังกัด')}</TableHead>
                            <TableHead>{t('สถานะ')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.data.map((user) => (
                            <TableRow
                                key={user.id}
                                data-state={
                                    selected.includes(user.id)
                                        ? 'selected'
                                        : undefined
                                }
                            >
                                <TableCell>
                                    <Checkbox
                                        aria-label={t('เลือก {{name}}', {
                                            name: user.name,
                                        })}
                                        checked={selected.includes(user.id)}
                                        onCheckedChange={(checked) =>
                                            setSelected(
                                                checked
                                                    ? [...selected, user.id]
                                                    : selected.filter(
                                                          (id) =>
                                                              id !== user.id,
                                                      ),
                                            )
                                        }
                                    />
                                </TableCell>
                                <TableCell>
                                    <Link
                                        href={show(user.id)}
                                        className="flex items-center gap-3 hover:underline"
                                    >
                                        <PersonPhoto
                                            src={user.avatarUrl}
                                            name={user.name}
                                            firstName={user.name}
                                            size={36}
                                        />
                                        <span className="min-w-0">
                                            <span className="block font-semibold">
                                                {user.name}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {user.email}
                                            </span>
                                        </span>
                                    </Link>
                                </TableCell>
                                <TableCell className="text-xs">
                                    {user.username}
                                </TableCell>
                                <TableCell>
                                    <RoleBadge role={user.role} />
                                </TableCell>
                                <TableCell className="text-xs">
                                    <span className="block">
                                        {user.department
                                            ? t(user.department)
                                            : '—'}
                                        {user.isDepartmentHead && (
                                            <span className="ml-1 rounded bg-primary-container px-1 text-on-primary-container">
                                                {t('หัวหน้า')}
                                            </span>
                                        )}
                                    </span>
                                    <span className="block text-muted-foreground">
                                        {user.workGroup && t(user.workGroup)}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <AccountStatus
                                        isActive={user.isActive}
                                        mustChangePassword={
                                            user.mustChangePassword
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ))}
                        {users.data.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className="py-10 text-center text-muted-foreground"
                                >
                                    {t('ไม่พบผู้ใช้ตามเงื่อนไข')}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
                <Pagination page={users} />
            </div>

            <ConfirmDialog
                open={bulkAction !== null}
                onOpenChange={(open) => !open && setBulkAction(null)}
                title={t('{{action}} {{n}} บัญชี?', {
                    action: bulkAction ? t(BULK_LABELS[bulkAction]) : '',
                    n: selected.length,
                })}
                description={
                    bulkAction === 'reset-password'
                        ? t(
                              'รหัสผ่านจะกลับเป็นรหัสเริ่มต้นของโรงเรียน ผู้ใช้ต้องเปลี่ยนรหัสเมื่อเข้าสู่ระบบ และจะถูกออกจากระบบทุกอุปกรณ์',
                          )
                        : bulkAction === 'deactivate'
                          ? t(
                                'ผู้ใช้ที่ถูกปิดจะเข้าสู่ระบบไม่ได้และถูกออกจากระบบทันที (ระบบจะข้ามบัญชีของคุณเองและผู้ดูแลคนสุดท้าย)',
                            )
                          : undefined
                }
                destructive={bulkAction !== 'activate'}
                onConfirm={runBulk}
            />
            {secure.dialog}
        </>
    );
}
