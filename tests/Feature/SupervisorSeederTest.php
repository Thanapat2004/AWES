<?php

use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SupervisorSeeder;
use Illuminate\Support\Facades\Hash;

test('it seeds the 5 supervisors with the default password and can run again safely', function () {
    $this->seed([RoleSeeder::class, SupervisorSeeder::class]);

    $director = User::where('email', config('seeding.director_email'))->firstOrFail();
    expect(User::whereRelation('role', 'role_name', 'supervisor')->count())->toBe(5)
        ->and(Hash::check(config('seeding.default_password'), $director->password))->toBeTrue()
        ->and($director->must_change_password)->toBeTrue()
        ->and($director->teacher->position)->toBe('ผู้อำนวยการ')
        ->and($director->teacher->department)->toBe('ฝ่ายบริหาร');

    $director->forceFill(['password' => Hash::make('changed')])->save();
    $this->seed(SupervisorSeeder::class);

    expect(User::whereRelation('role', 'role_name', 'supervisor')->count())->toBe(5)
        ->and(Teacher::where('department', 'ฝ่ายบริหาร')->count())->toBe(5)
        ->and(Hash::check('changed', $director->fresh()->password))->toBeTrue();
});
