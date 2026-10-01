<?php

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;

beforeEach(fn () => $this->seed(RoleSeeder::class));

test('Thai is the default screen language, shared with the page', function () {
    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->where('locale', 'th')
            ->where('locales', ['th' => 'ไทย', 'en' => 'English', 'zh' => '中文'])
            ->where('brand.acronym', 'AWES')
            ->where('brand.name_en', 'Academic Workload Evaluation System'));
});

test('a guest switches the language on the sign-in page and it sticks in a cookie', function (string $locale) {
    $this->from(route('login'))
        ->post(route('locale.update'), ['locale' => $locale])
        ->assertRedirect(route('login'))
        ->assertCookie('locale', $locale);

    $this->withCookie('locale', $locale)->get(route('login'))
        ->assertInertia(fn ($p) => $p->where('locale', $locale));
    expect(app()->getLocale())->toBe($locale);
})->with(['en', 'zh', 'th']);

test('an unknown language is rejected and a forged cookie falls back to Thai', function () {
    $this->from(route('login'))->post(route('locale.update'), ['locale' => 'fr'])
        ->assertSessionHasErrors('locale')
        ->assertCookieMissing('locale');

    $this->withCookie('locale', '../../etc')->get(route('login'))
        ->assertInertia(fn ($p) => $p->where('locale', 'th'));
});

test('a signed-in user keeps the chosen language across pages', function () {
    $user = User::factory()->create(['role_id' => Role::where('role_name', 'teacher')->value('id')]);

    $this->actingAs($user)->withCookie('locale', 'en')->get(route('manual'))
        ->assertInertia(fn ($p) => $p->where('locale', 'en'));
});
