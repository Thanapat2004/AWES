<?php

namespace App\Http\Controllers\Admin;

use App\Enums\EvaluationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SavePeriodRequest;
use App\Models\AcademicYear;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Services\Admin\PeriodManager;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

/**
 * จัดการรอบการประเมิน — docs/admin.md §7.
 */
class PeriodController extends Controller
{
    public function __construct(private PeriodManager $periods) {}

    public function index(): Response
    {
        $evaluatees = $this->evaluatees()->count();

        $periods = EvaluationPeriod::with('academicYear')
            ->withCount([
                'teacherEvaluations as submitted_count' => fn ($q) => $q->whereIn('status', [EvaluationStatus::Submitted, EvaluationStatus::Reviewed]),
                'teacherEvaluations as reviewed_count' => fn ($q) => $q->where('status', EvaluationStatus::Reviewed),
                'teacherEvaluations',
                'extensions',
            ])
            ->get()
            // newest ปีการศึกษา / ภาคเรียน first (the page groups by them), then the latest window
            ->sortBy([
                fn ($a, $b) => strcmp((string) $b->academicYear?->year_name, (string) $a->academicYear?->year_name),
                fn ($a, $b) => (int) $b->academicYear?->semester <=> (int) $a->academicYear?->semester,
                fn ($a, $b) => ($b->opens_at?->timestamp ?? 0) <=> ($a->opens_at?->timestamp ?? 0),
            ])
            ->values();

        return Inertia::render('admin/periods/index', [
            'periods' => $periods->map(fn (EvaluationPeriod $p) => [
                ...$this->row($p),
                'submitted' => $p->submitted_count,
                'reviewed' => $p->reviewed_count,
                'evaluations' => $p->teacher_evaluations_count,
                'extensions' => $p->extensions_count,
                'evaluatees' => $evaluatees,
            ])->all(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/periods/form', ['period' => null, 'options' => $this->options()]);
    }

    public function store(SavePeriodRequest $request): RedirectResponse
    {
        $period = $this->periods->save(null, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('สร้างรอบการประเมินเรียบร้อยแล้ว (สถานะร่าง — คลิก "เปิดทันที" เมื่อพร้อม)')]);

        return to_route('admin.periods.show', $period);
    }

    public function show(Request $request, EvaluationPeriod $period): Response
    {
        $period->load('academicYear', 'extensions.grantor', 'extensions.teacher');
        $search = trim((string) $request->query('search', ''));
        $evaluations = TeacherEvaluation::where('period_id', $period->id)->get()->keyBy('teacher_id');
        $extensions = $period->extensions->keyBy('teacher_id');

        $teachers = $this->evaluatees()
            ->with('user:id,is_active')
            ->when($search !== '', fn (Builder $q) => $q->where(fn ($q) => $q
                ->where('first_name', 'like', '%'.addcslashes($search, '%_\\').'%')
                ->orWhere('last_name', 'like', '%'.addcslashes($search, '%_\\').'%')
                ->orWhere('department', 'like', '%'.addcslashes($search, '%_\\').'%')))
            ->orderBy('department')
            ->orderBy('first_name')
            ->get();

        return Inertia::render('admin/periods/show', [
            'period' => [
                ...$this->row($period),
                'notice' => $period->notice,
                'hasEvaluations' => $evaluations->isNotEmpty(),
            ],
            'search' => $search,
            'teachers' => $teachers->map(function (Teacher $teacher) use ($evaluations, $extensions) {
                $evaluation = $evaluations->get($teacher->id);
                $extension = $extensions->get($teacher->id);

                return [
                    'id' => $teacher->id,
                    'name' => $teacher->fullName(),
                    'department' => $teacher->department,
                    'avatarUrl' => $teacher->avatar_src,
                    'evaluationId' => $evaluation?->id,
                    'status' => $evaluation?->status->value ?? 'not_started',
                    'submittedAt' => $evaluation?->submitted_at?->toIso8601String(),
                    'extension' => $extension ? [
                        'id' => $extension->id,
                        'until' => $extension->until->toIso8601String(),
                        'reason' => $extension->reason,
                        'active' => $extension->until->isFuture(),
                    ] : null,
                ];
            })->all(),
            'extensions' => $period->extensions->sortBy('until')->values()->map(fn (EvaluationPeriodExtension $e) => [
                'id' => $e->id,
                'teacher' => $e->teacher?->fullName(),
                'until' => $e->until->toIso8601String(),
                'reason' => $e->reason,
                'grantedBy' => $e->grantor?->name,
                'active' => $e->until->isFuture(),
            ])->all(),
        ]);
    }

    public function edit(EvaluationPeriod $period): Response
    {
        return Inertia::render('admin/periods/form', [
            'period' => [
                ...$this->row($period->load('academicYear')),
                'notice' => $period->notice,
                'hasEvaluations' => $period->teacherEvaluations()->exists(),
            ],
            'options' => $this->options(),
        ]);
    }

    public function update(SavePeriodRequest $request, EvaluationPeriod $period): RedirectResponse
    {
        $this->periods->save($period, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกรอบการประเมินเรียบร้อยแล้ว')]);

        return to_route('admin.periods.show', $period);
    }

    /**
     * Deletes the round with all its evaluations — the admin ticks "ยืนยันการลบ" (and confirms the password
     * through the route middleware) first.
     */
    public function destroy(Request $request, EvaluationPeriod $period): RedirectResponse
    {
        $request->validate(
            ['confirm' => ['accepted']],
            ['confirm.accepted' => __('กรุณาทำเครื่องหมายยืนยันว่าต้องการลบรอบนี้')],
        );

        $counts = $this->periods->delete($period);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ลบรอบการประเมินเรียบร้อยแล้ว (พร้อมแบบประเมิน :n รายการ)', ['n' => $counts['evaluations']])]);

        return to_route('admin.periods.index');
    }

    public function open(Request $request, EvaluationPeriod $period): RedirectResponse
    {
        $this->periods->open($period, $request->user(), $request->boolean('close_others'));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('เปิดรอบ :name เรียบร้อยแล้ว', ['name' => $period->period_name])]);

        return back();
    }

    public function close(Request $request, EvaluationPeriod $period): RedirectResponse
    {
        $this->periods->close($period, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ปิดรอบ :name เรียบร้อยแล้ว — ครูไม่สามารถแก้ไขได้ แต่ผู้อำนวยการยังสามารถประเมินต่อได้', ['name' => $period->period_name])]);

        return back();
    }

    public function storeExtension(Request $request, EvaluationPeriod $period): RedirectResponse
    {
        $data = $request->validate([
            'teacher_ids' => ['required', 'array', 'min:1', 'max:200'],
            'teacher_ids.*' => ['integer', 'exists:teachers,id'],
            'until' => ['required', 'date', 'after:now'],
            'reason' => ['required', 'string', 'max:255'],
        ], [
            'teacher_ids.required' => __('กรุณาเลือกครูอย่างน้อย 1 คน'),
            'until.after' => __('วันเวลาที่ขยายต้องอยู่ในอนาคต'),
            'reason.required' => __('กรุณาระบุเหตุผลที่ขยายเวลา'),
        ], ['until' => __('วันเวลาที่ขยายถึง')]);

        $count = $this->periods->extend($period, array_map('intval', $data['teacher_ids']), Carbon::parse($data['until']), $data['reason'], $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ขยายเวลาให้ครู :n คนเรียบร้อยแล้ว', ['n' => $count])]);

        return back();
    }

    public function destroyExtension(EvaluationPeriod $period, EvaluationPeriodExtension $extension): RedirectResponse
    {
        abort_unless($extension->period_id === $period->id, 404);
        $this->periods->removeExtension($extension);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ยกเลิกการขยายเวลาเรียบร้อยแล้ว')]);

        return back();
    }

    public function reopen(Request $request, TeacherEvaluation $evaluation): RedirectResponse
    {
        $data = $request->validate(
            ['reason' => ['required', 'string', 'max:1000']],
            ['reason.required' => __('กรุณาระบุเหตุผลที่เปิดให้แก้ใหม่')],
        );

        $this->periods->reopen($evaluation, $data['reason']);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('เปิดแบบประเมินให้ครูแก้ไขใหม่เรียบร้อยแล้ว')]);

        return back();
    }

    /**
     * Teachers being evaluated: active accounts with the teacher role.
     *
     * @return Builder<Teacher>
     */
    private function evaluatees(): Builder
    {
        return Teacher::query()->whereHas('user', fn (Builder $q) => $q
            ->where('is_active', true)
            ->whereRelation('role', 'role_name', 'teacher'));
    }

    /**
     * @return array<string, mixed>
     */
    private function row(EvaluationPeriod $p): array
    {
        return [
            'id' => $p->id,
            'name' => $p->period_name,
            'academicYearId' => $p->academic_year_id,
            'yearName' => $p->academicYear?->year_name,
            'semester' => $p->academicYear?->semester,
            'academicYear' => $p->academicYear ? "{$p->academicYear->year_name}/{$p->academicYear->semester}" : null,
            'isCurrentYear' => (bool) $p->academicYear?->is_current,
            'formKey' => $p->form_key,
            'formLabel' => $this->formLabel($p->form_key),
            'startDate' => $p->start_date?->toDateString(),
            'endDate' => $p->end_date?->toDateString(),
            'opensAt' => $p->opens_at?->toIso8601String(),
            'closesAt' => $p->closes_at?->toIso8601String(),
            'reviewClosesAt' => $p->review_closes_at?->toIso8601String(),
            'status' => $p->status,
            'state' => $p->state(),
            // for the delete dialog ("ลบพร้อมแบบประเมิน N รายการ")
            'evaluationCount' => $p->teacher_evaluations_count ?? $p->teacherEvaluations()->count(),
        ];
    }

    private function formLabel(string $key): string
    {
        return $key === SavePeriodRequest::FORM_AUTO
            ? __('ตามวิทยฐานะของครูแต่ละคน')
            : $key.' ('.(config("evaluation_forms.forms.{$key}.title") ?? '—').')';
    }

    /**
     * @return array<string, mixed>
     */
    private function options(): array
    {
        $current = AcademicYear::where('is_current', true)->first();

        return [
            // ปีการศึกษา choices: a few years around the current Buddhist year, plus any already used
            'yearChoices' => collect(range((int) now()->year + 543 - 1, (int) now()->year + 543 + 2))
                ->map(fn ($y) => (string) $y)
                ->merge(AcademicYear::pluck('year_name')->map(fn ($y) => (string) $y))
                ->unique()
                ->sortDesc()
                ->values()
                ->all(),
            'current' => $current ? ['yearName' => (string) $current->year_name, 'semester' => (int) $current->semester] : null,
            'forms' => [
                ['key' => SavePeriodRequest::FORM_AUTO, 'label' => $this->formLabel(SavePeriodRequest::FORM_AUTO)],
                ...collect(config('evaluation_forms.forms'))->keys()->map(fn ($k) => ['key' => $k, 'label' => $this->formLabel($k)])->all(),
            ],
        ];
    }
}
