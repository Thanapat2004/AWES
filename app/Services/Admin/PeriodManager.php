<?php

namespace App\Services\Admin;

use App\Enums\EvaluationStatus;
use App\Models\AcademicYear;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Services\EvaluationFormState;
use App\Support\ActivityLogger;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Opening / closing rounds, per-teacher extensions and re-opening a submitted evaluation (docs/admin.md §7).
 */
class PeriodManager
{
    /**
     * @param  array<string, mixed>  $data  SavePeriodRequest::validated()
     */
    public function save(?EvaluationPeriod $period, array $data): EvaluationPeriod
    {
        $isNew = $period === null;
        $old = $isNew ? null : $this->snapshot($period);
        $period ??= new EvaluationPeriod(['status' => 'draft']);

        DB::transaction(function () use ($period, $data) {
            // ปีการศึกษา/ภาคเรียน typed on the form — created when new (no separate academic-year screen)
            $year = AcademicYear::firstOrCreate(
                ['year_name' => (string) $data['year_name'], 'semester' => (int) $data['semester']],
                ['is_current' => false],
            );

            if ($data['make_current'] ?? false) {
                AcademicYear::whereKeyNot($year->id)->where('is_current', true)->update(['is_current' => false]);
                $year->update(['is_current' => true]);
            }

            $period->fill([
                ...collect($data)->except(['year_name', 'semester', 'make_current'])->all(),
                'academic_year_id' => $year->id,
            ])->save();
        });

        ActivityLogger::log(
            $isNew ? 'period.created' : 'period.updated',
            $period,
            ($isNew ? 'สร้างรอบการประเมิน ' : 'แก้ไขรอบการประเมิน ').$period->period_name,
            $old,
            $this->snapshot($period),
        );

        return $period;
    }

    /**
     * One open round per academic year. When another is open, $closeOthers closes it first.
     */
    public function open(EvaluationPeriod $period, User $actor, bool $closeOthers = false): void
    {
        $others = EvaluationPeriod::where('academic_year_id', $period->academic_year_id)
            ->whereKeyNot($period->id)
            ->where('status', 'open')
            ->get();

        if ($others->isNotEmpty() && ! $closeOthers) {
            throw ValidationException::withMessages([
                'close_others' => __('ปีการศึกษานี้มีรอบที่เปิดอยู่แล้ว (:names) — กรุณาปิดรอบเดิมก่อน', ['names' => $others->pluck('period_name')->join(', ')]),
            ]);
        }

        DB::transaction(function () use ($period, $actor, $others) {
            foreach ($others as $other) {
                $this->close($other, $actor);
            }

            $period->update([
                'status' => 'open',
                'opened_by' => $actor->id,
                // "open now" on a round that has not reached opens_at yet opens it immediately
                'opens_at' => $period->opens_at && $period->opens_at->isFuture() ? now() : ($period->opens_at ?? now()),
            ]);
        });

        ActivityLogger::log('period.opened', $period, "เปิดรอบการประเมิน {$period->period_name}");
    }

    public function close(EvaluationPeriod $period, User $actor): void
    {
        $period->update(['status' => 'closed', 'closed_by' => $actor->id]);

        ActivityLogger::log('period.closed', $period, "ปิดรอบการประเมิน {$period->period_name}");
    }

    /**
     * Deletes the round *with* everything in it: evaluations (scores and results cascade), evidence files and
     * extensions. The controller makes the admin tick the confirmation and confirm the password first.
     *
     * @return array{evaluations: int, reviewed: int}
     */
    public function delete(EvaluationPeriod $period): array
    {
        $old = $this->snapshot($period);
        $evaluations = $period->teacherEvaluations()->get(['id', 'status']);
        $counts = [
            'evaluations' => $evaluations->count(),
            'reviewed' => $evaluations->where('status', EvaluationStatus::Reviewed)->count(),
        ];
        $disk = Storage::disk(config('evaluation_forms.evidence.disk', 'public'));

        DB::transaction(function () use ($period, $evaluations) {
            TeacherEvaluation::whereIn('id', $evaluations->pluck('id'))->delete();
            $period->delete();
        });

        foreach ($evaluations as $evaluation) {
            $disk->deleteDirectory(EvaluationFormState::evidenceFolder($evaluation));
        }

        ActivityLogger::log('period.deleted', null, "ลบรอบการประเมิน {$old['period_name']} พร้อมแบบประเมิน {$counts['evaluations']} รายการ", $old, $counts);

        return $counts;
    }

    /**
     * @param  list<int>  $teacherIds
     */
    public function extend(EvaluationPeriod $period, array $teacherIds, Carbon $until, string $reason, User $actor): int
    {
        DB::transaction(function () use ($period, $teacherIds, $until, $reason, $actor) {
            foreach ($teacherIds as $teacherId) {
                EvaluationPeriodExtension::updateOrCreate(
                    ['period_id' => $period->id, 'teacher_id' => $teacherId],
                    ['until' => $until, 'reason' => $reason, 'granted_by' => $actor->id],
                );
            }
        });

        $names = Teacher::whereIn('id', $teacherIds)->get()->map->fullName()->join(', ');
        ActivityLogger::log('period.extended', $period, "ขยายเวลา {$period->period_name} ถึง {$until->format('Y-m-d H:i')}: {$names}", new: [
            'teacher_ids' => $teacherIds, 'until' => $until->toIso8601String(), 'reason' => $reason,
        ]);

        return count($teacherIds);
    }

    public function removeExtension(EvaluationPeriodExtension $extension): void
    {
        $extension->loadMissing('teacher', 'period');
        $extension->delete();

        ActivityLogger::log('period.extension_removed', $extension->period, "ยกเลิกการขยายเวลาของ {$extension->teacher?->fullName()}", [
            'until' => $extension->until->toIso8601String(), 'reason' => $extension->reason,
        ]);
    }

    /**
     * Submitted (not yet finalized) → back to draft so the teacher can edit and submit again.
     */
    public function reopen(TeacherEvaluation $evaluation, string $reason): void
    {
        if ($evaluation->status !== EvaluationStatus::Submitted) {
            throw ValidationException::withMessages([
                'reason' => $evaluation->status === EvaluationStatus::Reviewed
                    ? __('แบบประเมินนี้สรุปผลแล้ว — ต้องให้ผู้อำนวยการดำเนินการ')
                    : __('เปิดให้แก้ไขใหม่ได้เฉพาะแบบประเมินที่ส่งแล้วและยังไม่สรุปผล'),
            ]);
        }

        $evaluation->update([
            'status' => EvaluationStatus::Draft,
            'submitted_at' => null,
            'returned_reason' => $reason,
        ]);

        ActivityLogger::log('evaluation.reopened', $evaluation, 'ผู้ดูแลระบบเปิดแบบประเมินให้ครูแก้ไขใหม่', new: ['reason' => $reason]);
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(EvaluationPeriod $period): array
    {
        return collect($period->only([
            'academic_year_id', 'period_name', 'form_key', 'status', 'start_date', 'end_date',
            'opens_at', 'closes_at', 'review_closes_at', 'notice',
        ]))->map(fn ($v) => $v instanceof \DateTimeInterface ? $v->format('Y-m-d H:i:s') : $v)->all();
    }
}
