<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'academic_year_id',
    'form_title',
    'description',
    'layout_key',
    'theme_config',
    'is_active',
    'is_default',
    'template_file_url',
    'submission_deadline',
])]
class SarForm extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'theme_config' => 'array',
            'is_active' => 'boolean',
            'is_default' => 'boolean',
            'submission_deadline' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * @return HasMany<SarSubmission, $this>
     */
    public function submissions(): HasMany
    {
        return $this->hasMany(SarSubmission::class, 'form_id');
    }

    /**
     * ค่าเริ่มต้นของ theme_config หากไม่ได้กำหนดไว้
     *
     * @return array<string, string>
     */
    public static function defaultTheme(): array
    {
        return [
            'primary' => '#5b21b6',
            'pill' => '#f97316',
            'pill_text' => '#ffffff',
            'sec1_bg' => '#fce7d2',
            'sec2_bg' => '#d8c2e8',
            'sec3_bg' => '#fde68a',
            'sec4_bg' => '#d8c2e8',
            'sec5_bg' => '#e5e7eb',
            'sec6_bg' => '#fde68a',
            'footer_credit' => 'จัดทำโดย งานประกันคุณภาพการศึกษา',
        ];
    }
}
