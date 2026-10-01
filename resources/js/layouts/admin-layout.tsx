import type { ReactNode } from 'react';
import TeacherLayout from '@/layouts/teacher-layout';

/**
 * Shell for `admin/*` pages (docs/admin.md §11): the same sidebar / topbar as the supervisor pages —
 * the sidebar switches to the admin menu and the topbar shows the "ผู้ดูแลระบบ" badge for the admin role.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
    return <TeacherLayout>{children}</TeacherLayout>;
}
