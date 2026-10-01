<?php

namespace App\Services;

use App\Models\TeacherEvaluation;
use Illuminate\Support\Arr;

/**
 * Props shared by every page that shows one evaluation (teacher edit/show, supervisor review).
 */
class EvaluationPresenter
{
    public function __construct(private EvaluationFormState $state, private OrderDuties $orderDuties) {}

    /**
     * $revealSupervisor = false hides the supervisor's draft levels / remarks / comment
     * (the teacher only sees them once the result is finalized).
     *
     * @return array<string, mixed>
     */
    public function pageProps(TeacherEvaluation $evaluation, bool $revealSupervisor = true): array
    {
        $evaluation->loadMissing(['componentScores', 'period.academicYear', 'teacher.workGroup', 'evaluator', 'result']);
        $form = $evaluation->form();
        $year = $evaluation->period->academicYear;
        $result = $evaluation->result;

        return [
            'evaluation' => [
                'id' => $evaluation->id,
                'status' => $evaluation->status->value,
                'updatedAt' => $evaluation->updated_at?->toIso8601String(),
                'submittedAt' => $evaluation->submitted_at?->toIso8601String(),
                'returnedReason' => $evaluation->returned_reason,
                'formKey' => $evaluation->form_key,
            ],
            'form' => Arr::except($form, ['instructions']),
            'instructions' => $form['instructions'] ?? [],
            'period' => [
                'name' => $evaluation->period->period_name,
                'startDate' => $evaluation->period->start_date->toDateString(),
                'endDate' => $evaluation->period->end_date->toDateString(),
                'academicYear' => "{$year->year_name}/{$year->semester}",
                'targetPercent' => (float) $year->achievement_target_percent,
            ],
            'teacher' => [
                'fullName' => $evaluation->teacher->fullName(),
                'position' => $evaluation->teacher->position,
                'academicStanding' => $evaluation->teacher->academic_standing,
                'academicRank' => $evaluation->teacher->academic_rank,
                'department' => $evaluation->teacher->department,
                'workGroup' => $evaluation->teacher->workGroup?->category_name,
            ],
            // องค์ประกอบที่ 2 ข้อ ค): selects + the teacher's duties from the school's appointment order
            'workCategories' => $this->orderDuties->workCategories(),
            'dutyOrder' => [
                'orderNo' => $this->orderDuties->orderNo($evaluation),
                'rows' => $this->orderDuties->rows($evaluation),
            ],
            'affiliation' => config('evaluation_forms.affiliation'),
            'evaluatorName' => $evaluation->evaluator?->name,
            'state' => $revealSupervisor ? $this->state->toState($evaluation) : self::withoutSupervisor($this->state->toState($evaluation)),
            'remarks' => $revealSupervisor
                ? $evaluation->componentScores->mapWithKeys(fn ($component) => [$component->component_no => (string) $component->supervisor_remark])->all()
                : [],
            'result' => $result ? [
                'total_self_score' => $result->total_self_score,
                'total_supervisor_score' => $result->total_supervisor_score,
                'result_level' => $result->result_level,
                'supervisor_comment' => $revealSupervisor ? $result->supervisor_comment : null,
                'self_signed_date' => $result->self_signed_date?->toDateString(),
                'supervisor_signed_date' => $result->supervisor_signed_date?->toDateString(),
                'acknowledged' => (bool) $result->acknowledged,
                'acknowledged_date' => $result->acknowledged_date?->toDateString(),
                'witness_name' => $result->witness_name,
            ] : null,
        ];
    }

    /**
     * Blank every `supervisor` key of the page state.
     *
     * @param  array<string, mixed>  $state
     * @return array<string, mixed>
     */
    private static function withoutSupervisor(array $state): array
    {
        array_walk_recursive($state, function (&$value, $key) {
            if ($key === 'supervisor') {
                $value = null;
            }
        });

        return $state;
    }
}
