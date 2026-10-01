<?php

use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Fortify\Features;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited', function () {
    $user = User::factory()->create();

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    // blocked attempts go back to the form with a Thai message and are logged (docs/admin.md §10)
    $response->assertSessionHasErrors('email');
    $this->assertGuest();
    expect(ActivityLog::where('action', 'auth.lockout')->exists())->toBeTrue();
});

test('admin can clear the login lock of a user', function () {
    $user = User::factory()->create(['username' => 'somsri']);
    $admin = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'admin'])->id]);
    RateLimiter::increment(md5('login'.implode('|', ['somsri', '127.0.0.1'])), amount: 5);

    $this->actingAs($admin)->post(route('admin.users.unlock', $user))->assertSessionHasNoErrors();
    auth()->logout();

    $this->post(route('login.store'), ['email' => 'somsri', 'password' => 'password']);
    $this->assertAuthenticatedAs($user);
});
