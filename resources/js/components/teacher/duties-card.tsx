import { FileText } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { TeacherDuties } from '@/types/teacher-dashboard';
import { useTranslation } from 'react-i18next';

type Group = TeacherDuties['groups'][number];
type Item = Group['items'][number];

/** One default palette for every work group (theme colours — no colour per group). */
const DEFAULT_COLORS = {
    main: 'var(--primary)',
    soft: 'var(--muted)',
    ink: 'var(--foreground)',
};
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const colorsOf = (_code: string) => DEFAULT_COLORS;

/** Leads the section (filled) · deputy / secretary roles (outlined) · everyone else plain text. */
const LEAD_ROLES = [
    'vice_director',
    'assistant_director',
    'group_head',
    'chair',
    'head',
];
const DEPUTY_ROLES = [
    'vice_chair',
    'deputy_head',
    'secretary',
    'assistant_secretary',
];

/**
 * หน้าที่ตามคำสั่งแต่งตั้งของโรงเรียน (duty_assignments) แยกตามสังกัดกลุ่มงาน — หน้าภาพรวมของครู.
 * Each work group wears its org-chart colour; the teacher's main group comes first with a coloured frame.
 */
export function DutiesCard({ duties }: { duties: TeacherDuties }) {
    const { t } = useTranslation();
    const total = duties.groups.reduce((n, g) => n + g.items.length, 0);
    const main = duties.groups.find((g) => g.isMain);

    return (
        <section id="duties" className="mt-8 scroll-mt-24 space-y-6">
            <div className="rounded-2xl border bg-card p-6 shadow-xs">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex gap-4">
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <FileText className="size-6" />
                        </div>
                        <div>
                            <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold">
                                {t('หน้าที่ตามคำสั่งแต่งตั้ง')}
                                {main && (
                                    <span
                                        className="rounded-full px-3 py-0.5 text-xs font-semibold text-white"
                                        style={{
                                            background: colorsOf(main.code)
                                                .main,
                                        }}
                                    >
                                        {t('สังกัดหลัก: {{name}}', {
                                            name: t(main.name),
                                        })}
                                    </span>
                                )}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t(
                                    'ภาระงานและหน้าที่ที่ได้รับมอบหมายตามคำสั่งโรงเรียน ประจำปีการศึกษา {{year}}',
                                    { year: duties.academicYear },
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="shrink-0 rounded-xl border bg-muted/50 px-4 py-2.5 text-right">
                        <p className="text-xs text-muted-foreground">
                            {t('เลขที่คำสั่งแต่งตั้ง')}
                        </p>
                        <p className="font-semibold">
                            {duties.orderNo
                                ? t('คำสั่งที่ {{no}}', { no: duties.orderNo })
                                : t('ปีการศึกษา {{year}}', {
                                      year: duties.academicYear,
                                  })}{' '}
                            ·{' '}
                            <span className="text-primary">
                                {t('{{n}} หน้าที่', { n: total })}
                            </span>{' '}
                            · {t('{{n}} กลุ่มงาน', { n: duties.groups.length })}
                        </p>
                    </div>
                </div>

                {duties.groups.length > 0 && (
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm">
                        <span className="text-muted-foreground">
                            {t('กลุ่มงาน:')}
                        </span>
                        {duties.groups.map((g) => {
                            const c = colorsOf(g.code);

                            return (
                                <span
                                    key={g.id}
                                    className="flex items-center gap-2"
                                >
                                    <i
                                        className="inline-block size-3 rounded-full"
                                        style={{ background: c.main }}
                                        aria-hidden
                                    />
                                    {t(g.name)}
                                    <span
                                        className="rounded px-1.5 text-xs font-semibold"
                                        style={{
                                            background: c.soft,
                                            color: c.ink,
                                        }}
                                    >
                                        {g.items.length}
                                    </span>
                                </span>
                            );
                        })}
                    </div>
                )}
            </div>

            {duties.groups.length === 0 ? (
                <p className="rounded-2xl border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
                    {t('ยังไม่มีหน้าที่ตามคำสั่งแต่งตั้งของปีการศึกษา {{year}}', {
                        year: duties.academicYear,
                    })}
                </p>
            ) : (
                <GroupTree groups={duties.groups} />
            )}
        </section>
    );
}

const LINE = 'bg-slate-300';

/**
 * Work groups as a small org chart (like แผนผังองค์กร): the teacher's main group (สังกัดหลัก) is number 1 at
 * the top; a trunk runs down the middle and branches to every other group. Two columns on large screens
 * (the trunk sits in the gap between them); one column with the trunk on the left on phones.
 */
function GroupTree({ groups }: { groups: Group[] }) {
    const root = groups.find((g) => g.isMain) ?? groups[0];
    const others = groups.filter((g) => g !== root);
    const lastRow = Math.floor((others.length - 1) / 2);

    return (
        <div>
            <div className="lg:mx-auto lg:w-1/2">
                <GroupCard group={root} order={1} />
            </div>

            {others.length > 0 && (
                <div className="mt-4 grid items-start gap-y-4 pl-8 lg:grid-cols-2 lg:gap-x-12 lg:pl-0">
                    {others.map((group, i) => {
                        const col = i % 2;
                        const lastOnPhone = i === others.length - 1;
                        const lastOnDesktop = Math.floor(i / 2) === lastRow;

                        return (
                            <div key={group.id} className="relative min-w-0">
                                {/* trunk segment: covers the gap above and runs down to this card's branch */}
                                <span
                                    aria-hidden
                                    className={cn(
                                        'absolute -top-4 -left-4 w-px',
                                        LINE,
                                        lastOnPhone
                                            ? 'h-[2.15rem]'
                                            : 'bottom-0',
                                        col === 0
                                            ? 'lg:right-[-1.5rem] lg:left-auto'
                                            : 'lg:left-[-1.5rem]',
                                        lastOnDesktop
                                            ? 'lg:bottom-auto lg:h-[2.15rem]'
                                            : 'lg:bottom-0 lg:h-auto',
                                    )}
                                />
                                {/* branch to the card header */}
                                <span
                                    aria-hidden
                                    className={cn(
                                        'absolute top-[1.15rem] -left-4 h-px w-4',
                                        LINE,
                                        col === 0
                                            ? 'lg:right-[-1.5rem] lg:left-auto lg:w-6'
                                            : 'lg:left-[-1.5rem] lg:w-6',
                                    )}
                                />
                                <GroupCard group={group} order={i + 2} />
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function GroupCard({ group, order }: { group: Group; order: number }) {
    const { t } = useTranslation();
    const c = colorsOf(group.code);

    return (
        <div
            className={cn(
                'overflow-hidden rounded-xl border bg-card shadow-xs',
                group.isMain && 'border-2',
            )}
            style={group.isMain ? { borderColor: c.main } : undefined}
        >
            <div
                className="flex items-center justify-between gap-2 border-b px-4 py-2"
                style={{ background: c.soft }}
            >
                <h3 className="flex min-w-0 items-center gap-2 text-sm font-bold">
                    <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-[0.65rem] font-bold shadow-xs"
                        style={{ color: c.ink }}
                        aria-label={t('ลำดับที่ {{n}}', { n: order })}
                    >
                        {order}
                    </span>
                    <i
                        className="inline-block size-2.5 shrink-0 rounded-full ring-2"
                        style={
                            {
                                background: c.main,
                                '--tw-ring-color': `color-mix(in oklab, ${c.main} 20%, transparent)`,
                            } as CSSProperties
                        }
                        aria-hidden
                    />
                    <span className="truncate">{t(group.name)}</span>
                    {group.isMain && (
                        <span
                            className="shrink-0 rounded px-1.5 py-px text-[0.65rem] font-semibold text-white"
                            style={{ background: c.main }}
                        >
                            {t('สังกัดหลัก')}
                        </span>
                    )}
                </h3>
                <span
                    className="shrink-0 rounded-full bg-white/70 px-2 py-px text-xs font-semibold"
                    style={{ color: c.ink }}
                >
                    {t('{{n}} หน้าที่', { n: group.items.length })}
                </span>
            </div>
            <ul className="divide-y">
                {group.items.map((item, i) => (
                    <DutyRow
                        key={i}
                        item={item}
                        colors={c}
                        main={group.isMain}
                    />
                ))}
            </ul>
        </div>
    );
}

function DutyRow({
    item,
    colors,
    main,
}: {
    item: Item;
    colors: { main: string; soft: string; ink: string };
    main: boolean;
}) {
    const { t } = useTranslation();
    // role titles follow the school order; the common ones (หัวหน้างาน, กรรมการ…) have translations
    const lead = LEAD_ROLES.includes(item.role);
    const deputy = DEPUTY_ROLES.includes(item.role);

    return (
        <li className="flex items-center gap-2.5 px-4 py-2 text-sm">
            <span
                className={cn(
                    'flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1 text-xs font-semibold',
                    !main && 'bg-muted text-muted-foreground',
                )}
                style={
                    main
                        ? {
                              background: colors.soft,
                              color: colors.ink,
                              boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${colors.main} 25%, transparent)`,
                          }
                        : undefined
                }
            >
                {item.code ?? '—'}
            </span>
            <span
                className={cn(
                    'min-w-0 flex-1 leading-snug',
                    lead && 'font-semibold',
                )}
            >
                {item.title}
            </span>
            <span
                className={cn(
                    'max-w-[45%] shrink-0 text-right text-xs',
                    lead &&
                        'rounded-md bg-primary px-2 py-0.5 font-semibold text-primary-foreground',
                    deputy &&
                        'rounded-md border border-primary/40 bg-primary/5 px-2 py-0.5 font-semibold text-primary',
                    !lead && !deputy && 'text-muted-foreground',
                )}
            >
                {t(item.roleTitle)}
            </span>
        </li>
    );
}
