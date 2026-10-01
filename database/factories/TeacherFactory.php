<?php

namespace Database\Factories;

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * A teacher with a verified user account in the "teacher" role.
 *
 * @extends Factory<Teacher>
 */
class TeacherFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => fn () => User::factory()->create([
                'role_id' => Role::firstOrCreate(['role_name' => 'teacher'])->id,
            ])->id,
            'prefix' => 'นาย',
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'position' => 'ครู',
            'academic_rank' => 'คศ.3',
            'academic_standing' => 'ชำนาญการพิเศษ',
            'department' => 'เทคโนโลยี',
        ];
    }
}
