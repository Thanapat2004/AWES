<?php

namespace App\Services;

use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Data for the MIS dashboard charts (docs/supervisor.md §4.3). Only users in the
 * "teacher" role who are active count — supervisors are never evaluated here.
 */
class SupervisorDashboardService
{
    public const STATUSES = ['not_started', 'draft', 'returned', 'submitted', 'reviewed'];

    /**
     * @return array<string, mixed>
     */
    public function props(?int $periodId, ?string $departmentSlug): array
    {
        $periods = EvaluationPeriod::with('academicYear')->orderByDesc('start_date')->get();
        $current = EvaluationPeriod::current();
        $period = $periods->firstWhere('id', $periodId) ?? $current ?? $periods->first();

        $departments = $this->departmentNames();
        $departmentName = $departmentSlug !== null ? ($departments[$departmentSlug] ?? null) : null;

        $rows = $period ? $this->departmentRows($period->id, $departmentSlug !== null ? $departmentSlug : null) : collect();

        return [
            'periods' => $periods->map(fn (EvaluationPeriod $p) => [
                'id' => $p->id,
                'name' => $p->period_name,
                'academicYear' => "{$p->academicYear->year_name}/{$p->academicYear->semester}",
                'startDate' => $p->start_date->toDateString(),
                'endDate' => $p->end_date->toDateString(),
                'isCurrent' => $current?->id === $p->id,
            ])->values()->all(),
            'selectedPeriodId' => $period?->id,
            'departmentOptions' => collect($departments)->map(fn ($name, $slug) => ['slug' => $slug, 'name' => $name])->values()->all(),
            'selectedDepartment' => $departmentName !== null ? $departmentSlug : null,
            'targetPercent' => (float) config('awes.submission_target_percent'),
            'totals' => $this->withRate($this->sum($rows)),
            'departments' => $rows->sortBy('submissionRate')->values()->all(),
            ...$period ? $this->results($period->id, $departmentSlug) : ['resultLevels' => $this->emptyLevels(), 'averageSupervisorScore' => null],
            ...$this->pending($period?->id, $departmentSlug),
        ];
    }

    /**
     * ส่งแล้ว รอการประเมิน — oldest submission first (docs/supervisor.md §4.4).
     *
     * @return array{pending: list<array<string, mixed>>, pendingTotal: int}
     */
    private function pending(?int $periodId, ?string $departmentSlug): array
    {
        $query = TeacherEvaluation::query()
            ->where('status', 'submitted')
            ->where('period_id', $periodId)
            ->whereIn('teacher_id', $this->teacherQuery($departmentSlug)->select('teachers.id'));

        return [
            'pendingTotal' => (clone $query)->count(),
            'pending' => $query->with('teacher', 'result')
                ->orderBy('submitted_at')
                ->limit(8)
                ->get()
                ->map(fn (TeacherEvaluation $e) => [
                    'evaluationId' => $e->id,
                    'teacherName' => $e->teacher->fullName(),
                    'avatarUrl' => $e->teacher->avatar_src,
                    'department' => $e->teacher->department,
                    'academicStanding' => $e->teacher->academic_standing,
                    'selfScore' => $e->result?->total_self_score !== null ? (float) $e->result->total_self_score : null,
                    'submittedAt' => $e->submitted_at?->toIso8601String(),
                    'waitingDays' => $e->submitted_at ? (int) $e->submitted_at->startOfDay()->diffInDays(today()) : 0,
                ])
                ->all(),
        ];
    }

    /**
     * Sidebar badge: submitted evaluations of the current period.
     */
    public static function pendingCount(): int
    {
        $period = EvaluationPeriod::current();

        return $period
            ? TeacherEvaluation::where('period_id', $period->id)->where('status', 'submitted')->count()
            : 0;
    }

    /**
     * slug => name for every configured department plus "unassigned".
     *
     * @return array<string, string>
     */
    public function departmentNames(): array
    {
        $unassigned = config('awes.unassigned_department');

        return config('awes.departments') + [$unassigned['slug'] => $unassigned['name']];
    }

    /**
     * One grouped query: teachers × status of their evaluation in the period.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function departmentRows(int $periodId, ?string $departmentSlug): Collection
    {
        $names = $this->departmentNames();
        $slugByName = array_flip(config('awes.departments'));
        $unassigned = config('awes.unassigned_department.slug');

        $counts = $this->teacherQuery($departmentSlug)
            ->leftJoin('teacher_evaluations as te', fn ($join) => $join
                ->on('te.teacher_id', '=', 'teachers.id')
                ->where('te.period_id', $periodId))
            ->select('teachers.department', DB::raw("COALESCE(te.status, 'not_started') as status"), DB::raw('COUNT(*) as n'))
            ->groupBy('teachers.department', DB::raw("COALESCE(te.status, 'not_started')"))
            ->get();

        return $counts
            ->groupBy(fn ($row) => $slugByName[$row->department] ?? $unassigned)
            ->map(function (Collection $group, string $slug) use ($names) {
                $row = array_fill_keys(self::STATUSES, 0);
                foreach ($group as $count) {
                    $row[in_array($count->status, self::STATUSES, true) ? $count->status : 'draft'] += (int) $count->n;
                }
                $row['total'] = array_sum($row);
                $row = $this->withRate($row);

                return [
                    'slug' => $slug,
                    'name' => $names[$slug],
                    ...$row,
                    'overall' => $this->overall($row),
                ];
            })
            ->values();
    }

    /**
     * @return array{resultLevels: array<string, int>, averageSupervisorScore: float|null}
     */
    private function results(int $periodId, ?string $departmentSlug): array
    {
        $rows = $this->teacherQuery($departmentSlug)
            ->join('teacher_evaluations as te', 'te.teacher_id', '=', 'teachers.id')
            ->join('evaluation_results as er', 'er.teacher_eval_id', '=', 'te.id')
            ->where('te.period_id', $periodId)
            ->whereNotNull('er.result_level')
            ->select('er.result_level', DB::raw('COUNT(*) as n'), DB::raw('SUM(er.total_supervisor_score) as score_sum'), DB::raw('COUNT(er.total_supervisor_score) as scored'))
            ->groupBy('er.result_level')
            ->get();

        $levels = $this->emptyLevels();
        foreach ($rows as $row) {
            if (array_key_exists($row->result_level, $levels)) {
                $levels[$row->result_level] = (int) $row->n;
            }
        }

        $scored = (int) $rows->sum('scored');

        return [
            'resultLevels' => $levels,
            'averageSupervisorScore' => $scored > 0 ? round((float) $rows->sum('score_sum') / $scored, 2) : null,
        ];
    }

    private function teacherQuery(?string $departmentSlug)
    {
        $query = Teacher::query()
            ->join('users', 'users.id', '=', 'teachers.user_id')
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->where('roles.role_name', 'teacher')
            ->where('users.is_active', true);

        if ($departmentSlug === config('awes.unassigned_department.slug')) {
            $query->where(fn ($q) => $q->whereNull('teachers.department')->orWhereNotIn('teachers.department', config('awes.departments')));
        } elseif ($departmentSlug !== null && isset(config('awes.departments')[$departmentSlug])) {
            $query->where('teachers.department', config('awes.departments')[$departmentSlug]);
        }

        return $query;
    }

    /**
     * @param  array<string, int>  $row
     * @return array<string, int|float>
     */
    private function withRate(array $row): array
    {
        $row['submissionRate'] = $row['total'] > 0
            ? round(($row['submitted'] + $row['reviewed']) / $row['total'] * 100, 1)
            : 0.0;

        return $row;
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $rows
     * @return array<string, int>
     */
    private function sum(Collection $rows): array
    {
        $total = array_fill_keys([...self::STATUSES, 'total'], 0);

        foreach ($rows as $row) {
            foreach (array_keys($total) as $key) {
                $total[$key] += $row[$key];
            }
        }

        return $total;
    }

    /**
     * สถานะภาพรวม badge (docs/supervisor.md §4.3).
     *
     * @param  array<string, int|float>  $row
     */
    private function overall(array $row): string
    {
        return match (true) {
            $row['total'] > 0 && $row['reviewed'] === $row['total'] => 'all_reviewed',
            $row['submissionRate'] >= 100 => 'all_submitted',
            $row['submissionRate'] >= 80 => 'almost',
            $row['submissionRate'] >= 50 => 'in_progress',
            default => 'needs_attention',
        };
    }

    /**
     * @return array<string, int>
     */
    private function emptyLevels(): array
    {
        return array_fill_keys(array_column(config('evaluation_forms.result_levels'), 'label'), 0);
    }
}
