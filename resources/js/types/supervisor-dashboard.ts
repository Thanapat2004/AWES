import type {
    DashboardAnnouncements,
    PeriodWindow,
} from '@/types/teacher-dashboard';
export type EvalStatus =
    | 'not_started'
    | 'draft'
    | 'returned'
    | 'submitted'
    | 'reviewed';

export interface StatusCounts {
    total: number;
    not_started: number;
    draft: number;
    returned: number;
    submitted: number;
    reviewed: number;
    /** 0–100, 1 decimal */
    submissionRate: number;
}

export type Overall =
    | 'all_reviewed'
    | 'all_submitted'
    | 'almost'
    | 'in_progress'
    | 'needs_attention';

export interface DepartmentRow extends StatusCounts {
    slug: string;
    name: string;
    overall: Overall;
}

export type ResultLevel = 'ดีเด่น' | 'ดีมาก' | 'ดี' | 'พอใช้' | 'ปรับปรุง';

export interface SupervisorDashboardProps {
    periods: {
        id: number;
        name: string;
        academicYear: string;
        startDate: string;
        endDate: string;
        isCurrent: boolean;
    }[];
    selectedPeriodId: number | null;
    departmentOptions: { slug: string; name: string }[];
    selectedDepartment: string | null;
    targetPercent: number;
    totals: StatusCounts;
    /** Sorted by submissionRate, lowest first */
    departments: DepartmentRow[];
    resultLevels: Record<ResultLevel, number>;
    averageSupervisorScore: number | null;
    pending: PendingItem[];
    pendingTotal: number;
    canEvaluate: boolean;
    announcements: DashboardAnnouncements;
    window: (PeriodWindow & { name: string }) | null;
}

export interface PendingItem {
    evaluationId: number;
    teacherName: string;
    avatarUrl: string | null;
    department: string | null;
    academicStanding: string | null;
    selfScore: number | null;
    submittedAt: string | null;
    waitingDays: number;
}
