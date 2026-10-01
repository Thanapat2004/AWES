<?php

namespace Database\Factories;

use App\Models\AcademicYear;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AcademicYear>
 */
class AcademicYearFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'year_name' => (string) fake()->unique()->numberBetween(2560, 2600),
            'semester' => 1,
            'is_current' => false,
            'achievement_target_percent' => 68,
        ];
    }

    public function current(): static
    {
        return $this->state(['is_current' => true]);
    }
}
