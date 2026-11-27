import { Head } from '@inertiajs/react';
import {
    Building2,
    ChevronDown,
    GitFork,
    Mail,
    Phone,
    Printer,
    Table2,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { PersonPhoto } from '@/components/person-photo';
import { TablePanel } from '@/components/table-panel';
import {
    Table,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import i18n from '@/i18n';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

type Person = {
    id: number;
    fullName: string;
    firstName: string;
    position: string | null;
    administrativeTitle: string | null;
    academicStanding: string | null;
    academicRank: string | null;
    department: string | null;
    isDepartmentHead: boolean;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
};

type Department = { slug: string; name: string; members: Person[] };

type Props = {
    director: Person | null;
    deputies: Person[];
    assistants: Person[];
    departments: Department[];
    total: number;
};

const EXECUTIVES = 'executives';

const standing = (p: Person) =>
    [
        p.academicStanding && i18n.t(p.academicStanding),
        p.academicRank && `(${i18n.t(p.academicRank)})`,
    ]
        .filter(Boolean)
        .join(' ');

function PersonAvatar({ person, size }: { person: Person; size: number }) {
    return (
        <PersonPhoto
            src={person.avatarUrl}
            name={person.fullName}
            firstName={person.firstName}
            size={size}
        />
    );
}

function Contact({ person }: { person: Person }) {
    return (
        <span className="flex min-w-0 flex-col gap-0.5">
            <a
                href={`mailto:${person.email}`}
                className="flex items-center gap-1 truncate text-xs text-primary hover:underline"
            >
                <Mail className="size-3 shrink-0" />{' '}
                <span className="truncate">{person.email}</span>
            </a>
            {person.phone && (
                <a
                    href={`tel:${person.phone}`}
                    className="flex items-center gap-1 text-xs text-muted-foreground"
                >
                    <Phone className="size-3" /> {person.phone}
                </a>
            )}
        </span>
    );
}

/** A person in the tree — the same card for executives and teachers. */
function PersonNode({
    person,
    role,
    large = false,
}: {
    person: Person;
    role?: string | null;
    large?: boolean;
}) {
    const { t } = useTranslation();

    return (
        <div
            className={cn(
                'my-1.5 flex max-w-3xl items-center gap-3 rounded-xl border bg-card px-3 py-2.5',
                (large || person.isDepartmentHead) && 'border-primary',
                large && 'border-2 px-4 py-3 shadow-sm',
            )}
        >
            <PersonAvatar person={person} size={large ? 96 : 48} />
            <div className="min-w-0 flex-1">
                <p
                    className={cn(
                        'flex flex-wrap items-center gap-2 font-semibold',
                        large && 'text-lg',
                    )}
                >
                    {person.fullName}
                    {person.isDepartmentHead && (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-medium text-primary-foreground">
                            {t('หัวหน้ากลุ่มสาระ')}
                        </span>
                    )}
                    {!role && person.administrativeTitle && (
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[0.65rem] font-medium text-amber-950">
                            {t(person.administrativeTitle)}
                        </span>
                    )}
                </p>
                {role && <p className="text-sm text-primary">{t(role)}</p>}
                <p className="text-xs text-muted-foreground">
                    {[
                        role || !person.position ? null : t(person.position),
                        standing(person),
                    ]
                        .filter(Boolean)
                        .join(' ')}
                </p>
            </div>
            <div className="hidden max-w-[16rem] min-w-0 sm:block">
                <Contact person={person} />
            </div>
        </div>
    );
}

/** Expandable branch node (ฝ่ายบริหาร / a กลุ่มสาระ). */
function BranchNode({
    icon,
    title,
    subtitle,
    count,
    expanded,
    onToggle,
    children,
}: {
    icon: ReactNode;
    title: string;
    subtitle?: string;
    count: number;
    expanded: boolean;
    onToggle: () => void;
    children: ReactNode;
}) {
    const { t } = useTranslation();

    return (
        <>
            <button
                type="button"
                aria-expanded={expanded}
                onClick={onToggle}
                className="my-1.5 flex w-full max-w-3xl items-center gap-3 rounded-xl border-2 border-primary/30 bg-primary/5 px-4 py-2.5 text-left hover:bg-primary/10"
            >
                <ChevronDown
                    className={cn(
                        'size-5 shrink-0 text-primary transition-transform',
                        !expanded && '-rotate-90',
                    )}
                />
                <span className="text-primary">{icon}</span>
                <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{title}</span>
                    {subtitle && (
                        <span className="block truncate text-xs text-muted-foreground">
                            {subtitle}
                        </span>
                    )}
                </span>
                <span className="shrink-0 rounded-full bg-card px-2.5 py-0.5 text-sm font-medium">
                    {t('{{n}} คน', { n: count })}
                </span>
            </button>
            {expanded && <ul>{children}</ul>}
        </>
    );
}

/** ทำเนียบบุคลากร — one org tree from the ผู้อำนวยการ down to every teacher (docs/supervisor.md §5). */
export default function Directory({
    director,
    deputies,
    assistants,
    departments,
    total,
}: Props) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [branch, setBranch] = useState('');
    const [view, setView] = useState<'tree' | 'table'>('tree');
    // ฝ่ายบริหาร and the กลุ่มสาระ level start open; each กลุ่มสาระ starts folded
    const [open, setOpen] = useState<Record<string, boolean>>({
        [EXECUTIVES]: true,
        departments: true,
    });

    const q = query.trim();
    const matches = (p: Person) =>
        !q ||
        p.fullName.includes(q) ||
        (p.administrativeTitle ?? '').includes(q);
    const executives = [...deputies, ...assistants];

    const shownExecutives =
        !branch || branch === EXECUTIVES ? executives.filter(matches) : [];
    const shownDepartments = useMemo(
        () =>
            departments
                .filter((d) => !branch || d.slug === branch)
                .map((d) => ({ ...d, members: d.members.filter(matches) }))
                .filter((d) => d.members.length > 0),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [departments, branch, q],
    );
    const directorShown =
        director !== null &&
        (!branch || branch === EXECUTIVES) &&
        matches(director);
    const nothing =
        !directorShown &&
        shownExecutives.length === 0 &&
        shownDepartments.length === 0;

    // Searching / filtering opens the matching branches
    const isOpen = (key: string) =>
        Boolean(q || branch) || (open[key] ?? false);
    const toggle = (key: string) =>
        setOpen((o) => ({ ...o, [key]: !isOpen(key) }));
    const setAll = (value: boolean) =>
        setOpen(
            Object.fromEntries(
                [
                    EXECUTIVES,
                    'departments',
                    ...departments.map((d) => d.slug),
                ].map((k) => [k, value]),
            ),
        );

    return (
        <>
            <Head title={t('ทำเนียบบุคลากร')} />

            <div className="mb-6">
                <h1 className="page-title text-2xl font-semibold">
                    {t('ทำเนียบบุคลากร โรงเรียนพานพิทยาคม')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {t('ผังและรายชื่อบุคลากร พร้อมช่องทางติดต่อ')}
                </p>
            </div>

            <TablePanel
                title={t('รายชื่อบุคลากร')}
                meta={[
                    t('บุคลากรทั้งหมด {{n}} คน', { n: total }),
                    t('กลุ่มสาระการเรียนรู้ {{n}} กลุ่ม', {
                        n: departments.length,
                    }),
                ]}
                search={{
                    value: query,
                    onChange: setQuery,
                    placeholder: t('ค้นหาชื่อ หรือตำแหน่ง'),
                }}
                actions={
                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <div
                            role="group"
                            aria-label={t('มุมมอง')}
                            className="flex rounded-lg border bg-card p-1"
                        >
                            {(
                                [
                                    ['tree', 'แผนผัง', GitFork],
                                    ['table', 'ตาราง', Table2],
                                ] as const
                            ).map(([key, label, Icon]) => (
                                <button
                                    key={key}
                                    type="button"
                                    aria-pressed={view === key}
                                    onClick={() => setView(key)}
                                    className={cn(
                                        'flex items-center gap-1 rounded-md px-3 py-1.5 text-sm',
                                        view === key
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    <Icon className="size-4" /> {t(label)}
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setAll(true);
                                setTimeout(() => window.print(), 50);
                            }}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-primary bg-card px-4 text-sm text-primary hover:bg-primary/10"
                        >
                            <Printer className="size-4" /> {t('พิมพ์')}
                        </button>
                    </div>
                }
                toolbar={
                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <select
                            aria-label={t('กลุ่ม')}
                            value={branch}
                            onChange={(e) => setBranch(e.target.value)}
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="">{t('ทุกกลุ่ม')}</option>
                            <option value={EXECUTIVES}>{t('ฝ่ายบริหาร')}</option>
                            {departments.map((d) => (
                                <option key={d.slug} value={d.slug}>
                                    {t(d.name)}
                                </option>
                            ))}
                        </select>
                        {view === 'tree' && !q && !branch && (
                            <span className="flex text-sm">
                                <button
                                    type="button"
                                    onClick={() => setAll(true)}
                                    className="rounded-lg px-3 py-2 text-primary hover:bg-primary/10"
                                >
                                    {t('ขยายทั้งหมด')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAll(false)}
                                    className="rounded-lg px-3 py-2 text-primary hover:bg-primary/10"
                                >
                                    {t('ย่อทั้งหมด')}
                                </button>
                            </span>
                        )}
                    </div>
                }
            >
                {nothing && (
                    <p className="py-10 text-center text-muted-foreground">
                        {t('ไม่พบรายชื่อ')}
                    </p>
                )}

                {/* ---------- one tree: ผู้อำนวยการ → ฝ่ายบริหาร / กลุ่มสาระ → people ---------- */}
                {view === 'tree' && !nothing && (
                    <div className="org-tree px-3 pb-3 sm:px-4">
                        {director && (
                            <PersonNode
                                person={director}
                                role={
                                    director.administrativeTitle ??
                                    director.position
                                }
                                large
                            />
                        )}
                        <ul>
                            {shownExecutives.length > 0 && (
                                <li className="break-inside-avoid">
                                    <BranchNode
                                        icon={<Building2 className="size-5" />}
                                        title={t('ฝ่ายบริหาร')}
                                        subtitle={t(
                                            'รองผู้อำนวยการ และผู้ช่วยผู้อำนวยการ',
                                        )}
                                        count={shownExecutives.length}
                                        expanded={isOpen(EXECUTIVES)}
                                        onToggle={() => toggle(EXECUTIVES)}
                                    >
                                        {shownExecutives.map((p) => (
                                            <li key={p.id}>
                                                <PersonNode
                                                    person={p}
                                                    role={
                                                        p.administrativeTitle ??
                                                        p.position
                                                    }
                                                />
                                            </li>
                                        ))}
                                    </BranchNode>
                                </li>
                            )}
                            {shownDepartments.length > 0 && (
                                <li>
                                    <BranchNode
                                        icon={<Users className="size-5" />}
                                        title={t('กลุ่มสาระการเรียนรู้')}
                                        subtitle={t('{{n}} กลุ่มสาระ', {
                                            n: shownDepartments.length,
                                        })}
                                        count={shownDepartments.reduce(
                                            (n, d) => n + d.members.length,
                                            0,
                                        )}
                                        expanded={
                                            open.departments === undefined ||
                                            isOpen('departments')
                                        }
                                        onToggle={() => toggle('departments')}
                                    >
                                        {shownDepartments.map((d) => {
                                            const head = d.members.find(
                                                (m) => m.isDepartmentHead,
                                            );

                                            return (
                                                <li
                                                    key={d.slug}
                                                    className="break-inside-avoid"
                                                >
                                                    <BranchNode
                                                        icon={
                                                            <Users className="size-4" />
                                                        }
                                                        title={t(d.name)}
                                                        subtitle={
                                                            head
                                                                ? t(
                                                                      'หัวหน้ากลุ่มสาระ: {{name}}',
                                                                      {
                                                                          name: head.fullName,
                                                                      },
                                                                  )
                                                                : undefined
                                                        }
                                                        count={d.members.length}
                                                        expanded={isOpen(
                                                            d.slug,
                                                        )}
                                                        onToggle={() =>
                                                            toggle(d.slug)
                                                        }
                                                    >
                                                        {d.members.map((m) => (
                                                            <li key={m.id}>
                                                                <PersonNode
                                                                    person={m}
                                                                />
                                                            </li>
                                                        ))}
                                                    </BranchNode>
                                                </li>
                                            );
                                        })}
                                    </BranchNode>
                                </li>
                            )}
                        </ul>
                    </div>
                )}

                {/* ---------- table view ---------- */}
                {view === 'table' && !nothing && (
                    <Table className="min-w-[720px]">
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('ชื่อ-สกุล')}</TableHead>
                                <TableHead>{t('ตำแหน่ง / วิทยฐานะ')}</TableHead>
                                <TableHead>{t('อีเมล')}</TableHead>
                                <TableHead>{t('โทรศัพท์')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        {[
                            ...(directorShown || shownExecutives.length > 0
                                ? [
                                      {
                                          slug: EXECUTIVES,
                                          name: 'ฝ่ายบริหาร', // translated where rendered
                                          members: [
                                              ...(directorShown && director
                                                  ? [director]
                                                  : []),
                                              ...shownExecutives,
                                          ],
                                      },
                                  ]
                                : []),
                            ...shownDepartments,
                        ].map((d) => (
                            <tbody key={d.slug}>
                                <TableRow className="bg-primary/5 hover:bg-primary/5">
                                    <th
                                        colSpan={4}
                                        className="px-5 py-3 text-left font-semibold"
                                    >
                                        {t(d.name)}{' '}
                                        <span className="font-normal text-muted-foreground">
                                            ·{' '}
                                            {t('{{n}} คน', {
                                                n: d.members.length,
                                            })}
                                        </span>
                                    </th>
                                </TableRow>
                                {d.members.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell>
                                            {p.fullName}
                                            {p.isDepartmentHead && (
                                                <span className="ml-2 text-xs font-semibold text-primary">
                                                    ({t('หัวหน้ากลุ่มสาระ')})
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {[
                                                (p.administrativeTitle ??
                                                    p.position) &&
                                                    t(
                                                        (p.administrativeTitle ??
                                                            p.position) as string,
                                                    ),
                                                standing(p),
                                            ]
                                                .filter(Boolean)
                                                .join(' ')}
                                        </TableCell>
                                        <TableCell>
                                            <a
                                                href={`mailto:${p.email}`}
                                                className="text-primary hover:underline"
                                            >
                                                {p.email}
                                            </a>
                                        </TableCell>
                                        <TableCell>{p.phone ?? '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </tbody>
                        ))}
                    </Table>
                )}
            </TablePanel>
        </>
    );
}
