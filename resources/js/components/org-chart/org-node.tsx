import { useIsHit, useOrgChart } from '@/components/org-chart/org-context';
import { PersonPhoto } from '@/components/person-photo';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/** First name for the photo's initial ("นางสาวสมศรี ใจดี" → "สมศรี"). */
export const firstNameOf = (name: string) =>
    (name.split(' ')[0] ?? '').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, '');

/**
 * Person card on the chart: photo + role label + name (+ one sub line). A button — click, Enter or Space
 * opens the person panel.
 */
export function OrgNode({
    personId,
    role,
    sub,
    big = false,
    color,
    className,
}: {
    personId: number | null;
    role: string;
    sub?: string | null;
    big?: boolean;
    /** Top border in the group colour */
    color?: string;
    className?: string;
}) {
    const { t } = useTranslation();
    const { people, openPerson } = useOrgChart();
    const hit = useIsHit(personId);
    const person = personId !== null ? people[personId] : undefined;

    if (!person) {
        return (
            <div
                className={cn(
                    'org-node flex items-center gap-3 p-3 text-sm text-muted-foreground',
                    className,
                )}
            >
                <span className="text-xs font-semibold">{t(role)}</span> —{' '}
                {t('ยังไม่มีข้อมูล')}
            </div>
        );
    }

    return (
        <button
            type="button"
            data-hit={hit || undefined}
            aria-label={`${person.name} — ${t(role)}`}
            onClick={() => openPerson(person.id)}
            style={color ? { borderTop: `4px solid ${color}` } : undefined}
            className={cn(
                'org-node org-person flex w-full items-center gap-3 text-left',
                big ? 'p-4' : 'p-3',
                hit && 'org-hit',
                className,
            )}
        >
            <PersonPhoto
                src={person.avatarUrl}
                name={person.name}
                firstName={firstNameOf(person.name)}
                size={big ? 64 : 44}
            />
            <span className="min-w-0">
                <span
                    className={cn(
                        'block text-[11px] font-semibold tracking-wide',
                        big ? 'text-primary' : 'text-muted-foreground',
                    )}
                >
                    {t(role)}
                </span>
                <span
                    className={cn(
                        'block leading-tight font-bold',
                        big ? 'text-base' : 'text-sm',
                    )}
                >
                    {person.name}
                </span>
                {sub && (
                    <span className="block text-xs leading-tight text-muted-foreground">
                        {sub}
                    </span>
                )}
            </span>
        </button>
    );
}

/** A box that is not a person (คณะกรรมการ / ชมรม). */
export function BoxNode({
    title,
    sub,
    dashed = false,
    className,
}: {
    title: string;
    sub?: string;
    dashed?: boolean;
    className?: string;
}) {
    const { t } = useTranslation();

    return (
        <div
            className={cn(
                'org-node px-4 py-3 text-center',
                dashed && 'border-dashed',
                className,
            )}
        >
            <p className="text-sm font-semibold">{t(title)}</p>
            {sub && <p className="text-xs text-muted-foreground">{t(sub)}</p>}
        </div>
    );
}
