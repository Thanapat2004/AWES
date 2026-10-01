import type { AnnouncementDetail } from '@/types/admin';

export type WorkItemStatus =
    | 'expired'
    | 'not_started'
    | 'draft'
    | 'submitted'
    | 'reviewed'
    | 'not_submitted'
    | 'overdue'
    | 'pending'
    | 'returned';

export interface WorkItem {
    key: string;
    type: 'evaluation' | 'sar';
    title: string;
    subtitle: string;
    /** e.g. the supervisor's reason when an evaluation was returned */
    note: string | null;
    /** ISO 8601 — a plain date (YYYY-MM-DD) when dueHasTime is false */
    dueAt: string | null;
    dueHasTime: boolean;
    status: WorkItemStatus;
    actionUrl: string | null;
    actionMethod: 'get' | 'post';
    /** past the deadline — the action button is disabled */
    locked: boolean;
}

export interface TeacherSummary {
    fullName: string;
    firstName: string;
    position: string | null;
    academicStanding: string | null;
    department: string | null;
    avatarUrl: string | null;
}

export interface CurrentPeriod {
    id: number;
    name: string;
    academicYear: string;
    endDate: string;
    daysLeft: number;
}

/** Submission window of a round (docs/admin.md §7) */
export interface PeriodWindow {
    closesAt: string | null;
    reviewClosesAt: string | null;
    notice: string | null;
    state: 'draft' | 'scheduled' | 'open' | 'ended' | 'closed';
    accepting: boolean;
    extensionUntil: string | null;
}

/** full announcement; `version` changes when it is edited (shown again as unseen) */
export type DashboardAnnouncement = AnnouncementDetail & {
    version: number | null;
};

export interface DashboardAnnouncements {
    urgent: DashboardAnnouncement[];
    latest: DashboardAnnouncement[];
}

export interface TeacherProfile {
    fullName: string;
    firstName: string;
    position: string | null;
    academicStanding: string | null;
    academicRank: string | null;
    department: string | null;
    /** สังกัดกลุ่มงานหลัก */
    workGroup: string | null;
    email: string;
    username: string | null;
    phone: string | null;
    avatarUrl: string | null;
}

/** หน้าที่ตามคำสั่งแต่งตั้ง of the current academic year, grouped by สังกัด */
export interface TeacherDuties {
    orderNo: string | null;
    academicYear: string;
    groups: {
        id: number;
        code: string;
        name: string;
        /** The teacher's main work group (listed first) */
        isMain: boolean;
        items: {
            code: string | null;
            title: string;
            roleTitle: string;
            role: string;
            /** Senior role (rank ≥ 30) — highlighted */
            isKey: boolean;
        }[];
    }[];
}

export interface TeacherDashboardProps {
    teacher: TeacherSummary;
    profile: TeacherProfile;
    duties: TeacherDuties | null;
    currentPeriod: (CurrentPeriod & PeriodWindow) | null;
    announcements: DashboardAnnouncements;
    stats: {
        overdueCount: number;
        componentsDone: number;
        componentsTotal: number;
    };
    items: WorkItem[];
    history: WorkItem[];
    /** A finalized result the teacher has not opened yet */
    newResult: {
        url: string;
        periodName: string;
        resultLevel: string | null;
    } | null;
    evaluationCta: { url: string; method: 'get' | 'post' } | null;
}
