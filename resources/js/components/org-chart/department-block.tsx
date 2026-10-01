import { useIsHit, useOrgChart } from '@/components/org-chart/org-context';
import { firstNameOf } from '@/components/org-chart/org-node';
import { PersonPhoto } from '@/components/person-photo';
import { cn } from '@/lib/utils';
import type { OrgDepartment } from '@/types/org-chart';
import { useTranslation } from 'react-i18next';

/** กลุ่มสาระการเรียนรู้ 10 กลุ่ม under กลุ่มงานวิชาการ; a row opens its head's panel. */
export function DepartmentBlock({
    departments,
}: {
    departments: OrgDepartment[];
}) {
    const { t } = useTranslation();

    return (
        <div
            className="mt-4 rounded-xl border-2 bg-card p-3"
            style={{ borderColor: 'var(--gs)' }}
        >
            <p className="mb-2 text-sm font-bold">
                {t('กลุ่มสาระการเรียนรู้ ({{n}})', {
                    n: departments.length,
                })}
            </p>
            {departments.map((department) => (
                <DepartmentRow key={department.name} department={department} />
            ))}
        </div>
    );
}

function DepartmentRow({ department }: { department: OrgDepartment }) {
    const { t } = useTranslation();
    const { people, openPerson } = useOrgChart();
    const hit = useIsHit(department.head, department.name);
    const head = department.head !== null ? people[department.head] : undefined;

    return (
        <button
            type="button"
            data-hit={hit || undefined}
            disabled={!head}
            onClick={() => head && openPerson(head.id)}
            className={cn(
                'flex w-full items-center gap-2 rounded border-t border-accent py-1.5 text-left hover:bg-muted disabled:cursor-default',
                hit && 'org-hit',
            )}
        >
            {head ? (
                <PersonPhoto
                    src={head.avatarUrl}
                    name={head.name}
                    firstName={firstNameOf(head.name)}
                    size={28}
                />
            ) : (
                <span className="size-7 shrink-0 rounded-full bg-accent" />
            )}
            <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-tight font-medium">
                    {t(department.name)}
                </span>
                <span className="block text-[11px] leading-tight text-muted-foreground">
                    {t('หัวหน้า:')} {head?.name ?? t('ยังไม่ระบุ')}
                </span>
            </span>
            <span className="org-chip">
                {t('{{n}} คน', { n: department.teacherCount })}
            </span>
        </button>
    );
}
