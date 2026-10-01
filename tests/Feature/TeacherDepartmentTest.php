<?php

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RoleSeeder;

beforeEach(fn () => $this->seed(RoleSeeder::class));

function deptTeacher(array $attributes = []): Teacher
{
    $user = User::factory()->create(['role_id' => Role::where('role_name', 'teacher')->value('id')]);

    return Teacher::factory()->create(['user_id' => $user->id, ...$attributes]);
}

test('a teacher sees their own กลุ่มสาระ: head first, members, themselves marked', function () {
    $head = deptTeacher(['department' => 'คณิตศาสตร์', 'is_department_head' => true, 'first_name' => 'หัวหน้า']);
    $me = deptTeacher(['department' => 'คณิตศาสตร์', 'first_name' => 'ฉัน']);
    deptTeacher(['department' => 'คณิตศาสตร์', 'first_name' => 'เพื่อน']);
    deptTeacher(['department' => 'ภาษาไทย']);
    $inactive = deptTeacher(['department' => 'คณิตศาสตร์']);
    $inactive->user->update(['is_active' => false]);

    $this->actingAs($me->user)->get(route('teacher.department'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('teacher/department')
            ->where('department', 'คณิตศาสตร์')
            ->where('head.id', $head->id)
            ->has('members', 2)
            ->where('members', fn ($members) => collect($members)->contains(fn ($m) => $m['id'] === $me->id && $m['isMe']))
            ->where('departments', fn ($d) => collect($d)->firstWhere('name', 'คณิตศาสตร์')['count'] === 3
                && collect($d)->firstWhere('name', 'คณิตศาสตร์')['isMine'] === true));
});

test('a teacher without a กลุ่มสาระ gets an empty chart, and other roles cannot open the page', function () {
    $me = deptTeacher(['department' => null]);

    $this->actingAs($me->user)->get(route('teacher.department'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->where('department', null)->has('members', 0));

    $admin = User::factory()->create(['role_id' => Role::where('role_name', 'admin')->value('id')]);
    $this->actingAs($admin)->get(route('teacher.department'))->assertRedirect(route('dashboard'));
});
