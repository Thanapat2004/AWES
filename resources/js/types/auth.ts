import type { TeacherSummary } from '@/types/teacher-dashboard';

export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    /** Present when the logged-in user has a teachers record */
    teacher: TeacherSummary | null;
    role: 'teacher' | 'supervisor' | 'admin' | null;
    /** supervisor/admin only: submitted evaluations of the current period */
    pendingReviews: number | null;
    /** teacher/supervisor: admin replies not read yet (ติดต่อผู้ดูแลระบบ) */
    contactUnread: number | null;
    /** admin: messages with status "new" */
    newMessages: number | null;
    /** Name of the admin signed in as this user (docs/admin.md §5) */
    impersonator: string | null;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
