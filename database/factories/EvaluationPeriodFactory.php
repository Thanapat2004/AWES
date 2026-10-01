<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use App\Models\EvaluationPeriod;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EvaluationPeriod>
 */
class EvaluationPeriodFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'academic_year_id' => AcademicYear::factory(),
            'period_name' => 'ครั้งที่ 1',
            'start_date' => today()->subMonth(),
            'end_date' => today()->addMonth(),
            'status' => 'open',
            'opens_at' => now()->subMonth(),
            'closes_at' => now()->addMonth(),
        ];
    }

    /** Created but not opened by an admin yet */
    public function draft(): static
    {
        return $this->state(['status' => 'draft']);
    }

    /** Past closes_at */
    public function ended(): static
    {
        return $this->state(['closes_at' => now()->subMinute()]);
    }

    /**
     * Open today in the current academic year.
     */
    public function open(): static
    {
        return $this->state(['academic_year_id' => AcademicYear::factory()->current()]);
    }
}
