<?php

namespace App\Models;

use Database\Factories\AcademicYearFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['year_name', 'semester', 'is_current', 'achievement_target_percent'])]
class AcademicYear extends Model
{
    /** @use HasFactory<AcademicYearFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'semester' => 'integer',
            'is_current' => 'boolean',
            'achievement_target_percent' => 'decimal:2',
        ];
    }

    /**
     * @return HasMany<EvaluationPeriod, $this>
     */
    public function evaluationPeriods(): HasMany
    {
        return $this->hasMany(EvaluationPeriod::class);
    }

    /**
     * @return HasMany<SarForm, $this>
     */
    public function sarForms(): HasMany
    {
        return $this->hasMany(SarForm::class);
    }
}
