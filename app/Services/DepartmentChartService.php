<?php

namespace App\Services;

use App\Models\Teacher;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * แผนผังกลุ่มสาระของครูคนหนึ่ง: ผู้อำนวยการ → หัวหน้ากลุ่มสาระ → สมาชิก (the teacher highlighted), plus all
 * 10 กลุ่มสาระ with their size so the teacher sees where they belong.
 */
class DepartmentChartService
{
    /** วิทยฐานะ, most senior first — orders the members */
    private const STANDING_ORDER = ['เชี่ยวชาญพิเศษ', 'เชี่ยวชาญ', 'ชำนาญการพิเศษ', 'ชำนาญการ'];

    /**
     * @return array<string, mixed>
     */
    public function for(Teacher $teacher): array
    {
        $teacher->loadMissing('workGroup');
        $department = $teacher->department;
        $counts = $this->staff()->whereNotNull('department')
            ->selectRaw('department, count(*) as n')
            ->groupBy('department')
            ->pluck('n', 'department');

        $members = $department === null ? collect() : $this->staff()
            ->with('workGroup:id,category_name')
            ->where('department', $department)
            ->get();
        $head = $members->firstWhere('is_department_head', true);

        $director = Teacher::query()
            ->with('workGroup:id,category_name')
            ->where('position', config('evaluation.director_position'))
            ->whereHas('user', fn (Builder $q) => $q->where('is_active', true))
            ->first();

        return [
            'department' => $department,
            'isExecutive' => $department === config('awes.executive_department'),
            'director' => $director ? $this->person($director, $teacher) : null,
            'head' => $head ? $this->person($head, $teacher) : null,
            'members' => $this->sorted($members->reject(fn (Teacher $t) => $head && $t->is($head)))
                ->map(fn (Teacher $t) => $this->person($t, $teacher))
                ->values()
                ->all(),
            'departments' => collect(config('awes.departments'))->values()->map(fn (string $name) => [
                'name' => $name,
                'count' => (int) ($counts[$name] ?? 0),
                'isMine' => $name === $department,
            ])->all(),
        ];
    }

    /**
     * Active accounts with the teacher role (executives are shown separately as the director).
     *
     * @return Builder<Teacher>
     */
    private function staff(): Builder
    {
        return Teacher::query()->whereHas('user', fn (Builder $q) => $q
            ->where('is_active', true)
            ->whereRelation('role', 'role_name', 'teacher'));
    }

    /**
     * @param  Collection<int, Teacher>  $teachers
     * @return Collection<int, Teacher>
     */
    private function sorted(Collection $teachers): Collection
    {
        return $teachers->sortBy([
            fn (Teacher $a, Teacher $b) => $this->standingRank($a) <=> $this->standingRank($b),
            fn (Teacher $a, Teacher $b) => ($a->position === 'ครูผู้ช่วย') <=> ($b->position === 'ครูผู้ช่วย'),
            fn (Teacher $a, Teacher $b) => strcmp((string) $a->first_name, (string) $b->first_name),
        ]);
    }

    private function standingRank(Teacher $t): int
    {
        $index = array_search($t->academic_standing, self::STANDING_ORDER, true);

        return $index === false ? count(self::STANDING_ORDER) : $index;
    }

    /**
     * @return array<string, mixed>
     */
    private function person(Teacher $t, Teacher $me): array
    {
        return [
            'id' => $t->id,
            'name' => $t->fullName(),
            'firstName' => $t->first_name,
            'position' => $t->position,
            'academicStanding' => $t->academic_standing,
            'academicRank' => $t->academic_rank,
            'administrativeTitle' => $t->administrative_title,
            'workGroup' => $t->workGroup?->category_name,
            'avatarUrl' => $t->avatar_src,
            'isMe' => $t->is($me),
        ];
    }
}
