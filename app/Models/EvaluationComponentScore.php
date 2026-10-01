<?php

namespace App\Models;

use App\Services\EvaluationCompleteness;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'teacher_eval_id', 'component_no', 'component_name', 'full_score', 'details',
    'self_score', 'self_raw_score', 'self_evidence_url',
    'supervisor_score', 'supervisor_raw_score', 'supervisor_remark',
])]
class EvaluationComponentScore extends Model
{
    /**
     * Default components: 1 = การสอน (80), 2 = การมีส่วนร่วม (10), 3 = วินัย (10).
     *
     * @var array<int, array{name: string, full_score: int}>
     */
    public const COMPONENTS = [
        1 => ['name' => 'การสอน', 'full_score' => 80],
        2 => ['name' => 'การมีส่วนร่วม', 'full_score' => 10],
        3 => ['name' => 'วินัย', 'full_score' => 10],
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'component_no' => 'integer',
            'full_score' => 'decimal:2',
            'details' => 'array',
            'self_raw_score' => 'decimal:2',
            'supervisor_raw_score' => 'decimal:2',
            'self_score' => 'decimal:2',
            'supervisor_score' => 'decimal:2',
        ];
    }

    /**
     * Every self-assessed item of this component has a level and all required evidence.
     */
    public function isSelfComplete(): bool
    {
        return app(EvaluationCompleteness::class)->componentErrors($this) === [];
    }

    /**
     * @return BelongsTo<TeacherEvaluation, $this>
     */
    public function teacherEvaluation(): BelongsTo
    {
        return $this->belongsTo(TeacherEvaluation::class, 'teacher_eval_id');
    }
}
