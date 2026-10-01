<?php

use App\Models\ActivityLog;
use App\Models\User;
use App\Support\ActivityLogger;

test('a failed sign-in is logged with the typed name but never the password', function () {
    User::factory()->create(['username' => 'somsri']);

    $this->post(route('login.store'), ['email' => 'SomSri', 'password' => 'wrong-Secret-9']);

    $log = ActivityLog::where('action', 'auth.failed')->sole();

    expect($log->properties)->toBe(['login' => 'somsri'])
        ->and(json_encode($log->getAttributes()))->not->toContain('wrong-Secret-9')
        ->and($log->ip)->not->toBeNull()
        // with authenticateUsing, Fortify's Failed event carries no user — the typed name is what identifies it
        ->and($log->user_id)->toBeNull();
});

test('signing in and out is logged against the user', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
    $this->post(route('logout'));

    expect(ActivityLog::where('user_id', $user->id)->pluck('action')->all())->toBe(['auth.login', 'auth.logout']);
});

test('the logger strips secrets at any depth', function () {
    $log = ActivityLogger::log('user.updated', null, 'แก้ไขผู้ใช้', ['name' => 'ก', 'password' => 'x'], [
        'name' => 'ข', 'remember_token' => 'y', 'nested' => ['two_factor_secret' => 'z', 'ok' => 1],
    ]);

    expect($log->properties)->toBe([
        'old' => ['name' => 'ก'],
        'new' => ['name' => 'ข', 'nested' => ['ok' => 1]],
    ]);
});

test('activity logs cannot be updated', function () {
    $log = ActivityLogger::log('system.cache_cleared', null, 'ล้าง cache');

    expect(fn () => $log->update(['description' => 'แก้']))->toThrow(LogicException::class);
});
