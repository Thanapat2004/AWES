<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\EvaluationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\SubmitEvaluationRequest;
use App\Http\Requests\Teacher\UpdateEvaluationRequest;
use App\Models\EvaluationComponentScore;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Services\EvaluationCompleteness;
use App\Services\EvaluationFormState;
use App\Services\EvaluationPresenter;
use App\Services\EvaluationScoringService;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EvaluationController extends Controller
{
    public function __construct(
        private EvaluationFormState $state,
        private EvaluationCompleteness $completeness,
        private EvaluationScoringService $scoring,
        private EvaluationPresenter $presenter,
    ) {}

    /**
     * รายการแบบประเมินของครูทุกรอบ.
     */
    public function index(Request $request): Response
    {
        $teacher = $this->teacher($request);
        $current = EvaluationPeriod::current();

        $evaluations = $teacher->evaluations()
            ->with(['period.academicYear', 'result'])
            ->latest()
            ->get();

        return Inertia::render('teacher/evaluations/index', [
            'evaluations' => $evaluations->map(fn (TeacherEvaluation $evaluation) => [
                'id' => $evaluation->id,
                'periodName' => $evaluation->period->period_name,
                'academicYear' => "{$evaluation->period->academicYear->year_name}/{$evaluation->period->academicYear->semester}",
                'startDate' => $evaluation->period->start_date->toDateString(),
                'endDate' => $evaluation->period->end_date->toDateString(),
                'status' => $evaluation->status->value,
                // draft / returned but past the deadline (no extension) — the button is shown disabled
                'locked' => $evaluation->isEditable() && ! $evaluation->period->acceptsSubmissions($teacher),
                'totalSelf' => $evaluation->result?->total_self_score,
                'totalSupervisor' => $evaluation->result?->total_supervisor_score,
                'resultLevel' => $evaluation->result?->result_level,
            ])->all(),
            'currentPeriod' => $current ? [
                'name' => $current->period_name,
                'accepting' => $current->acceptsSubmissions($teacher),
                'startDate' => $current->start_date->toDateString(),
                'endDate' => $current->end_date->toDateString(),
            ] : null,
            'canStart' => $current !== null
                && ! $evaluations->contains('period_id', $current->id)
                && $current->acceptsSubmissions($teacher),
        ]);
    }

    /**
     * Create the evaluation of the current period (once) with its 3 component rows.
     */
    public function store(Request $request): RedirectResponse
    {
        $teacher = $this->teacher($request);
        $period = EvaluationPeriod::current();

        if ($period === null) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('ยังไม่เปิดรอบการประเมิน')]);

            return back();
        }

        $evaluation = TeacherEvaluation::where('teacher_id', $teacher->id)->where('period_id', $period->id)->first();

        if (! $period->acceptsSubmissions($teacher)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __(EvaluationPeriod::CLOSED_MESSAGE)]);

            return $evaluation ? to_route('teacher.evaluations.show', $evaluation) : back();
        }

        $evaluation ??= DB::transaction(fn () => $this->createEvaluation($teacher, $period));

        return to_route('teacher.evaluations.edit', $evaluation);
    }

    public function edit(Request $request, TeacherEvaluation $evaluation): Response|RedirectResponse
    {
        Gate::authorize('view', $evaluation);

        if (! $evaluation->isEditable()) {
            return to_route('teacher.evaluations.show', $evaluation);
        }

        if (($denied = Gate::inspect('update', $evaluation))->denied()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $denied->message()]);

            return to_route('teacher.evaluations.show', $evaluation);
        }

        $evaluation->load(['componentScores.teacherEvaluation', 'period.academicYear', 'teacher', 'evaluator']);

        return Inertia::render('teacher/evaluations/edit', [
            ...$this->presenter->pageProps($evaluation, revealSupervisor: $evaluation->status === EvaluationStatus::Reviewed),
            'progress' => $this->completeness->progress($evaluation),
            // values "ล้างข้อมูลส่วนนี้" puts back in section 1 instead of blanking them
            'defaults' => [
                'position_at_eval' => $evaluation->teacher->position,
                'school_name' => config('evaluation_forms.school_name'),
            ],
            'step' => max(1, min(6, (int) $request->query('step', 1))),
        ]);
    }

    /**
     * Draft save (also used by autosave).
     */
    public function update(UpdateEvaluationRequest $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        $evaluation->load(['componentScores', 'period.academicYear']);
        $this->state->save($evaluation, $request->only(['general', 'c1', 'c2', 'c3']));

        return back();
    }

    public function submit(SubmitEvaluationRequest $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        $evaluation->load(['componentScores', 'period.academicYear']);
        $this->state->save($evaluation, $request->only(['general', 'c1', 'c2', 'c3']));

        $evaluation->refresh()->load(['componentScores.teacherEvaluation', 'period.academicYear']);
        $errors = $this->completeness->errors($evaluation, $request->boolean('certify'));

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        DB::transaction(function () use ($evaluation) {
            $totals = $this->scoring->apply($evaluation);

            $evaluation->result()->updateOrCreate([], [
                'total_self_score' => $totals['self'],
                'self_signed_date' => today(),
            ]);

            $evaluation->update(['status' => EvaluationStatus::Submitted, 'submitted_at' => now(), 'returned_reason' => null]);
        });

        ActivityLogger::log('evaluation.submitted', $evaluation, 'ครูส่งแบบประเมิน');

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ส่งแบบประเมินเรียบร้อยแล้ว')]);

        return to_route('teacher.dashboard');
    }

    /**
     * Read-only view after submitting.
     */
    public function show(Request $request, TeacherEvaluation $evaluation): Response
    {
        Gate::authorize('view', $evaluation);

        // ส่วนที่ 4: opening a finalized result counts as acknowledging it (school policy).
        // Inertia hover-prefetches are not a real visit, so they never acknowledge.
        $justAcknowledged = false;

        if ($request->header('Purpose') !== 'prefetch' && $request->user()->can('acknowledge', $evaluation)) {
            $evaluation->result()->update(['acknowledged' => true, 'acknowledged_date' => today()]);
            $evaluation->unsetRelation('result');
            $justAcknowledged = true;
        }

        return Inertia::render('teacher/evaluations/show', [
            ...$this->presenter->pageProps($evaluation, revealSupervisor: $evaluation->status === EvaluationStatus::Reviewed),
            'justAcknowledged' => $justAcknowledged,
        ]);
    }

    private function teacher(Request $request): Teacher
    {
        return $request->user()->teacher ?? abort(403, __('ไม่พบข้อมูลครูของบัญชีนี้'));
    }

    private function createEvaluation(Teacher $teacher, EvaluationPeriod $period): TeacherEvaluation
    {
        $previous = $teacher->evaluations()->latest()->first();

        $evaluation = $teacher->evaluations()->create([
            'period_id' => $period->id,
            // the round's form, or — for "auto" — the form of the teacher's วิทยฐานะ (docs/admin.md §7.2)
            'form_key' => config()->has("evaluation_forms.forms.{$period->form_key}")
                ? $period->form_key
                : config("evaluation_forms.by_standing.{$teacher->academic_standing}", config('evaluation_forms.default')),
            'position_at_eval' => $previous->position_at_eval ?? $teacher->position,
            'salary' => $previous?->salary,
            'school_name' => $previous->school_name ?? config('evaluation_forms.school_name'),
            'subjects_taught' => $previous?->subjects_taught,
            'grade_levels_taught' => $previous?->grade_levels_taught,
            'teaching_hours_per_week' => $previous?->teaching_hours_per_week,
            'status' => EvaluationStatus::Draft,
        ]);

        foreach (EvaluationComponentScore::COMPONENTS as $no => $component) {
            $evaluation->componentScores()->create([
                'component_no' => $no,
                'component_name' => $component['name'],
                'full_score' => $component['full_score'],
            ]);
        }

        return $evaluation;
    }
}
