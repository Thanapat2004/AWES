<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'teacher_eval_id', 'total_self_score', 'total_supervisor_score', 'result_level',
    'supervisor_comment', 'self_signed_date', 'supervisor_signed_date',
    'acknowledged', 'acknowledged_date', 'witness_name',
])]
class EvaluationResult extends Model
{
    /**
     * @var list<string>
     */
    public const RESULT_LEVELS = ['ดีเด่น', 'ดีมาก', 'ดี', 'พอใช้', 'ปรับปรุง'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_self_score' => 'decimal:2',
            'total_supervisor_score' => 'decimal:2',
            'self_signed_date' => 'date',
            'supervisor_signed_date' => 'date',
            'acknowledged' => 'boolean',
            'acknowledged_date' => 'date',
        ];
    }

    /**
     * @return BelongsTo<TeacherEvaluation, $this>
     */
    public function teacherEvaluation(): BelongsTo
    {
        return $this->belongsTo(TeacherEvaluation::class, 'teacher_eval_id');
    }
}
