<?php

use App\Enums\DutyRole;
use App\Models\ActivityLog;
use App\Models\DutyAssignment;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use App\Models\WorkCategory;
use Database\Seeders\RoleSeeder;

beforeEach(fn () => $this->seed(RoleSeeder::class));

function dbAdmin(): User
{
    return User::factory()->create(['role_id' => Role::where('role_name', 'admin')->value('id')]);
}

function confirmed(): array
{
    return ['auth.password_confirmed_at' => time()];
}

test('tables outside the whitelist are 404', function () {
    $admin = dbAdmin();

    foreach (['password_reset_tokens', 'cache', 'job_batches', 'nope'] as $table) {
        $this->actingAs($admin)->get("/admin/database/{$table}")->assertNotFound();
    }

    $this->actingAs($admin)->get(route('admin.database.index'))->assertOk()
        ->assertInertia(fn ($p) => $p->component('admin/database/index')->where('tables', fn ($tables) => ! collect($tables)->contains('name', 'cache')));
});

test('secret columns never reach the page or the CSV', function () {
    $admin = dbAdmin();

    $this->actingAs($admin)->get(route('admin.database.table', 'users'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->where('columns', fn ($cols) => ! collect($cols)->pluck('name')->intersect(['password', 'remember_token', 'two_factor_secret'])->count()))
        ->assertDontSee($admin->password, false);

    $csv = $this->actingAs($admin)->get(route('admin.database.export', 'users'))->streamedContent();
    $header = str_getcsv(strtok(ltrim($csv, "\xEF\xBB\xBF"), "\n"));
    expect($header)->toContain('email')->not->toContain('password')->not->toContain('remember_token')
        ->and($csv)->not->toContain($admin->password);
});

test('writes need a password confirmation, are validated, and are logged', function () {
    $admin = dbAdmin();

    $this->actingAs($admin)->post(route('admin.database.rows.store', 'work_categories'), ['values' => ['code' => 'x', 'category_name' => 'กลุ่ม']])
        ->assertRedirect(route('password.confirm'));

    $this->actingAs($admin)->withSession(confirmed())
        ->post(route('admin.database.rows.store', 'work_categories'), ['values' => ['code' => 'club', 'category_name' => 'ชมรม', 'sort_order' => 'abc']])
        ->assertSessionHasErrors('sort_order');

    $this->actingAs($admin)->withSession(confirmed())
        ->post(route('admin.database.rows.store', 'work_categories'), ['values' => ['code' => 'club', 'category_name' => 'ชมรม', 'sort_order' => 9]])
        ->assertSessionHasNoErrors();
    $category = WorkCategory::where('code', 'club')->sole();

    $this->actingAs($admin)->withSession(confirmed())
        ->put(route('admin.database.rows.update', ['table' => 'work_categories', 'id' => $category->id]), ['values' => ['category_name' => 'ชมรมใหม่']])
        ->assertSessionHasNoErrors();

    expect($category->fresh()->category_name)->toBe('ชมรมใหม่')
        ->and(ActivityLog::whereIn('action', ['db.created', 'db.updated'])->count())->toBe(2)
        ->and(ActivityLog::where('action', 'db.updated')->sole()->properties['old']['category_name'])->toBe('ชมรม');
});

test('a password cannot be written through the browser, even when posted', function () {
    $admin = dbAdmin();
    $user = User::factory()->create();
    $hash = $user->password;

    $this->actingAs($admin)->withSession(confirmed())
        ->put(route('admin.database.rows.update', ['table' => 'users', 'id' => $user->id]), ['values' => ['password' => 'hacked', 'name' => 'ชื่อใหม่']])
        ->assertSessionHasNoErrors();

    expect($user->fresh()->password)->toBe($hash)->and($user->fresh()->name)->toBe('ชื่อใหม่');
});

test('activity_logs is read-only and core roles are protected', function () {
    $admin = dbAdmin();
    $log = ActivityLog::create(['action' => 'x', 'description' => 'x', 'created_at' => now()]);

    $this->actingAs($admin)->withSession(confirmed())
        ->put(route('admin.database.rows.update', ['table' => 'activity_logs', 'id' => $log->id]), ['values' => ['description' => 'y']])
        ->assertForbidden();
    $this->actingAs($admin)->withSession(confirmed())
        ->delete(route('admin.database.rows.destroy', ['table' => 'activity_logs', 'id' => $log->id]), ['confirm_id' => $log->id])
        ->assertForbidden();
    expect($log->fresh()->description)->toBe('x');

    $role = Role::where('role_name', 'admin')->sole();
    $this->actingAs($admin)->withSession(confirmed())
        ->delete(route('admin.database.rows.destroy', ['table' => 'roles', 'id' => $role->id]), ['confirm_id' => $role->id])
        ->assertSessionHasErrors('row');
});

test('deleting a row still referenced gives a Thai message', function () {
    $admin = dbAdmin();
    $category = WorkCategory::create(['code' => 'g1', 'category_name' => 'กลุ่ม 1', 'sort_order' => 1]);
    DutyAssignment::create([
        'teacher_id' => Teacher::factory()->create()->id, 'work_category_id' => $category->id, 'role' => DutyRole::Member,
        'role_title' => 'กรรมการ', 'academic_year' => '2569', 'order_no' => '1/2569', 'sort_order' => 1,
    ]);

    $this->actingAs($admin)->withSession(confirmed())
        ->delete(route('admin.database.rows.destroy', ['table' => 'work_categories', 'id' => $category->id]), ['confirm_id' => 999])
        ->assertSessionHasErrors('confirm_id');

    $this->actingAs($admin)->withSession(confirmed())
        ->delete(route('admin.database.rows.destroy', ['table' => 'work_categories', 'id' => $category->id]), ['confirm_id' => $category->id])
        ->assertSessionHasErrors(['row' => 'ไม่สามารถลบได้ — มีข้อมูลในตาราง duty_assignments 1 แถว อ้างอิงอยู่']);
    expect($category->fresh())->not->toBeNull();
});

test('tables marked warn need the acknowledgement', function () {
    $admin = dbAdmin();
    $teacher = Teacher::factory()->create();

    $this->actingAs($admin)->withSession(confirmed())
        ->post(route('admin.database.rows.store', 'sar_forms'), ['values' => []])
        ->assertSessionHasErrors();

    $this->actingAs($admin)->get(route('admin.database.table', 'teacher_evaluations'))->assertOk()
        ->assertInertia(fn ($p) => $p->where('table.warn', true));
    expect($teacher)->not->toBeNull();
});

test('the backup is a ZIP of CSVs without passwords', function () {
    $admin = dbAdmin();

    $response = $this->actingAs($admin)->withSession(confirmed())->get(route('admin.backup.download'));
    $response->assertOk()->assertDownload();

    $zip = new ZipArchive;
    $zip->open($response->baseResponse->getFile()->getPathname());
    expect($zip->locateName('users.csv'))->not->toBeFalse()
        ->and($zip->locateName('manifest.json'))->not->toBeFalse()
        ->and($zip->locateName('sessions.csv'))->toBeFalse()
        ->and($zip->getFromName('users.csv'))->not->toContain($admin->password);
    $zip->close();
});
