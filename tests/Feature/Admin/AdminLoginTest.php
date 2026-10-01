<?php

use App\Models\Role;
use App\Models\User;
use Database\Seeders\AdminSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;

beforeEach(fn () => $this->seed([RoleSeeder::class, AdminSeeder::class]));

function seededAdmin(): User
{
    return User::where('username', config('seeding.admin_username'))->firstOrFail();
}

test('the seeded admin must change the password, and seeding again keeps the password', function () {
    $admin = seededAdmin();

    expect($admin->isAdmin())->toBeTrue()
        ->and($admin->must_change_password)->toBeTrue()
        ->and($admin->teacher)->toBeNull()
        ->and(Hash::check(config('seeding.admin_password'), $admin->password))->toBeTrue();

    $admin->forceFill(['password' => Hash::make('changed-Pass1'), 'must_change_password' => false])->save();
    $this->seed(AdminSeeder::class);

    expect(Hash::check('changed-Pass1', $admin->fresh()->password))->toBeTrue()
        ->and($admin->fresh()->must_change_password)->toBeFalse();
});

test('admin signs in with the username and lands on the admin dashboard', function () {
    $this->post(route('login.store'), ['email' => 'ADMIN ', 'password' => config('seeding.admin_password')]);

    $this->assertAuthenticatedAs(seededAdmin());
    $admin = seededAdmin();
    $admin->forceFill(['must_change_password' => false])->save();
    $this->actingAs($admin)->get(route('dashboard'))->assertRedirect(route('admin.dashboard'));
    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('admin/dashboard'));
});

test('users can still sign in with their email', function () {
    $this->post(route('login.store'), ['email' => config('seeding.admin_email'), 'password' => config('seeding.admin_password')]);

    $this->assertAuthenticatedAs(seededAdmin());
});

test('an inactive account cannot sign in and is told it is disabled — but only with the right password', function () {
    seededAdmin()->update(['is_active' => false]);

    $this->post(route('login.store'), ['email' => 'admin', 'password' => config('seeding.admin_password')])
        ->assertSessionHasErrors(['email' => 'บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ']);
    $this->assertGuest();

    // a wrong password never reveals that the account exists
    $this->post(route('login.store'), ['email' => 'admin', 'password' => 'wrong-Pass-1'])
        ->assertSessionHasErrors(['email' => trans('auth.failed')]);
    $this->assertGuest();
});

test('submitting the login form while signed in as admin does not keep the admin session', function () {
    $admin = seededAdmin();
    $admin->forceFill(['must_change_password' => false])->save();

    $this->actingAs($admin)
        ->post(route('login.store'), ['email' => 'sajj', 'password' => 'anything'])
        ->assertSessionHasErrors('email');
    $this->assertGuest();
    $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
});

test('an admin on the seeded password is sent to change it first', function () {
    $admin = seededAdmin();

    $this->actingAs($admin)->get(route('admin.dashboard'))->assertRedirect(route('teacher.password.edit'));
    $this->actingAs($admin)->get(route('supervisor.dashboard'))->assertRedirect(route('teacher.password.edit'));
    $this->actingAs($admin)->get(route('teacher.password.edit'))->assertOk();

    $this->actingAs($admin)->put(route('user-password.update'), [
        'current_password' => config('seeding.admin_password'),
        'password' => 'New-Strong-Pass1',
        'password_confirmation' => 'New-Strong-Pass1',
    ])->assertSessionHasNoErrors();

    expect($admin->fresh()->must_change_password)->toBeFalse();
    $this->actingAs($admin->fresh())->get(route('admin.dashboard'))->assertOk();
});

test('teachers and supervisors on the default password are not blocked', function () {
    $teacher = User::factory()->create([
        'role_id' => Role::where('role_name', 'teacher')->value('id'),
        'must_change_password' => true,
    ]);

    $this->actingAs($teacher)->get(route('teacher.password.edit'))->assertOk();
    $this->actingAs($teacher)->get(route('dashboard'))->assertRedirect(route('teacher.dashboard'));
});

test('other roles and guests cannot open the admin area', function () {
    foreach (['teacher', 'supervisor'] as $role) {
        $user = User::factory()->create(['role_id' => Role::where('role_name', $role)->value('id')]);
        $this->actingAs($user)->get(route('admin.dashboard'))->assertRedirect(route('dashboard'));
    }

    auth()->logout();
    $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
});
