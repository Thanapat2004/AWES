import { Head } from '@inertiajs/react';
import { BookOpen, School, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import { cn } from '@/lib/utils';

type Person = {
    id: number;
    name: string;
    firstName: string;
    position: string | null;
    academicStanding: string | null;
    academicRank: string | null;
    administrativeTitle: string | null;
    workGroup: string | null;
    avatarUrl: string | null;
    isMe: boolean;
};

type Props = {
    department: string | null;
    isExecutive: boolean;
    director: Person | null;
    head: Person | null;
    members: Person[];
    departments: { name: string; count: number; isMine: boolean }[];
};

const LINE = 'bg-slate-300';

/**
 * กลุ่มสาระ — a small org chart of the teacher's กลุ่มสาระการเรียนรู้:
 * ผู้อำนวยการ → หัวหน้ากลุ่มสาระ → สมาชิก, with the signed-in teacher highlighted.
 */
export default function MyDepartment({
    department,
    director,
    head,
    members,
    departments,
}: Props) {
    const { t } = useTranslation();
    const total = members.length + (head ? 1 : 0);

    return (
        <>
            <Head title={t('กลุ่มสาระ')} />

            <div className="mb-6">
                <h1 className="page-title text-2xl font-bold">
                    {t('กลุ่มสาระ')}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {department
                        ? t('กลุ่มสาระ{{name}} · {{n}} คน', {
                              name: t(department),
                              n: total,
                          })
                        : t('ยังไม่ได้ระบุกลุ่มสาระของท่าน')}
                </p>
            </div>

            <section className="mb-6 rounded-2xl border bg-card p-5 shadow-xs">
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                    <School className="size-5 text-primary" />
                    {t('กลุ่มสาระทั้งหมดของโรงเรียน')}
                </h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {departments.map((d) => (
                        <li
                            key={d.name}
                            className={cn(
                                'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm',
                                d.isMine
                                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                                    : 'bg-muted/40',
                            )}
                            aria-current={d.isMine ? 'true' : undefined}
                        >
                            <span className="min-w-0">
                                <span
                                    className="block truncate font-medium"
                                    title={t(d.name)}
                                >
                                    {t(d.name)}
                                </span>
                            </span>
                            <span
                                className={cn(
                                    'shrink-0 rounded-full px-2 text-xs font-semibold',
                                    d.isMine
                                        ? 'bg-white/20'
                                        : 'bg-card text-muted-foreground',
                                )}
                            >
                                {t('{{n}} คน', { n: d.count })}
                            </span>
                        </li>
                    ))}
                </ul>
            </section>

            {!department ? (
                <p className="rounded-2xl border bg-card p-10 text-center text-muted-foreground">
                    {t('ยังไม่ได้ระบุกลุ่มสาระของท่าน — กรุณาติดต่อผู้ดูแลระบบเพื่อแก้ไขข้อมูล')}
                </p>
            ) : (
                <section className="rounded-2xl border bg-card p-6 shadow-xs">
                    <div className="flex flex-col items-center">
                        {director && (
                            <>
                                <PersonNode
                                    person={director}
                                    role={t('ผู้อำนวยการโรงเรียน')}
                                    compact
                                />
                                <Connector />
                            </>
                        )}

                        <div className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-primary/5 px-5 py-2.5 text-center">
                            <BookOpen className="size-5 shrink-0 text-primary" />
                            <span className="font-bold text-primary">
                                {t('กลุ่มสาระ{{name}}', {
                                    name: t(department),
                                })}
                            </span>
                        </div>
                        <Connector />

                        {head ? (
                            <PersonNode
                                person={head}
                                role={t('หัวหน้ากลุ่มสาระ')}
                                featured
                            />
                        ) : (
                            <div className="rounded-xl border border-dashed px-6 py-4 text-sm text-muted-foreground">
                                {t('ยังไม่ได้ระบุหัวหน้ากลุ่มสาระ')}
                            </div>
                        )}

                        {members.length > 0 && <Connector />}
                    </div>

                    {members.length > 0 && (
                        <div className="rounded-2xl border bg-muted/30 p-4">
                            <p className="mb-3 flex items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
                                <Users className="size-4" />{' '}
                                {t('สมาชิกกลุ่มสาระ {{n}} คน', {
                                    n: members.length,
                                })}
                            </p>
                            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {members.map((m) => (
                                    <li key={m.id} className="min-w-0">
                                        <PersonNode
                                            person={m}
                                            role={t('ครู')}
                                            fill
                                        />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>
            )}
        </>
    );
}

function Connector() {
    return <span aria-hidden className={cn('block h-6 w-px', LINE)} />;
}

function PersonNode({
    person,
    role,
    featured = false,
    compact = false,
    fill = false,
}: {
    person: Person;
    role: string;
    featured?: boolean;
    compact?: boolean;
    fill?: boolean;
}) {
    const { t } = useTranslation();
    const detail = [person.position, person.academicStanding]
        .filter((part): part is string => Boolean(part))
        .map((part) => t(part))
        .join(' ');

    return (
        <div
            className={cn(
                'relative flex items-center gap-3 rounded-xl border bg-card text-left shadow-xs',
                compact ? 'px-4 py-2.5' : 'px-4 py-3',
                featured && 'border-2 border-primary/40 px-5 py-4',
                fill ? 'h-full w-full' : 'w-full max-w-sm',
                person.isMe &&
                    'border-primary bg-primary/5 ring-4 ring-primary/15',
            )}
            aria-label={person.name}
            aria-current={person.isMe ? 'true' : undefined}
        >
            <PersonPhoto
                src={person.avatarUrl}
                name={person.name}
                firstName={firstNameOf(person.name)}
                size={featured ? 56 : compact ? 40 : 44}
            />
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[0.7rem] font-semibold text-primary">
                    {role}
                </span>
                <span
                    className={cn(
                        'block leading-tight font-bold',
                        featured ? 'text-base' : 'text-sm',
                    )}
                >
                    {person.name}
                </span>
                {detail && (
                    <span
                        className="block truncate text-xs text-muted-foreground"
                        title={detail}
                    >
                        {detail}
                        {person.academicRank && ` · ${t(person.academicRank)}`}
                    </span>
                )}
                {person.workGroup && !compact && (
                    <span
                        className="block truncate text-xs text-muted-foreground"
                        title={person.workGroup}
                    >
                        {t('สังกัด')} {person.workGroup}
                    </span>
                )}
            </span>
        </div>
    );
}
