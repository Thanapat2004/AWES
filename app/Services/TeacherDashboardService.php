<?php

namespace App\Services;

use App\Enums\EvaluationStatus;
use App\Http\Resources\AnnouncementPresenter;
use App\Models\AcademicYear;
use App\Models\EvaluationComponentScore;
use App\Models\EvaluationPeriod;
use App\Models\SarForm;
use App\Models\SarSubmission;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Illuminate\Support\Collection;

/**
 * Builds the props of the teacher/dashboard page. Everything is scoped to the given teacher.
 */
class TeacherDashboardService
{
    public function __construct(private OrderDuties $orderDuties) {}

    /**
     * Statuses shown in the "ต้องดำเนินการ" tab that make a SAR item count as overdue once its deadline passed.
     */
    private const OPEN_SAR_STATUSES = ['not_submitted', 'overdue', 'returned'];

    /**
     * @return array<string, mixed>
     */
    public function props(Teacher $teacher): array
    {
        $year = AcademicYear::where('is_current', true)->first();

        $period = $year ? EvaluationPeriod::current() : null;

        $evaluation = $period
            ? TeacherEvaluation::with('componentScores.teacherEvaluation')
                ->where('teacher_id', $teacher->id)
                ->where('period_id', $period->id)
                ->first()
            : null;

        $sarForms = $year
            ? SarForm::where('academic_year_id', $year->id)
                ->with(['submissions' => fn ($query) => $query->where('teacher_id', $teacher->id)])
                ->orderBy('submission_deadline')
                ->get()
            : collect();

        $items = collect();

        if ($period) {
            $items->push($this->evaluationItem($evaluation, $period, $year, $teacher));
        }

        $sarItems = $sarForms->map(fn (SarForm $form) => $this->sarItem($form, $form->submissions->first()));

        return [
            'teacher' => self::teacherSummary($teacher),
            'profile' => [
                'fullName' => $teacher->fullName(),
                'firstName' => $teacher->first_name,
                'position' => $teacher->position,
                'academicStanding' => $teacher->academic_standing,
                'academicRank' => $teacher->academic_rank,
                'department' => $teacher->department,
                'workGroup' => $teacher->workGroup?->category_name,
                'email' => $teacher->email ?? $teacher->user->email,
                'username' => $teacher->user->username,
                'phone' => $teacher->phone_number,
                'avatarUrl' => $teacher->avatar_src,
            ],
            // หน้าที่ตามคำสั่งแต่งตั้งของปีการศึกษาปัจจุบัน แยกตามสังกัด
            'duties' => $year ? $this->orderDuties->groupedForTeacher($teacher, $year->year_name) : null,
            'currentPeriod' => $period ? [
                'id' => $period->id,
                'name' => $period->period_name,
                'academicYear' => "{$year->year_name}/{$year->semester}",
                'endDate' => $period->end_date->toDateString(),
                'daysLeft' => (int) today()->diffInDays($period->end_date, false),
                ...$period->windowFor($teacher),
            ] : null,
            'announcements' => AnnouncementPresenter::forDashboard($teacher->user),
            'stats' => [
                'overdueCount' => $sarItems
                    ->filter(fn (array $item) => in_array($item['status'], self::OPEN_SAR_STATUSES, true)
                        && $item['dueAt'] !== null
                        && now()->greaterThan($item['dueAt']))
                    ->count()
                    + $items->where('type', 'evaluation')->where('status', 'expired')->count(),
                'componentsDone' => $evaluation?->componentScores
                    ->filter(fn (EvaluationComponentScore $score) => $score->isSelfComplete())
                    ->count() ?? 0,
                'componentsTotal' => count(EvaluationComponentScore::COMPONENTS),
            ],
            'items' => $items->concat($sarItems)->values()->all(),
            'history' => $this->history($teacher, $period, $year)->all(),
            // ผลการประเมินออกแล้ว — opening it records the acknowledgement
            'newResult' => ($unread = TeacherEvaluation::with('period', 'result')
                ->where('teacher_id', $teacher->id)
                ->where('status', EvaluationStatus::Reviewed)
                ->whereHas('result', fn ($q) => $q->where('acknowledged', false))
                ->latest('reviewed_at')
                ->first()) ? [
                    'url' => route('teacher.evaluations.show', $unread),
                    'periodName' => $unread->period->period_name,
                    'resultLevel' => $unread->result->result_level,
                ] : null,
            'evaluationCta' => match (true) {
                $period === null, ! $period->acceptsSubmissions($teacher) => null,
                $evaluation === null => ['url' => route('teacher.evaluations.store'), 'method' => 'post'],
                $evaluation->isEditable() => ['url' => route('teacher.evaluations.edit', $evaluation), 'method' => 'get'],
                default => null,
            },
        ];
    }

    /**
     * Header data shared by every teacher page (topbar name, position, avatar).
     *
     * @return array<string, string|null>
     */
    public static function teacherSummary(Teacher $teacher): array
    {
        return [
            'fullName' => $teacher->fullName(),
            'firstName' => $teacher->first_name,
            'position' => $teacher->position,
            'academicStanding' => $teacher->academic_standing,
            'department' => $teacher->department,
            'avatarUrl' => $teacher->avatar_src,
        ];
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    private function history(Teacher $teacher, ?EvaluationPeriod $period, ?AcademicYear $year): Collection
    {
        $evaluations = TeacherEvaluation::with('period.academicYear')
            ->where('teacher_id', $teacher->id)
            ->when($period, fn ($query) => $query->where('period_id', '!=', $period->id))
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn (TeacherEvaluation $evaluation) => $this->evaluationItem($evaluation, $evaluation->period, $evaluation->period->academicYear, $teacher));

        $submissions = SarSubmission::with('form')
            ->where('teacher_id', $teacher->id)
            ->when($year, fn ($query) => $query->whereRelation('form', 'academic_year_id', '!=', $year->id))
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn (SarSubmission $submission) => $this->sarItem($submission->form, $submission));

        return $evaluations->concat($submissions)
            ->sortByDesc('dueAt')
            ->take(20)
            ->values();
    }

    /**
     * @return array<string, mixed>
     */
    private function evaluationItem(?TeacherEvaluation $evaluation, EvaluationPeriod $period, AcademicYear $year, Teacher $teacher): array
    {
        $fillable = $evaluation === null || $evaluation->isEditable();

        return [
            'key' => 'evaluation-'.($evaluation->id ?? "period-{$period->id}"),
            'type' => 'evaluation',
            'title' => __('แบบประเมินผลการปฏิบัติงาน :name', ['name' => $period->period_name]),
            'subtitle' => __('ปีการศึกษา :year/:semester', ['year' => $year->year_name, 'semester' => $year->semester]),
            'note' => match (true) {
                ! $evaluation?->returned_reason => null,
                $evaluation->status === EvaluationStatus::Returned => __('ผู้บังคับบัญชาส่งกลับ: :reason', ['reason' => $evaluation->returned_reason]),
                // re-opened by the admin (docs/admin.md §7.2)
                $evaluation->status === EvaluationStatus::Draft => __('เปิดให้แก้ไขใหม่: :reason', ['reason' => $evaluation->returned_reason]),
                default => null,
            },
            // the submission deadline (closes_at) — the work period end only when no window is set
            'dueAt' => $period->closes_at?->toIso8601String() ?? $period->end_date->toDateString(),
            'dueHasTime' => $period->closes_at !== null,
            // not handed in and the round no longer accepts it → "หมดเวลาส่ง" instead of "กำลังดำเนินการ"
            'status' => $fillable && ! $period->acceptsSubmissions($teacher)
                ? 'expired'
                : ($evaluation?->status->value ?? 'not_started'),
            'actionUrl' => match (true) {
                $evaluation === null => route('teacher.evaluations.store'),
                $evaluation->isEditable() => route('teacher.evaluations.edit', $evaluation),
                default => route('teacher.evaluations.show', $evaluation),
            },
            'actionMethod' => $evaluation === null ? 'post' : 'get',
            // past the deadline (no extension): the start / continue button is shown but cannot be used
            'locked' => $fillable && ! $period->acceptsSubmissions($teacher),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function sarItem(SarForm $form, ?SarSubmission $submission): array
    {
        $deadline = $form->submission_deadline;

        $status = match (true) {
            $submission !== null => $submission->status->value,
            $deadline !== null && $deadline->isPast() => 'overdue',
            default => 'not_submitted',
        };

        return [
            'key' => "sar-{$form->id}",
            'type' => 'sar',
            'title' => $form->form_title,
            'subtitle' => __('รายงานการประเมินตนเอง (SAR)'),
            'note' => null,
            'dueAt' => $deadline?->toIso8601String(),
            'dueHasTime' => true,
            'status' => $status,
            'actionUrl' => route('teacher.sar.index'),
            'actionMethod' => 'get',
            'locked' => false,
        ];
    }
}
