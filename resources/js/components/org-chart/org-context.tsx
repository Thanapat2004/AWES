import { createContext, useContext } from 'react';
import type { GroupCode, OrgPerson } from '@/types/org-chart';

/** Categorical colours of the 5 work groups (docs/org-chart.md §1) — always shown with the group name. */
export const GROUP_COLORS: Record<
    GroupCode,
    { main: string; soft: string; ink: string }
> = {
    admin_affairs: { main: '#2a78d6', soft: '#e3eefb', ink: '#1c5cab' },
    academic: { main: '#eb6834', soft: '#fde8df', ink: '#a8431b' },
    student_affairs: { main: '#1baf7a', soft: '#dcf4ea', ink: '#0d7a53' },
    general_admin: { main: '#eda100', soft: '#fcefcc', ink: '#8a5e00' },
    policy_planning: { main: '#e87ba4', soft: '#fbe6ee', ink: '#a8436a' },
};

export type OrgChartContextValue = {
    people: Record<number, OrgPerson>;
    /** Trimmed search text ('' = no search) */
    query: string;
    /** People whose name matches the search */
    matchedPeople: Set<number>;
    openPerson: (id: number) => void;
};

export const OrgChartContext = createContext<OrgChartContextValue | null>(null);

export function useOrgChart(): OrgChartContextValue {
    const value = useContext(OrgChartContext);

    if (value === null) {
        throw new Error('useOrgChart must be used inside OrgChartContext');
    }

    return value;
}

/** A card is highlighted when its person or its text matches the search. */
export function useIsHit(personId: number | null, text?: string): boolean {
    const { query, matchedPeople } = useOrgChart();

    if (query === '') {
        return false;
    }

    return (
        (personId !== null && matchedPeople.has(personId)) ||
        (text !== undefined && text.includes(query))
    );
}
