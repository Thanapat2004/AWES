<?php

namespace Database\Factories;

use App\Enums\EvaluationStatus;
use App\Models\EvaluationComponentScore;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TeacherEvaluation>
 */
class TeacherEvaluationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'teacher_id' => Teacher::factory(),
            'period_id' => EvaluationPeriod::factory()->open(),
            'form_key' => 'kso3-2568',
            'status' => EvaluationStatus::Draft,
        ];
    }

    /**
     * Create the 3 component rows like EvaluationController::store().
     */
    public function configure(): static
    {
        return $this->afterCreating(function (TeacherEvaluation $evaluation) {
            foreach (EvaluationComponentScore::COMPONENTS as $no => $component) {
                $evaluation->componentScores()->create([
                    'component_no' => $no,
                    'component_name' => $component['name'],
                    'full_score' => $component['full_score'],
                ]);
            }
        });
    }
}
