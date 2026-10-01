/** Props of supervisor/org-chart (docs/org-chart.md §4) */
export type GroupCode =
    | 'admin_affairs'
    | 'academic'
    | 'student_affairs'
    | 'general_admin'
    | 'policy_planning';

export interface OrgPerson {
    id: number;
    name: string;
    position: string;
    department: string | null;
    workGroup: string | null;
    adminTitle: string | null;
    avatarUrl: string | null;
}

export interface OrgSection {
    id: number;
    code: string;
    title: string;
    head: number | null;
    memberCount: number;
    subCount: number;
}

export interface OrgGroup {
    code: GroupCode;
    name: string;
    executive: number | null;
    groupHead: number | null;
    memberCount: number;
    primaryCount: number;
    sections: OrgSection[];
}

export interface OrgDepartment {
    name: string;
    head: number | null;
    teacherCount: number;
}

export interface OrgChartProps {
    year: string;
    years: string[];
    orderNo: string;
    /** key = teacher id */
    people: Record<number, OrgPerson>;
    director: number | null;
    groups: OrgGroup[];
    departments: OrgDepartment[];
    external: { board: string; associations: string[] };
}

/** One duty in the person panel (GET supervisor.org-chart.person) */
export interface OrgDuty {
    group: string;
    groupCode: GroupCode;
    section: string | null;
    sectionCode: string | null;
    role: string;
    roleTitle: string;
    isKey: boolean;
}
