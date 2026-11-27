<?php

namespace App\Services;

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * ปฏิทินของครู — the same month grid as the supervisor's, scoped to one teacher: the rounds, their own
 * extension, the day they submitted, the day the result came out and the day they acknowledged it,
 * announcements meant for teachers and SAR deadlines.
 */
class TeacherCalendarService extends SupervisorCalendarService
{
    private Teacher $teacher;

    /**
     * @return array<string, mixed>
     */
    public function forTeacher(CarbonImmutable $month, Teacher $teacher): array
    {
        $this->teacher = $teacher;

        return $this->month($month, $teacher->user);
    }

    protected function periodUrl(EvaluationPeriod $p): string
    {
        return route('teacher.evaluations.index', [], false);
    }

    /**
     * @return Builder<EvaluationPeriodExtension>
     */
    protected function extensionQuery(): Builder
    {
        return EvaluationPeriodExtension::with('period')->where('teacher_id', $this->teacher->id);
    }

    /**
     * Only this teacher's own milestones (no counts of other teachers).
     *
     * @return Collection<int, array<string, mixed>>
     */
    protected function dailyCounts(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        $rows = collect();
        $evaluations = TeacherEvaluation::with('period', 'result')->where('teacher_id', $this->teacher->id)->get();

        foreach ($evaluations as $evaluation) {
            $url = route('teacher.evaluations.show', $evaluation, false);
            $round = $evaluation->period?->period_name;
            $add = function ($at, string $type, string $title, int $order) use (&$rows, $from, $to, $url, $round) {
                if ($at && $at->between($from, $to)) {
                    $rows->push(['date' => $at->toDateString(), 'time' => $at->format('H:i') === '00:00' ? null : $at->format('H:i'),
                        'type' => $type, 'title' => $title, 'detail' => $round, 'url' => $url, 'order' => $order]);
                }
            };
            $add($evaluation->submitted_at, 'submitted', __('ท่านส่งแบบประเมินแล้ว'), 3);
            $add($evaluation->reviewed_at, 'reviewed', __('ผลการประเมินออกแล้ว'), 4);
            $add($evaluation->result?->acknowledged_date, 'acknowledged', __('ท่านรับทราบผลการประเมิน'), 5);
        }

        return $rows;
    }

    /**
     * @return array<string, mixed>
     */
    protected function summary(CarbonImmutable $month): array
    {
        $period = EvaluationPeriod::current() ?? EvaluationPeriod::whereRelation('academicYear', 'is_current', true)
            ->orderByDesc('closes_at')->orderByDesc('id')->first();
        $evaluation = $period
            ? TeacherEvaluation::with('result')->where('period_id', $period->id)->where('teacher_id', $this->teacher->id)->first()
            : null;
        $extension = $period ? EvaluationPeriodExtension::where('period_id', $period->id)->where('teacher_id', $this->teacher->id)->first() : null;

        return [
            'period' => $period ? [
                'name' => $period->period_name,
                'closesAt' => $period->closes_at?->toIso8601String(),
                'reviewClosesAt' => $period->review_closes_at?->toIso8601String(),
                'accepting' => $period->acceptsSubmissions($this->teacher),
            ] : null,
            // this round's evaluation of the teacher: not started / draft / submitted / returned / reviewed
            'status' => $evaluation?->status->value ?? ($period ? 'not_started' : null),
            'submittedAt' => $evaluation?->submitted_at?->toIso8601String(),
            'resultLevel' => $evaluation?->status === EvaluationStatus::Reviewed ? $evaluation->result?->result_level : null,
            'extensionUntil' => $extension?->until?->toIso8601String(),
        ];
    }
}
