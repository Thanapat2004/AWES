<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SarVisualElement extends Model
{
    protected $fillable = [
        'sar_submission_id',
        'page_number',
        'type',
        'content',
        'style',
        'z_index',
    ];

    protected $casts = [
        'content' => 'array',
        'style' => 'array',
    ];

    public function sarSubmission(): BelongsTo
    {
        return $this->belongsTo(SarSubmission::class);
    }
}