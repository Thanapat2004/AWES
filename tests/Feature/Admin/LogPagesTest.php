<?php

use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;

function logAdmin(): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'admin'])->id]);
}

test('server log files and the system status page are not part of the app (they are checked in Plesk)', function () {
    $admin = logAdmin();

    foreach (['/admin/logs/files', '/admin/logs/files/laravel.log', '/admin/logs/files/laravel.log/download', '/admin/system'] as $url) {
        $this->actingAs($admin)->get($url)->assertNotFound();
    }

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->post('/admin/system/maintenance-on')
        ->assertNotFound();
});

test('activity and auth pages render with filters, and old rows are pruned', function () {
    $admin = logAdmin();
    ActivityLog::create(['action' => 'user.created', 'description' => 'สร้างผู้ใช้ ก', 'properties' => ['new' => ['name' => 'ก']], 'user_id' => $admin->id, 'created_at' => now()]);
    ActivityLog::create(['action' => 'auth.failed', 'description' => 'x', 'properties' => ['login' => 'somsri'], 'created_at' => now()]);
    ActivityLog::create(['action' => 'user.updated', 'description' => 'เก่ามาก', 'created_at' => now()->subDays(400)]);

    $this->actingAs($admin)->get(route('admin.logs.activity', ['group' => 'user']))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('admin/logs/activity')->has('logs.data', 1)->where('logs.data.0.diff.0.new', 'ก'));
    expect(ActivityLog::where('description', 'เก่ามาก')->exists())->toBeFalse();

    // sign-ins live on the same page: the chart + the "auth" group (the old URL redirects there)
    $this->actingAs($admin)->get(route('admin.logs.auth'))->assertRedirect(route('admin.logs.activity', ['group' => 'auth']));
    $somsri = User::factory()->create(['username' => 'somsri']);
    $this->actingAs($admin)->get(route('admin.logs.activity', ['group' => 'auth']))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('admin/logs/activity')
            ->has('daily', 14)
            ->where('logs.data.0.login', 'somsri')
            ->where('logs.data.0.accountId', $somsri->id)
            ->where('logs.data.0.unlockable', true));

    $csv = $this->actingAs($admin)->get(route('admin.logs.activity.export'))->streamedContent();
    expect($csv)->toStartWith("\xEF\xBB\xBF")->toContain('user.created');
});

test('supervisors cannot read logs', function () {
    $supervisor = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'supervisor'])->id]);

    $this->actingAs($supervisor)->get(route('admin.logs.activity'))->assertRedirect(route('dashboard'));
});
