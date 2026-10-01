<?php

namespace App\Models;

use Database\Factories\EvaluationPeriodFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'academic_year_id', 'period_name', 'start_date', 'end_date', 'form_key', 'status',
    'opens_at', 'closes_at', 'review_closes_at', 'notice', 'opened_by', 'closed_by',
])]
class EvaluationPeriod extends Model
{
    /** @use HasFactory<EvaluationPeriodFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'opens_at' => 'datetime',
            'closes_at' => 'datetime',
            'review_closes_at' => 'datetime',
        ];
    }

    /** Shown when a teacher edits or submits outside the window (docs/admin.md §3.1) */
    public const CLOSED_MESSAGE = 'หมดเวลาส่งแบบประเมินแล้ว — ติดต่อผู้ดูแลระบบ';

    /**
     * The round of the current academic year that an admin opened and whose opens_at has come
     * (it stays "current" after closes_at, so pages can show that it has ended). start_date / end_date are
     * the work period being evaluated and no longer decide this.
     */
    public static function current(): ?self
    {
        return self::query()
            ->whereRelation('academicYear', 'is_current', true)
            ->where('status', 'open')
            ->where(fn ($q) => $q->whereNull('opens_at')->orWhere('opens_at', '<=', now()))
            ->orderByDesc('opens_at')
            ->orderByDesc('id')
            ->first();
    }

    /**
     * Whether teachers may create, edit or submit in this round right now. After closes_at only a
     * teacher with a live extension may.
     */
    public function acceptsSubmissions(?Teacher $teacher = null): bool
    {
        if ($this->status !== 'open') {
            return false;
        }

        $now = now();

        if ($this->opens_at && $now->lt($this->opens_at)) {
            return false;
        }

        if ($this->closes_at && $now->gt($this->closes_at)) {
            return $teacher !== null && $this->extensions()
                ->where('teacher_id', $teacher->id)
                ->where('until', '>=', $now)
                ->exists();
        }

        return true;
    }

    /**
     * What a teacher needs to know about the window (dashboards, docs/admin.md §7.2 "ฝั่งครู").
     *
     * @return array{closesAt: ?string, reviewClosesAt: ?string, notice: ?string, state: string, accepting: bool, extensionUntil: ?string}
     */
    public function windowFor(?Teacher $teacher): array
    {
        $extension = $teacher ? $this->extensions()->where('teacher_id', $teacher->id)->where('until', '>=', now())->first() : null;

        return [
            'closesAt' => $this->closes_at?->toIso8601String(),
            'reviewClosesAt' => $this->review_closes_at?->toIso8601String(),
            'notice' => $this->notice,
            'state' => $this->state(),
            'accepting' => $this->acceptsSubmissions($teacher),
            'extensionUntil' => $extension?->until->toIso8601String(),
        ];
    }

    /**
     * Badge state: draft (not opened) · scheduled (opens later) · open · ended (past closes_at) · closed (by hand).
     */
    public function state(): string
    {
        return match (true) {
            $this->status === 'draft' => 'draft',
            $this->status === 'closed' => 'closed',
            $this->opens_at !== null && now()->lt($this->opens_at) => 'scheduled',
            $this->closes_at !== null && now()->gt($this->closes_at) => 'ended',
            default => 'open',
        };
    }

    /**
     * @return HasMany<EvaluationPeriodExtension, $this>
     */
    public function extensions(): HasMany
    {
        return $this->hasMany(EvaluationPeriodExtension::class, 'period_id');
    }

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * @return HasMany<TeacherEvaluation, $this>
     */
    public function teacherEvaluations(): HasMany
    {
        return $this->hasMany(TeacherEvaluation::class, 'period_id');
    }
}
