export type Level = number | null;

export type Evidence = { path: string; name: string; size: number };

export type Subject = { name: string; code: string };

export interface EvaluationState {
    general: {
        position_at_eval: string | null;
        salary: string | number | null;
        school_name: string | null;
        grade_levels: string[];
        subjects: Subject[];
        teaching_hours_per_week: string | number | null;
        sick_leave_times: number | null;
        sick_leave_days: string | number | null;
        personal_leave_times: number | null;
        personal_leave_days: string | number | null;
        other_leave_type: string | null;
        other_leave_times: number | null;
        other_leave_days: string | number | null;
        late_count: number | null;
    };
    c1: {
        part1: {
            code: string;
            self: Level;
            supervisor: Level;
            note: string;
            evidence: Evidence[];
        }[];
        part2: {
            challenge_title: string;
            items: Record<
                string,
                { self: Level; supervisor: Level; evidence: Evidence[] }
            >;
            achievement: {
                students_total: number | null;
                students_level3_up: number | null;
                evidence: Evidence[];
            };
            excellence_works: {
                title: string;
                level: string;
                date: string | null;
                students: string;
                evidence: Evidence[];
            }[];
        };
    };
    c2: {
        attendance: { early_leave_count: number | null; note: string };
        daily_duty: {
            points: string[];
            other_point: string;
            days: string[];
            assigned_times: number | null;
            done_times: number | null;
            evidence: Evidence[];
        };
        assigned_roles: AssignedRole[];
        /** One file of the school's order, covering every row with from_order */
        order_evidence: Evidence[];
        contributions: {
            title: string;
            detail: string;
            evidence: Evidence[];
        }[];
        completion_percent: number | null;
        self: Level;
        supervisor: Level;
    };
    c3: { items: { no: number; self: Level; supervisor: Level }[] };
}

export type InstructionTable = {
    title?: string;
    headers: string[];
    rows: string[][];
};

/** One section of config('evaluation_forms.forms.*.instructions'). Text may contain **bold** markers. */
export interface InstructionSection {
    title: string;
    summary: string;
    steps?: string[];
    example?: string[];
    /** Government form wording — shown verbatim, separately from the help texts */
    official?: string[];
    faq?: { q: string; a: string }[];
    levels_table?: InstructionTable;
    /** โรงเรียนพานพิทยาคม's own criteria */
    school?: { title: string; lines?: string[]; table?: InstructionTable };
}

export type InstructionKey =
    | 'overview'
    | 'part1_info'
    | 'c1_part1'
    | 'c1_part2'
    | 'c1_summary'
    | 'c2'
    | 'c3'
    | 'summary'
    | 'result'
    | 'acknowledge';

export type Instructions = Partial<Record<InstructionKey, InstructionSection>>;

/** Meaning of each level, per section (tooltips). */
export type LevelHints = Record<
    'c1_part1' | 'c1_part2' | 'c2' | 'c3',
    Record<string, string>
>;

export interface FormDefinition {
    title: string;
    subtitle: string;
    levels_4: Record<string, string>;
    part1: {
        title: string;
        indicators: { code: string; title: string; description: string }[];
    }[];
    part2: Record<
        string,
        { title: string; description: string; full_score: number }
    >;
    excellence_levels: Record<string, string>;
    c2: {
        title: string;
        levels: Record<string, { min: number; label: string }>;
        duty_points: Record<string, string>;
        duty_days: Record<string, string>;
        roles: Record<string, string>;
    };
    c3: Record<string, string>;
    level_hints: LevelHints;
}

export interface EvaluationPageProps {
    evaluation: {
        id: number;
        status: 'draft' | 'returned' | 'submitted' | 'reviewed';
        updatedAt: string | null;
        submittedAt: string | null;
        /** Set when the supervisor sent it back for changes */
        returnedReason: string | null;
        formKey: string;
    };
    form: FormDefinition;
    instructions: Instructions;
    period: {
        name: string;
        startDate: string;
        endDate: string;
        academicYear: string;
        targetPercent: number;
    };
    teacher: {
        fullName: string;
        position: string | null;
        academicStanding: string | null;
        academicRank: string | null;
        department: string | null;
        /** สังกัดกลุ่มงานหลัก */
        workGroup: string | null;
    };
    workCategories: WorkCategoryOption[];
    dutyOrder: {
        /** e.g. 431/2569 — null when no duties were seeded for this teacher */
        orderNo: string | null;
        rows: AssignedRole[];
    };
    affiliation: string;
    evaluatorName: string | null;
    state: EvaluationState;
    /** supervisor_remark per component (1, 2, 3) */
    remarks: Record<string, string>;
    result: EvaluationResultProps | null;
}

export interface EvaluationResultProps {
    total_self_score: string | null;
    total_supervisor_score: string | null;
    result_level: string | null;
    supervisor_comment: string | null;
    self_signed_date: string | null;
    supervisor_signed_date: string | null;
    acknowledged: boolean;
    acknowledged_date: string | null;
    witness_name: string | null;
}

export interface EvaluationProgress {
    steps: Record<string, boolean>;
    part1Done: number;
    part1Total: number;
}

export interface WorkCategoryOption {
    id: number;
    name: string;
    tasks: {
        id: number;
        code: string | null;
        name: string;
        isChild: boolean;
    }[];
}

/** องค์ประกอบที่ 2 ข้อ ค) row */
export interface AssignedRole {
    /** สังกัด (กลุ่มงาน) */
    work_category_id: number | null;
    sub_task_id: number | null;
    title: string;
    /** head / deputy / member — counted by the 2-งาน checklist */
    role: string;
    /** ตำแหน่งตามข้อความในคำสั่ง, e.g. "หัวหน้างานสารบรรณ" */
    role_title: string;
    /** Filled in from the school's appointment order */
    from_order: boolean;
    evidence: Evidence[];
}
