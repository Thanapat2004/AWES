<?php

namespace App\Services;

use App\Enums\DutyRole;
use App\Models\DutyAssignment;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\WorkCategory;

/**
 * หน้าที่ตามคำสั่งแต่งตั้งของโรงเรียน (duty_assignments) → rows of องค์ประกอบที่ 2 ข้อ ค) — docs/duty-assignments.md §3.
 */
class OrderDuties
{
    /**
     * Form role key (config c2.roles) counted by the "หัวหน้างาน / รองหัวหน้างาน 2 งานขึ้นไป" checklist.
     */
    public static function formRole(DutyRole $role): string
    {
        return match ($role) {
            DutyRole::Head, DutyRole::Chair, DutyRole::GroupHead => 'head',
            DutyRole::DeputyHead, DutyRole::ViceChair => 'deputy',
            default => 'member',
        };
    }

    /**
     * The teacher's duties for the evaluation's academic year, in order-of-appointment order.
     *
     * @return list<array<string, mixed>>
     */
    public function rows(TeacherEvaluation $evaluation): array
    {
        $evaluation->loadMissing('period.academicYear');

        return DutyAssignment::query()
            ->with(['subTask:id,sub_task_name', 'workCategory:id,category_name'])
            ->where('teacher_id', $evaluation->teacher_id)
            ->where('academic_year', $evaluation->period->academicYear->year_name)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (DutyAssignment $duty) => [
                'work_category_id' => $duty->work_category_id,
                'sub_task_id' => $duty->sub_task_id,
                // บทบาทระดับกลุ่มงาน has no sub task — the group itself is the "งาน"
                'title' => $duty->subTask->sub_task_name ?? $duty->workCategory->category_name,
                'role' => self::formRole($duty->role),
                'role_title' => $duty->role_title,
                'from_order' => true,
                'evidence' => [],
            ])
            ->all();
    }

    /**
     * Order number (e.g. 431/2569) the teacher's duties come from, or null when none were seeded.
     */
    public function orderNo(TeacherEvaluation $evaluation): ?string
    {
        $evaluation->loadMissing('period.academicYear');

        return DutyAssignment::where('teacher_id', $evaluation->teacher_id)
            ->where('academic_year', $evaluation->period->academicYear->year_name)
            ->value('order_no');
    }

    /**
     * กลุ่มงาน → งาน (sorted as in the order) for the row selects.
     *
     * @return list<array<string, mixed>>
     */
    public function workCategories(): array
    {
        return WorkCategory::with(['subTasks' => fn ($query) => $query->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->get()
            ->map(fn (WorkCategory $category) => [
                'id' => $category->id,
                'name' => $category->category_name,
                'tasks' => $category->subTasks->map(fn ($task) => [
                    'id' => $task->id,
                    'code' => $task->code,
                    'name' => $task->sub_task_name,
                    'isChild' => $task->parent_id !== null,
                ])->all(),
            ])
            ->all();
    }

    /**
     * The teacher's duties of one academic year grouped by กลุ่มงาน (สังกัด), for the teacher's ภาพรวม page.
     * The main work group (teachers.work_category_id) comes first.
     *
     * @return array{orderNo: string|null, academicYear: string, groups: list<array<string, mixed>>}
     */
    public function groupedForTeacher(Teacher $teacher, string $academicYear): array
    {
        $duties = DutyAssignment::query()
            ->with(['subTask:id,code,sub_task_name', 'workCategory:id,code,category_name,sort_order'])
            ->where('teacher_id', $teacher->id)
            ->where('academic_year', $academicYear)
            ->orderBy('sort_order')
            ->get();

        $groups = $duties
            ->groupBy('work_category_id')
            ->map(function ($items) use ($teacher) {
                $category = $items->first()->workCategory;

                return [
                    'id' => $category->id,
                    // work-group code — picks the group colour (same palette as the org chart)
                    'code' => $category->code,
                    'name' => $category->category_name,
                    'isMain' => $category->id === $teacher->work_category_id,
                    'sortOrder' => $category->sort_order,
                    'items' => $items->map(fn (DutyAssignment $duty) => [
                        'code' => $duty->subTask?->code,
                        'title' => $duty->subTask->sub_task_name ?? $duty->workCategory->category_name,
                        'roleTitle' => $duty->role_title,
                        'role' => $duty->role->value,
                        'isKey' => $duty->role->isKey(),
                    ])->values()->all(),
                ];
            })
            ->sortBy(fn (array $group) => [$group['isMain'] ? 0 : 1, $group['sortOrder']])
            ->values()
            ->map(fn (array $group) => collect($group)->except('sortOrder')->all())
            ->all();

        return [
            'orderNo' => $duties->first()?->order_no,
            'academicYear' => $academicYear,
            'groups' => $groups,
        ];
    }
}
