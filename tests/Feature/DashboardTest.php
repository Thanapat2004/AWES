<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
    $this->get('/')->assertRedirect(route('login'));
});

test('users without a role only see the no-access notice', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->component('teacher/no-profile'));

    $this->actingAs($user)->get(route('teacher.evaluations.index'))->assertRedirect(route('dashboard'));
});

test('removed starter kit pages are gone', function (string $uri) {
    $this->actingAs(User::factory()->create())->get($uri)->assertNotFound();
})->with(['/settings', '/settings/profile', '/settings/security', '/settings/appearance', '/register']);
