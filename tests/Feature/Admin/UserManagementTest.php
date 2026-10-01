<?php

use App\Enums\EvaluationStatus;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->seed(RoleSeeder::class);
    Storage::fake('public');
    Storage::fake('local');
});

function roleId(string $role): int
{
    return Role::where('role_name', $role)->value('id');
}

function adminUser(): User
{
    return User::factory()->create(['role_id' => roleId('admin'), 'is_active' => true, 'must_change_password' => false]);
}

/** @return array<string, mixed> */
function teacherPayload(array $overrides = [], array $teacher = []): array
{
    return [
        'username' => 'somchai',
        'email' => 'somchai@phanphit.ac.th',
        'role_id' => roleId('teacher'),
        'is_active' => true,
        'must_change_password' => true,
        'teacher' => [
            'prefix' => 'นาย', 'first_name' => 'สมชาย', 'last_name' => 'ใจดี', 'position' => 'ครู',
            'academic_rank' => 'คศ.2', 'academic_standing' => 'ชำนาญการ', 'department' => 'คณิตศาสตร์',
            'is_department_head' => false, ...$teacher,
        ],
        ...$overrides,
    ];
}

test('teachers and supervisors cannot open any admin user page', function () {
    foreach (['teacher', 'supervisor'] as $role) {
        $user = User::factory()->create(['role_id' => roleId($role)]);

        foreach ([route('admin.users.index'), route('admin.users.create'), route('admin.users.show', $user), route('admin.users.import.show')] as $url) {
            $this->actingAs($user)->get($url)->assertRedirect(route('dashboard'));
        }

        $this->actingAs($user)->post(route('admin.users.store'), teacherPayload())->assertRedirect(route('dashboard'));
    }

    expect(User::where('username', 'somchai')->exists())->toBeFalse();
});

test('admin lists, filters and searches users', function () {
    $admin = adminUser();
    Teacher::factory()->create(['first_name' => 'มานี', 'department' => 'ภาษาไทย']);
    Teacher::factory()->create(['first_name' => 'ปิติ', 'department' => 'คณิตศาสตร์']);

    $this->actingAs($admin)->get(route('admin.users.index', ['search' => 'มานี']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('admin/users/index')->has('users.data', 1));

    $this->actingAs($admin)->get(route('admin.users.index', ['department' => 'คณิตศาสตร์']))
        ->assertInertia(fn ($page) => $page->has('users.data', 1)->where('users.data.0.department', 'คณิตศาสตร์'));

    $this->actingAs($admin)->get(route('admin.users.index', ['role' => 'admin']))
        ->assertInertia(fn ($page) => $page->has('users.data', 1));
});

test('admin creates a teacher with the default password and a forced change', function () {
    $admin = adminUser();

    $this->actingAs($admin)->post(route('admin.users.store'), teacherPayload())->assertRedirect();

    $user = User::where('username', 'somchai')->sole();
    expect($user->name)->toBe('นายสมชาย ใจดี')
        ->and($user->must_change_password)->toBeTrue()
        ->and(Hash::check(config('seeding.default_password'), $user->password))->toBeTrue()
        ->and($user->teacher->department)->toBe('คณิตศาสตร์')
        ->and(ActivityLog::where('action', 'user.created')->where('subject_id', $user->id)->exists())->toBeTrue();
});

test('validation: duplicate username and an email outside the school domain', function () {
    $admin = adminUser();
    User::factory()->create(['username' => 'somchai']);

    $this->actingAs($admin)
        ->post(route('admin.users.store'), teacherPayload(['email' => 'somchai@gmail.com']))
        ->assertSessionHasErrors(['username', 'email']);

    // admin accounts may use any domain
    $this->actingAs($admin)
        ->post(route('admin.users.store'), ['username' => 'it', 'email' => 'it@example.com', 'name' => 'ฝ่ายไอที', 'role_id' => roleId('admin'), 'is_active' => true])
        ->assertSessionHasNoErrors();
});

test('a department has one head — taking it needs a confirmation', function () {
    $admin = adminUser();
    $head = Teacher::factory()->create(['department' => 'คณิตศาสตร์', 'is_department_head' => true]);

    $this->actingAs($admin)
        ->post(route('admin.users.store'), teacherPayload(teacher: ['is_department_head' => true]))
        ->assertSessionHasErrors('confirm_head_transfer');
    expect(User::where('username', 'somchai')->exists())->toBeFalse();

    $this->actingAs($admin)
        ->post(route('admin.users.store'), teacherPayload(['confirm_head_transfer' => true], ['is_department_head' => true]))
        ->assertSessionHasNoErrors();

    expect($head->fresh()->is_department_head)->toBeFalse()
        ->and(User::where('username', 'somchai')->sole()->teacher->is_department_head)->toBeTrue();
});

test('admin edits a user and uploads an avatar cropped to 160×160 WebP', function () {
    $admin = adminUser();
    $teacher = Teacher::factory()->create();

    $this->actingAs($admin)->put(route('admin.users.update', $teacher->user), teacherPayload(
        ['username' => 'newname', 'email' => 'newname@phanphit.ac.th', 'avatar' => UploadedFile::fake()->image('me.jpg', 600, 400)],
    ))->assertSessionHasNoErrors();

    $teacher->refresh();
    expect($teacher->user->username)->toBe('newname')
        ->and($teacher->avatar_url)->toStartWith('avatars/')->toEndWith('.webp');
    Storage::disk('public')->assertExists($teacher->avatar_url);
    expect(getimagesizefromstring(Storage::disk('public')->get($teacher->avatar_url))[0])->toBe(160);
});

test('a user with evaluations cannot be deleted', function () {
    $admin = adminUser();
    $evaluation = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Draft]);
    $user = $evaluation->teacher->user;

    $this->actingAs($admin)->delete(route('admin.users.destroy', $user))->assertSessionHasErrors('user');
    expect($user->fresh())->not->toBeNull();

    $free = Teacher::factory()->create();
    $this->actingAs($admin)->delete(route('admin.users.destroy', $free->user))->assertRedirect(route('admin.users.index'));
    expect(User::find($free->user_id))->toBeNull()->and(Teacher::find($free->id))->toBeNull();
});

test('admin cannot delete, deactivate or demote themselves or the last admin', function () {
    $admin = adminUser();

    $this->actingAs($admin)->delete(route('admin.users.destroy', $admin))->assertSessionHasErrors('user');
    $this->actingAs($admin)->post(route('admin.users.toggle-active', $admin))->assertSessionHasErrors('user');
    $this->actingAs($admin)->put(route('admin.users.update', $admin), [
        'username' => $admin->username, 'email' => $admin->email, 'name' => $admin->name,
        'role_id' => roleId('teacher'), 'is_active' => true,
    ])->assertSessionHasErrors();
    expect($admin->fresh()->isAdmin())->toBeTrue()->and($admin->fresh()->is_active)->toBeTrue();

    // a second, inactive admin does not count
    $other = User::factory()->create(['role_id' => roleId('admin'), 'is_active' => false]);
    $third = adminUser();
    $this->actingAs($third)->post(route('admin.users.toggle-active', $admin))->assertSessionHasNoErrors();
    expect($admin->fresh()->is_active)->toBeFalse();
    $this->actingAs($admin->fresh()->forceFill(['is_active' => true]))->delete(route('admin.users.destroy', $third))
        ->assertSessionHasErrors('user');
    expect($other->fresh())->not->toBeNull();
});

test('reset password goes back to the default, forces a change and signs the user out', function () {
    $admin = adminUser();
    $teacher = Teacher::factory()->create();
    $user = $teacher->user;
    $user->forceFill(['password' => Hash::make('Own-Pass-123'), 'must_change_password' => false])->save();
    DB::table('sessions')->insert(['id' => 'abc', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()]);

    $this->actingAs($admin)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.users.reset-password', $user))
        ->assertSessionHasNoErrors();

    $user->refresh();
    expect(Hash::check(config('seeding.default_password'), $user->password))->toBeTrue()
        ->and($user->must_change_password)->toBeTrue()
        ->and(DB::table('sessions')->where('user_id', $user->id)->count())->toBe(0);
});

test('reset password and impersonation need a recent password confirmation', function () {
    $admin = adminUser();
    $user = Teacher::factory()->create()->user;

    $this->actingAs($admin)->post(route('admin.users.reset-password', $user))->assertRedirect(route('password.confirm'));
    $this->actingAs($admin)->post(route('admin.users.impersonate', $user))->assertRedirect(route('password.confirm'));
});

test('impersonation: never an admin, blocks submitting and changing the password, and leaves back to the admin', function () {
    $admin = adminUser();
    $otherAdmin = adminUser();
    $teacher = Teacher::factory()->create();

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.users.impersonate', $otherAdmin))
        ->assertSessionHasErrors('user');

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.users.impersonate', $teacher->user))
        ->assertRedirect(route('dashboard'));
    $this->assertAuthenticatedAs($teacher->user);

    $this->put(route('user-password.update'), ['current_password' => 'password', 'password' => 'X-new-pass-99', 'password_confirmation' => 'X-new-pass-99']);
    expect(Hash::check('password', $teacher->user->fresh()->password))->toBeTrue();

    $this->post(route('admin.impersonate.leave'))->assertRedirect(route('admin.users.show', $teacher->user));
    $this->assertAuthenticatedAs($admin);

    expect(ActivityLog::whereIn('action', ['user.impersonate_started', 'user.impersonate_ended'])->count())->toBe(2);
});

test('leaving impersonation without an admin in the session is refused', function () {
    $this->actingAs(Teacher::factory()->create()->user)->post(route('admin.impersonate.leave'))->assertForbidden();
});

test('CSV import previews rows, then creates and updates in one go without touching existing passwords', function () {
    $admin = adminUser();
    $existing = Teacher::factory()->create()->user;
    $existing->forceFill(['email' => 'malee@phanphit.ac.th', 'password' => Hash::make('Keep-Me-123')])->save();

    $csv = "\xEF\xBB\xBF".implode("\n", [
        'prefix,first_name,last_name,position,academic_rank,academic_standing,department,email',
        'นาง,มาลี,เจริญสุข,ครู,คศ.3,ชำนาญการพิเศษ,ภาษาไทย,malee@phanphit.ac.th',
        'นาย,ใหม่,ใจดี,ครูผู้ช่วย,,,คณิตศาสตร์,mai@phanphit.ac.th',
        'นาย,ผิด,อีเมล,ครู,,,คณิตศาสตร์,wrong@gmail.com',
    ]);

    $this->actingAs($admin)->post(route('admin.users.import.preview'), [
        'file' => UploadedFile::fake()->createWithContent('teachers.csv', $csv),
    ])->assertRedirect(route('admin.users.import.show'));

    $this->actingAs($admin)->get(route('admin.users.import.show'))
        ->assertInertia(fn ($page) => $page
            ->where('preview.rows.0.action', 'update')
            ->where('preview.rows.1.action', 'create')
            ->where('preview.rows.2.action', 'error')
            ->where('preview.rows.2.line', 4));

    $this->actingAs($admin)->post(route('admin.users.import.store'))->assertRedirect(route('admin.users.index'));

    expect(Hash::check('Keep-Me-123', $existing->fresh()->password))->toBeTrue()
        ->and($existing->fresh()->teacher->first_name)->toBe('มาลี')
        ->and(User::where('username', 'mai')->sole()->must_change_password)->toBeTrue()
        ->and(User::where('email', 'wrong@gmail.com')->exists())->toBeFalse();
});

test('the user CSV export has a BOM and no passwords', function () {
    $admin = adminUser();

    $response = $this->actingAs($admin)->get(route('admin.users.export'));
    $content = $response->streamedContent();

    expect($content)->toStartWith("\xEF\xBB\xBF")
        ->toContain($admin->username)
        ->not->toContain('password,')
        ->not->toContain($admin->password);
});
