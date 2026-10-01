<?php

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;

beforeEach(fn () => $this->seed(RoleSeeder::class));

function manualUser(string $role): User
{
    return User::factory()->create(['role_id' => Role::where('role_name', $role)->value('id')]);
}

test('each role reads the manuals meant for it, opened on its own manual', function (string $role, array $tabs, string $initial) {
    $this->actingAs(manualUser($role))->get(route('manual'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('manual')
            ->where('manuals', fn ($manuals) => collect($manuals)->pluck('key')->all() === $tabs)
            ->where('initial', $initial));
})->with([
    'teacher' => ['teacher', ['common', 'teacher'], 'teacher'],
    'supervisor' => ['supervisor', ['common', 'supervisor'], 'supervisor'],
    'admin' => ['admin', ['common', 'admin', 'supervisor', 'teacher'], 'admin'],
]);

test('every manual chapter has steps and its link points at a real page', function () {
    foreach (config('user_manual.manuals') as $key => $manual) {
        foreach ($manual['chapters'] as $chapter) {
            expect($chapter['title'])->not->toBeEmpty()
                ->and($chapter['steps'])->not->toBeEmpty("{$key}.{$chapter['id']} has no steps");

            if (isset($chapter['link'])) {
                expect(Route::has($chapter['link']['route']))->toBeTrue("missing route {$chapter['link']['route']}");
            }
        }
    }
});

test('guests are sent to login', function () {
    $this->get(route('manual'))->assertRedirect(route('login'));
});

test('the manual follows the language chosen in the locale cookie', function () {
    // pin the English lines so the test checks the cookie -> locale -> __() wiring, not lang/en.json content
    app('translator')->addLines(['*.เริ่มต้นใช้งาน' => 'Getting started', '*.การเข้าสู่ระบบ' => 'Signing in'], 'en');

    // the locale cookie is encrypted (EncryptCookies), so withCookie() rather than withUnencryptedCookie()
    $this->actingAs(manualUser('teacher'))
        ->withCookie('locale', 'en')
        ->get(route('manual'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->where('manuals.0.label', 'Getting started')
            ->where('manuals.0.chapters.0.title', 'Signing in'));
});
