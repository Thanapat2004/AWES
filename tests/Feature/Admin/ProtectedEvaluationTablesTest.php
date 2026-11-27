<?php

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;

beforeEach(fn () => $this->seed(RoleSeeder::class));

test('generic database browser cannot create, update, or delete evaluation results', function () {
    $admin = User::factory()->create([
        'role_id' => Role::where('role_name', 'admin')->value('id'),
    ]);
    $tables = ['teacher_evaluations', 'evaluation_component_scores', 'evaluation_results'];

    foreach ($tables as $table) {
        $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
            ->postJson(route('admin.database.rows.store', $table), ['values' => ['status' => 'reviewed'], 'acknowledge' => true])
            ->assertForbidden();

        $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
            ->put(route('admin.database.rows.update', ['table' => $table, 'id' => 1]), ['values' => ['status' => 'reviewed']])
            ->assertForbidden();

        $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.database.rows.destroy', ['table' => $table, 'id' => 1]), ['confirm_id' => 1])
            ->assertForbidden();
    }
});
