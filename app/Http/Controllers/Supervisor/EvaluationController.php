<?php

namespace App\Http\Controllers\Supervisor;

use App\Enums\EvaluationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\SaveReviewRequest;
use App\Models\EvaluationPeriod;
use App\Models\TeacherEvaluation;
use App\Services\EvaluationCompleteness;
use App\Services\EvaluationFormState;
use App\Services\EvaluationPresenter;
use App\Services\EvaluationScoringService;
use App\Services\SupervisorDashboardService;
use App\Support\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * แบบประเมินครู — supervisor side (docs/supervisor.md §6).
 */
class EvaluationController extends Controller
{
    public function __construct(
        private EvaluationPresenter $presenter,
        private EvaluationFormState $state,
        private EvaluationCompleteness $completeness,
        private EvaluationScoringService $scoring,
        private SupervisorDashboardService $dashboard,
    ) {}

    /**
     * รายการแบบประเมิน (§6.3): filter period / status / department / name, 20 per page.
     */
    public function index(Request $request): Response
    {
        [$filters, $periodId] = $this->filters($request);

        $counts = $this->query([...$filters, 'status' => null], $periodId)
            ->reorder()
            ->selectRaw('status, COUNT(*) as n')
            ->groupBy('status')
            ->pluck('n', 'status');

        $evaluations = $this->query($filters, $periodId)
            ->paginate(20)
            ->withQueryString()
            ->through(fn (TeacherEvaluation $e) => $this->row($e));

        return Inertia::render('supervisor/evaluations/index', [
            'evaluations' => $evaluations,
            'filters' => [...$filters, 'status' => $filters['status'] ?? 'all', 'period' => $periodId],
            'statusCounts' => [
                'submitted' => (int) ($counts['submitted'] ?? 0),
                'returned' => (int) ($counts['returned'] ?? 0),
                'reviewed' => (int) ($counts['reviewed'] ?? 0),
                'draft' => (int) ($counts['draft'] ?? 0),
                'all' => (int) $counts->sum(),
            ],
            'periods' => EvaluationPeriod::with('academicYear')->orderByDesc('start_date')->get()
                ->map(fn ($p) => ['id' => $p->id, 'name' => __(':name · ปีการศึกษา :year/:semester', ['name' => $p->period_name, 'year' => $p->academicYear->year_name, 'semester' => $p->academicYear->semester])]),
            'departmentOptions' => collect($this->dashboard->departmentNames())->map(fn ($name, $slug) => ['slug' => $slug, 'name' => $name])->values(),
            'canEvaluate' => Gate::allows('evaluate-teachers'),
        ]);
    }

    /**
     * CSV of the filtered list (UTF-8 BOM so Excel reads Thai).
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        [$filters, $periodId] = $this->filters($request);
        $rows = $this->query($filters, $periodId)->get()->map(fn ($e) => $this->row($e));

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [__('ครู'), __('กลุ่มสาระ'), __('วิทยฐานะ'), __('รอบ'), __('สถานะ'), __('ส่งเมื่อ'), __('คะแนนตนเอง'), __('คะแนนผู้บังคับบัญชา'), __('ระดับผล'), __('รับทราบ')]);
            foreach ($rows as $r) {
                fputcsv($out, [
                    $r['teacherName'], $r['department'], $r['academicStanding'], $r['periodName'], $r['statusLabel'],
                    $r['submittedAt'], $r['selfScore'], $r['supervisorScore'], $r['resultLevel'], $r['acknowledgement']['label'].($r['acknowledgement']['date'] ? ' '.$r['acknowledgement']['date'] : ''),
                ]);
            }
            fclose($out);
        }, 'evaluations-'.now()->format('Ymd-His').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Review page — the teacher's answers read-only, supervisor levels editable when allowed.
     */
    public function show(Request $request, TeacherEvaluation $evaluation): Response
    {
        Gate::authorize('view', $evaluation);

        return Inertia::render('supervisor/evaluations/show', [
            ...$this->presenter->pageProps($evaluation),
            'canReview' => $request->user()->can('review', $evaluation),
            'canNotify' => $request->user()->can('notify', $evaluation),
            'canEvaluate' => Gate::allows('evaluate-teachers'),
        ]);
    }

    /**
     * Draft save of the supervisor levels (autosave).
     */
    public function update(SaveReviewRequest $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        $evaluation->load('componentScores', 'result');
        $this->state->saveSupervisor($evaluation, $request->only(['c1', 'c2', 'c3', 'remarks', 'comment']));

        return back();
    }

    /**
     * ส่งกลับให้แก้ไข — the teacher can edit and submit again.
     */
    public function return(Request $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        Gate::authorize('review', $evaluation);

        $data = $request->validate(
            ['reason' => ['required', 'string', 'max:2000']],
            ['reason.required' => __('กรุณาระบุเหตุผลที่ส่งกลับให้แก้ไข')],
        );

        $evaluation->update(['status' => EvaluationStatus::Returned, 'returned_reason' => $data['reason']]);
        ActivityLogger::log('evaluation.returned', $evaluation, 'ส่งแบบประเมินกลับให้ครูแก้ไข', new: ['reason' => $data['reason']]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ส่งกลับให้ครูแก้ไขแล้ว')]);

        return to_route('supervisor.evaluations.index', ['status' => 'submitted']);
    }

    /**
     * ยืนยันผลการประเมิน — every supervisor level + comment required; scores computed on the server.
     */
    public function finalize(SaveReviewRequest $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        $evaluation->load('componentScores.teacherEvaluation', 'result');
        $this->state->saveSupervisor($evaluation, $request->only(['c1', 'c2', 'c3', 'remarks', 'comment']));

        $evaluation->refresh()->load('componentScores.teacherEvaluation', 'result');
        $errors = $this->completeness->supervisorErrors($evaluation);

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        DB::transaction(function () use ($evaluation, $request) {
            $totals = $this->scoring->apply($evaluation);

            $evaluation->result()->updateOrCreate([], [
                'total_self_score' => $totals['self'],
                'total_supervisor_score' => $totals['supervisor'],
                'result_level' => $this->scoring->resultLevel($totals['supervisor'] ?? 0),
                'supervisor_signed_date' => today(),
            ]);

            $evaluation->update([
                'status' => EvaluationStatus::Reviewed,
                'evaluated_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        });

        $result = $evaluation->result()->first();
        ActivityLogger::log('evaluation.finalized', $evaluation, 'ยืนยันผลการประเมิน', new: [
            'total_supervisor_score' => $result?->total_supervisor_score,
            'result_level' => $result?->result_level,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ยืนยันผลการประเมินเรียบร้อยแล้ว')]);

        return to_route('supervisor.evaluations.show', $evaluation);
    }

    /**
     * ส่วนที่ 4: result announced but the teacher did not sign — date + witness.
     */
    public function notify(Request $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        Gate::authorize('notify', $evaluation);

        $data = $request->validate([
            'notified_date' => ['required', 'date', 'before_or_equal:today'],
            'witness_name' => ['required', 'string', 'max:255'],
        ], [
            'notified_date.required' => __('กรุณาระบุวันที่แจ้งผล'),
            'notified_date.before_or_equal' => __('วันที่แจ้งผลต้องไม่เกินวันนี้'),
            'witness_name.required' => __('กรุณาระบุชื่อพยาน'),
        ]);

        $evaluation->result()->update([
            'acknowledged' => false,
            'acknowledged_date' => $data['notified_date'],
            'witness_name' => $data['witness_name'],
        ]);

        ActivityLogger::log('evaluation.notified', $evaluation, 'บันทึกการแจ้งผลการประเมิน (ครูไม่ลงนามรับทราบ)', new: $data);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกการแจ้งผลเรียบร้อยแล้ว')]);

        return back();
    }

    /**
     * @return array{0: array<string, string|null>, 1: int|null}
     */
    private function filters(Request $request): array
    {
        $filters = $request->validate([
            'period' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(['draft', 'returned', 'submitted', 'reviewed', 'all'])],
            'department' => ['nullable', Rule::in(array_keys($this->dashboard->departmentNames()))],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $periodId = isset($filters['period']) ? (int) $filters['period']
            : (EvaluationPeriod::current()?->id ?? EvaluationPeriod::orderByDesc('start_date')->value('id'));

        // The list opens on the review queue; "all" shows every status.
        $status = $filters['status'] ?? 'submitted';

        return [[
            'status' => $status === 'all' ? null : $status,
            'department' => $filters['department'] ?? null,
            'search' => $filters['search'] ?? null,
        ], $periodId];
    }

    /**
     * @param  array<string, string|null>  $filters
     * @return Builder<TeacherEvaluation>
     */
    private function query(array $filters, ?int $periodId): Builder
    {
        $departments = config('awes.departments');

        return TeacherEvaluation::query()
            ->with(['teacher', 'period', 'result'])
            ->where('period_id', $periodId)
            ->whereHas('teacher.user.role', fn ($q) => $q->where('role_name', 'teacher'))
            ->when($filters['status'], fn ($q, $status) => $q->where('status', $status))
            ->when($filters['department'], function ($q, $slug) use ($departments) {
                $slug === config('awes.unassigned_department.slug')
                    ? $q->whereHas('teacher', fn ($t) => $t->whereNull('department')->orWhereNotIn('department', $departments))
                    : $q->whereRelation('teacher', 'department', $departments[$slug]);
            })
            ->when($filters['search'], fn ($q, $search) => $q->whereHas('teacher', fn ($t) => $t
                ->where('first_name', 'like', "%{$search}%")
                ->orWhere('last_name', 'like', "%{$search}%")))
            // waiting longest first, then everything else by last update
            ->orderByRaw("CASE WHEN status = 'submitted' THEN 0 ELSE 1 END")
            ->orderBy('submitted_at')
            ->orderByDesc('updated_at');
    }

    /**
     * @return array<string, mixed>
     */
    private function row(TeacherEvaluation $e): array
    {
        $labels = ['draft' => __('กำลังดำเนินการ'), 'returned' => __('ส่งกลับแก้ไข'), 'submitted' => __('ส่งแล้ว รอประเมิน'), 'reviewed' => __('ประเมินแล้ว')];

        return [
            'id' => $e->id,
            'teacherName' => $e->teacher->fullName(),
            'firstName' => $e->teacher->first_name,
            'avatarUrl' => $e->teacher->avatar_src,
            'waitingDays' => $e->status === EvaluationStatus::Submitted && $e->submitted_at ? (int) $e->submitted_at->startOfDay()->diffInDays(today()) : null,
            'department' => $e->teacher->department,
            'academicStanding' => $e->teacher->academic_standing,
            'periodName' => $e->period->period_name,
            'status' => $e->status->value,
            'statusLabel' => $labels[$e->status->value] ?? $e->status->value,
            'submittedAt' => $e->submitted_at?->toIso8601String(),
            'selfScore' => $e->result?->total_self_score,
            'supervisorScore' => $e->result?->total_supervisor_score,
            'resultLevel' => $e->result?->result_level,
            'acknowledged' => (bool) $e->result?->acknowledged,
            'acknowledgement' => $this->acknowledgement($e),
        ];
    }

    /**
     * ส่วนที่ 4 status for the list: signed / announced without signature / waiting / not applicable.
     *
     * @return array{state: string, label: string, date: string|null, witness: string|null}
     */
    private function acknowledgement(TeacherEvaluation $e): array
    {
        $result = $e->result;

        return match (true) {
            $e->status !== EvaluationStatus::Reviewed => ['state' => 'na', 'label' => __('ยังไม่ประกาศผล'), 'date' => null, 'witness' => null],
            (bool) $result?->acknowledged => ['state' => 'signed', 'label' => __('รับทราบแล้ว'), 'date' => $result->acknowledged_date?->toDateString(), 'witness' => null],
            filled($result?->witness_name) => ['state' => 'refused', 'label' => __('แจ้งผลแล้ว ไม่ลงนาม'), 'date' => $result->acknowledged_date?->toDateString(), 'witness' => $result->witness_name],
            default => ['state' => 'waiting', 'label' => __('รอครูรับทราบ'), 'date' => null, 'witness' => null],
        };
    }
}
