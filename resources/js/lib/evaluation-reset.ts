/**
 * "ล้างข้อมูลส่วนนี้" — clears the teacher's own (self) answers of one section.
 * Uploaded evidence files are kept: list rows that still have files stay (with their
 * text cleared), rows without files are removed. Supervisor values are never touched
 * (the server ignores them anyway).
 */
import type { Evidence, EvaluationState } from '@/types/evaluation';

type Defaults = { position_at_eval: string | null; school_name: string | null };

const keepRowsWithFiles = <T extends { evidence: Evidence[] }>(
    rows: T[],
    blank: (row: T) => T,
) => rows.filter((row) => row.evidence.length > 0).map(blank);

export function resetSection(
    draft: EvaluationState,
    section: number,
    defaults: Defaults,
): void {
    switch (section) {
        case 1:
            Object.assign(draft.general, {
                position_at_eval: defaults.position_at_eval,
                salary: null,
                school_name: defaults.school_name,
                grade_levels: [],
                subjects: [],
                teaching_hours_per_week: null,
                sick_leave_times: 0,
                sick_leave_days: 0,
                personal_leave_times: 0,
                personal_leave_days: 0,
                other_leave_type: null,
                other_leave_times: 0,
                other_leave_days: 0,
            });
            break;

        case 2:
            draft.c1.part1.forEach((answer) => {
                answer.self = null;
                answer.note = '';
            });
            break;

        case 3: {
            const p2 = draft.c1.part2;
            p2.challenge_title = '';
            Object.values(p2.items).forEach((item) => (item.self = null));
            p2.achievement.students_total = null;
            p2.achievement.students_level3_up = null;
            p2.excellence_works = keepRowsWithFiles(
                p2.excellence_works,
                (w) => ({
                    ...w,
                    title: '',
                    date: null,
                    students: '',
                }),
            );
            break;
        }

        case 4: {
            const c2 = draft.c2;
            draft.general.late_count = 0;
            c2.attendance = { early_leave_count: 0, note: '' };
            c2.daily_duty = {
                ...c2.daily_duty,
                points: [],
                other_point: '',
                days: [],
                assigned_times: null,
                done_times: null,
            };
            // rows from the appointment order are dropped too; they come back via "ดึงหน้าที่ตามคำสั่ง"
            c2.assigned_roles = keepRowsWithFiles(c2.assigned_roles, (r) => ({
                ...r,
                work_category_id: null,
                sub_task_id: null,
                title: '',
                role: 'member',
                role_title: '',
                from_order: false,
            }));
            c2.contributions = keepRowsWithFiles(c2.contributions, (c) => ({
                ...c,
                title: '',
                detail: '',
            }));
            c2.completion_percent = null;
            c2.self = null;
            break;
        }

        case 5:
            draft.c3.items.forEach((item) => (item.self = null));
            break;
    }
}
