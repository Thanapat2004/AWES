import type { ReactNode } from 'react';
import {
    GROUP_COLORS,
    useIsHit,
    useOrgChart,
} from '@/components/org-chart/org-context';
import { OrgNode, firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import { cn } from '@/lib/utils';
import type { OrgGroup, OrgSection } from '@/types/org-chart';
import { useTranslation } from 'react-i18next';

/** Sections shown before "แสดงอีก n งาน" */
export const SECTIONS_SHOWN = 5;

/**
 * One work group: coloured header, executive, หัวหน้ากลุ่มงาน, the first 5 sections (+ "แสดงอีก n งาน").
 */
export function GroupColumn({
    group,
    expanded,
    onToggle,
    dimmed,
    children,
}: {
    group: OrgGroup;
    expanded: boolean;
    onToggle: () => void;
    /** Another group is picked in the filter */
    dimmed: boolean;
    /** Extra block under the sections (กลุ่มสาระ under วิชาการ) */
    children?: ReactNode;
}) {
    const { t } = useTranslation();
    const { people } = useOrgChart();
    const color = GROUP_COLORS[group.code];
    const executive =
        group.executive !== null ? people[group.executive] : undefined;
    const rest = group.sections.length - SECTIONS_SHOWN;

    return (
        <div
            data-group={group.code}
            className={cn(
                'org-col flex flex-col items-stretch pt-6 transition-opacity',
                dimmed && 'opacity-[.28]',
            )}
            style={
                {
                    '--g': color.main,
                    '--gs': color.soft,
                    '--gi': color.ink,
                } as React.CSSProperties
            }
        >
            <div
                className="rounded-xl px-4 py-3 text-white"
                style={{ background: color.main }}
            >
                <p className="leading-tight font-bold">{t(group.name)}</p>
                <p className="text-xs opacity-90">
                    {t('{{n}} คน · สังกัดหลัก {{primary}} คน · {{sections}} งาน', {
                        n: group.memberCount,
                        primary: group.primaryCount,
                        sections: group.sections.length,
                    })}
                </p>
            </div>
            <div className="org-vline h-3" />
            <OrgNode
                personId={group.executive}
                role={
                    executive?.position === 'รองผู้อำนวยการ' // i18n-ignore
                        ? 'รองผู้อำนวยการ'
                        : 'ผู้ช่วยผู้อำนวยการ'
                }
                color={color.main}
            />
            <div className="org-vline h-3" />
            <OrgNode
                personId={group.groupHead}
                role={'หัวหน้ากลุ่มงาน'}
                sub={
                    group.groupHead !== null &&
                    people[group.groupHead]?.department
                        ? t('กลุ่มสาระ{{name}}', {
                              name: t(people[group.groupHead].department ?? ''),
                          })
                        : null
                }
            />
            <div className="org-vline h-3" />
            <div className="space-y-2">
                {group.sections.map((section, i) => (
                    <SectionCard
                        key={section.id}
                        section={section}
                        hidden={!expanded && i >= SECTIONS_SHOWN}
                    />
                ))}
            </div>
            {rest > 0 && (
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={expanded}
                    className="mt-2 rounded-lg border border-dashed py-1.5 text-sm font-medium hover:bg-card print:hidden"
                    style={{ color: color.ink, borderColor: color.main }}
                >
                    {expanded
                        ? t('ย่อรายการ')
                        : t('แสดงอีก {{n}} งาน', { n: rest })}
                </button>
            )}
            {children}
        </div>
    );
}

/** "code. ชื่องาน" + member chip + หัวหน้างาน line; left bar in the group colour. */
export function SectionCard({
    section,
    hidden,
}: {
    section: OrgSection;
    hidden: boolean;
}) {
    const { t } = useTranslation();
    const { people, openPerson } = useOrgChart();
    const hit = useIsHit(section.head, section.title);
    const head = section.head !== null ? people[section.head] : undefined;

    return (
        <div
            data-hit={hit || undefined}
            className={cn('org-section', hit && 'org-hit', hidden && 'hidden')}
        >
            <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] leading-snug font-medium">
                    {section.code}. {section.title}
                    {section.subCount > 0 && (
                        <span className="text-xs font-normal text-muted-foreground">
                            {' '}
                            {t('(+{{n}} งานย่อย)', { n: section.subCount })}
                        </span>
                    )}
                </p>
                <span className="org-chip shrink-0">
                    {t('{{n}} คน', { n: section.memberCount })}
                </span>
            </div>
            {head && (
                <button
                    type="button"
                    onClick={() => openPerson(head.id)}
                    className="mt-1.5 flex items-center gap-1.5 text-left text-xs text-muted-foreground hover:text-primary"
                >
                    <PersonPhoto
                        src={head.avatarUrl}
                        name={head.name}
                        firstName={firstNameOf(head.name)}
                        size={20}
                    />
                    {t('หัวหน้างาน:')} {head.name}
                </button>
            )}
        </div>
    );
}
