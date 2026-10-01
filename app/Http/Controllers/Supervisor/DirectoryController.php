<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\Teacher;
use App\Services\SupervisorDashboardService;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ทำเนียบบุคลากร (docs/supervisor.md §5). Only directory fields — no birth date, salary or address.
 */
class DirectoryController extends Controller
{
    public function __invoke(SupervisorDashboardService $dashboard): Response
    {
        $people = Teacher::query()
            ->with('user.role')
            ->whereHas('user', fn ($q) => $q->where('is_active', true))
            ->get();

        $card = fn (Teacher $t) => [
            'id' => $t->id,
            'fullName' => $t->fullName(),
            'firstName' => $t->first_name,
            'position' => $t->position,
            'administrativeTitle' => $t->administrative_title,
            'academicStanding' => $t->academic_standing,
            'academicRank' => $t->academic_rank,
            'department' => $t->department,
            'isDepartmentHead' => (bool) $t->is_department_head,
            'email' => $t->email ?? $t->user->email,
            'phone' => $t->phone_number,
            'avatarUrl' => $t->avatar_src,
        ];

        $supervisors = $people->filter(fn (Teacher $t) => $t->user->role?->role_name === 'supervisor');
        $director = $supervisors->firstWhere('position', config('evaluation.director_position'));
        $teachers = $people->filter(fn (Teacher $t) => $t->user->role?->role_name === 'teacher');

        $names = $dashboard->departmentNames();
        $slugByName = array_flip(config('awes.departments'));
        $unassigned = config('awes.unassigned_department.slug');

        $departments = collect($names)
            ->map(fn ($name, $slug) => [
                'slug' => $slug,
                'name' => $name,
                'members' => $teachers
                    ->filter(fn (Teacher $t) => ($slugByName[$t->department] ?? $unassigned) === $slug)
                    // หัวหน้ากลุ่มสาระ first, then by name
                    ->sortBy([fn ($a, $b) => $b->is_department_head <=> $a->is_department_head, fn ($a, $b) => strcmp($a->first_name, $b->first_name)])
                    ->map($card)
                    ->values()
                    ->all(),
            ])
            ->filter(fn ($d) => $d['members'] !== [])
            ->values();

        return Inertia::render('supervisor/directory', [
            'director' => $director ? $card($director) : null,
            'deputies' => $supervisors->reject(fn ($t) => $t->is($director))->sortBy('id')->map($card)->values(),
            'assistants' => $teachers->filter(fn (Teacher $t) => filled($t->administrative_title))->map($card)->values(),
            'departments' => $departments,
            'total' => $people->count(),
        ]);
    }
}
