<?php

namespace App\Services;

use App\Enums\DutyRole;
use App\Models\AcademicYear;
use App\Models\DutyAssignment;
use App\Models\SubTask;
use App\Models\Teacher;
use App\Models\WorkCategory;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

/**
 * แผนผังโครงสร้างการบริหาร (docs/org-chart.md §3): ผู้อำนวยการ → 5 กลุ่มงาน → งานหลัก, + 10 กลุ่มสาระ.
 * Built from the duty order of one academic year in 5 queries and cached; model observers call flush().
 */
class OrgChartService
{
    private const TTL = 3600;

    /** Role rank of the person shown as หัวหน้างาน on a section card: ประธาน before หัวหน้างาน */
    private const SECTION_HEAD_ROLES = [DutyRole::Chair, DutyRole::Head];

    /**
     * Academic year of the order to show: config, else the current academic year, else the latest order.
     */
    public function defaultYear(): ?string
    {
        return config('awes.current_academic_year')
            ?? AcademicYear::where('is_current', true)->value('year_name')
            ?? DutyAssignment::max('academic_year');
    }

    /**
     * @return list<string>
     */
    public function years(): array
    {
        return DutyAssignment::query()->distinct()->orderByDesc('academic_year')->pluck('academic_year')->all();
    }

    /**
     * @return array<string, mixed>
     */
    public function build(string $year): array
    {
        return Cache::remember(self::key($year), self::TTL, fn () => $this->compute($year));
    }

    /**
     * Forget every cached chart (called by the DutyAssignment / Teacher observers and after seeding).
     */
    public static function flush(): void
    {
        foreach (DutyAssignment::query()->distinct()->pluck('academic_year') as $year) {
            Cache::forget(self::key($year));
        }

        if ($current = config('awes.current_academic_year') ?? AcademicYear::where('is_current', true)->value('year_name')) {
            Cache::forget(self::key($current));
        }
    }

    public static function key(string $year): string
    {
        return "org-chart:{$year}";
    }

    /**
     * @return array<string, mixed>
     */
    private function compute(string $year): array
    {
        // 1–2: groups with their main sections (งานหลัก, parent_id null)
        $groups = WorkCategory::query()
            ->orderBy('sort_order')
            ->with(['subTasks' => fn ($query) => $query->whereNull('parent_id')->orderBy('sort_order')])
            ->get();

        // 3: sub-sections, so a main section's member count includes the people of its งานย่อย
        $parentOf = SubTask::query()->whereNotNull('parent_id')->pluck('parent_id', 'id');

        // 4: every duty of the year
        $duties = DutyAssignment::query()
            ->where('academic_year', $year)
            ->orderBy('sort_order')
            ->get(['teacher_id', 'work_category_id', 'sub_task_id', 'role', 'role_title', 'order_no', 'sort_order']);

        // 5: people (with the role name, to find the director without another query)
        $teachers = Teacher::query()
            ->join('users', 'users.id', '=', 'teachers.user_id')
            ->leftJoin('roles', 'roles.id', '=', 'users.role_id')
            ->get([
                'teachers.id', 'teachers.prefix', 'teachers.first_name', 'teachers.last_name', 'teachers.position',
                'teachers.department', 'teachers.is_department_head', 'teachers.work_category_id', 'teachers.avatar_url',
                'teachers.administrative_title', 'roles.role_name',
            ]);

        $groupNames = $groups->pluck('category_name', 'id');
        $people = $teachers->mapWithKeys(fn (Teacher $t) => [$t->id => [
            'id' => $t->id,
            'name' => $t->fullName(),
            'position' => (string) $t->position,
            'department' => $t->department,
            'workGroup' => $groupNames[$t->work_category_id] ?? null,
            'adminTitle' => $t->administrative_title,
            'avatarUrl' => $t->avatar_src,
        ]]);

        $groupLevel = $duties->whereNull('sub_task_id');
        $bySection = $duties->whereNotNull('sub_task_id')
            ->groupBy(fn (DutyAssignment $d) => $parentOf[$d->sub_task_id] ?? $d->sub_task_id);

        $director = $teachers->first(fn (Teacher $t) => $t->role_name === 'supervisor'
            && str_starts_with((string) $t->administrative_title, 'ผู้อำนวยการ'));

        return [
            'year' => $year,
            'orderNo' => (string) $duties->first()?->order_no,
            'people' => $people->all(),
            'director' => $director?->id,
            'groups' => $groups->map(fn (WorkCategory $group) => [
                'code' => $group->code,
                'name' => $group->category_name,
                'executive' => $this->firstWithRole($groupLevel->where('work_category_id', $group->id), [DutyRole::ViceDirector, DutyRole::AssistantDirector]),
                'groupHead' => $this->firstWithRole($groupLevel->where('work_category_id', $group->id), [DutyRole::GroupHead]),
                'memberCount' => $duties->where('work_category_id', $group->id)->pluck('teacher_id')->unique()->count(),
                'primaryCount' => $teachers->where('work_category_id', $group->id)->count(),
                'sections' => $group->subTasks->map(fn (SubTask $section) => [
                    'id' => $section->id,
                    'code' => (string) $section->code,
                    'title' => $section->sub_task_name,
                    'head' => $this->firstWithRole($bySection->get($section->id, collect()), self::SECTION_HEAD_ROLES),
                    'memberCount' => $bySection->get($section->id, collect())->pluck('teacher_id')->unique()->count(),
                    'subCount' => $parentOf->filter(fn ($parent) => (int) $parent === $section->id)->count(),
                ])->values()->all(),
            ])->values()->all(),
            'departments' => collect(config('awes.departments'))->values()->map(function (string $name) use ($teachers) {
                $members = $teachers->where('department', $name);

                return [
                    'name' => $name,
                    'head' => $members->firstWhere('is_department_head', true)?->id,
                    'teacherCount' => $members->count(),
                ];
            })->all(),
            'external' => config('awes.org_chart.external'),
        ];
    }

    /**
     * The teacher holding the highest of $roles (in the given order); ties go to the earliest in the order.
     *
     * @param  Collection<int, DutyAssignment>  $duties
     * @param  list<DutyRole>  $roles
     */
    private function firstWithRole(Collection $duties, array $roles): ?int
    {
        foreach ($roles as $role) {
            if ($duty = $duties->filter(fn (DutyAssignment $d) => $d->role === $role)->sortBy('sort_order')->first()) {
                return $duty->teacher_id;
            }
        }

        return null;
    }

    /**
     * One person's duties of the year for the side panel, most senior first.
     *
     * @return list<array<string, mixed>>
     */
    public function duties(Teacher $teacher, string $year): array
    {
        return $teacher->dutyAssignments()
            ->with(['workCategory:id,code,category_name,sort_order', 'subTask:id,code,sub_task_name'])
            ->where('academic_year', $year)
            ->get()
            ->sortBy([
                fn (DutyAssignment $a, DutyAssignment $b) => $b->role->rank() <=> $a->role->rank(),
                fn (DutyAssignment $a, DutyAssignment $b) => $a->sort_order <=> $b->sort_order,
            ])
            ->map(fn (DutyAssignment $duty) => [
                'group' => $duty->workCategory->category_name,
                'groupCode' => $duty->workCategory->code,
                'section' => $duty->subTask?->sub_task_name,
                'sectionCode' => $duty->subTask?->code,
                'role' => $duty->role->value,
                'roleTitle' => $duty->role_title,
                'isKey' => $duty->role->isKey(),
            ])
            ->values()
            ->all();
    }
}
