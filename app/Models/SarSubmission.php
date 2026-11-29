<?php

namespace App\Models;

use App\Enums\SarStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'form_id', 'teacher_id', 'evaluated_by', 'file_url', 'data', 'status',
    'score', 'feedback', 'submitted_at', 'use_visual_editor', 'visual_config',
])]
class SarSubmission extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'data' => 'array',
            'visual_config' => 'array',
            'use_visual_editor' => 'boolean',
            'score' => 'decimal:2',
            'status' => SarStatus::class,
            'submitted_at' => 'datetime',
        ];
    }

    /**
     * @return \Illuminate\Database\Eloquent\Relations\HasMany<SarVisualElement, $this>
     */
    public function visualElements(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(SarVisualElement::class);
    }

    /**
     * @return BelongsTo<SarForm, $this>
     */
    public function form(): BelongsTo
    {
        return $this->belongsTo(SarForm::class, 'form_id');
    }

    /**
     * @return BelongsTo<Teacher, $this>
     */
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function evaluator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'evaluated_by');
    }
}
