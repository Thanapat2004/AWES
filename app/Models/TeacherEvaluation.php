<?php

namespace App\Models;

use App\Enums\EvaluationStatus;
use Database\Factories\TeacherEvaluationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'teacher_id', 'period_id', 'evaluated_by', 'form_key', 'position_at_eval', 'salary',
    'school_name', 'subjects_taught', 'grade_levels_taught', 'teaching_hours_per_week',
    'sick_leave_times', 'sick_leave_days', 'personal_leave_times', 'personal_leave_days',
    'other_leave_times', 'other_leave_days', 'other_leave_type', 'late_count', 'status',
    'submitted_at', 'reviewed_at', 'returned_reason',
])]
class TeacherEvaluation extends Model
{
    /** @use HasFactory<TeacherEvaluationFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'salary' => 'decimal:2',
            'status' => EvaluationStatus::class,
            'teaching_hours_per_week' => 'decimal:1',
            'sick_leave_days' => 'decimal:1',
            'personal_leave_days' => 'decimal:1',
            'other_leave_days' => 'decimal:1',
            'sick_leave_times' => 'integer',
            'personal_leave_times' => 'integer',
            'other_leave_times' => 'integer',
            'late_count' => 'integer',
            'submitted_at' => 'datetime',
            'reviewed_at' => 'datetime',
        ];
    }

    /**
     * Definition of the form this evaluation was created with (config/evaluation_forms.php).
     *
     * @return array<string, mixed>
     */
    public function form(): array
    {
        return config("evaluation_forms.forms.{$this->form_key}")
            ?? config('evaluation_forms.forms.'.config('evaluation_forms.default'));
    }

    public function isEditable(): bool
    {
        return in_array($this->status, [EvaluationStatus::Draft, EvaluationStatus::Returned], true);
    }

    public function component(int $componentNo): ?EvaluationComponentScore
    {
        return $this->componentScores->firstWhere('component_no', $componentNo);
    }

    /**
     * @return BelongsTo<Teacher, $this>
     */
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    /**
     * @return BelongsTo<EvaluationPeriod, $this>
     */
    public function period(): BelongsTo
    {
        return $this->belongsTo(EvaluationPeriod::class, 'period_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function evaluator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'evaluated_by');
    }

    /**
     * @return HasMany<EvaluationComponentScore, $this>
     */
    public function componentScores(): HasMany
    {
        return $this->hasMany(EvaluationComponentScore::class, 'teacher_eval_id')->orderBy('component_no');
    }

    /**
     * @return HasOne<EvaluationResult, $this>
     */
    public function result(): HasOne
    {
        return $this->hasOne(EvaluationResult::class, 'teacher_eval_id');
    }
}
