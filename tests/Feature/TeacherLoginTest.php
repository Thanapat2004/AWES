<?php

use App\Models\Teacher;
use App\Models\User;

test('a teacher lands on the teacher dashboard after login without confirming the password', function () {
    $teacher = Teacher::factory()->create();
    $teacher->user->forceFill(['must_change_password' => true])->save();

    $this->post(route('login.store'), ['email' => $teacher->user->email, 'password' => 'password'])
        ->assertRedirect(route('dashboard'));

    $this->get(route('dashboard'))->assertRedirect(route('teacher.dashboard'));

    $this->get(route('teacher.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('teacher/dashboard')
            ->where('teacher.fullName', $teacher->fullName())
            ->where('auth.user.must_change_password', true));
});

test('users without the teacher role cannot open teacher pages', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get(route('teacher.dashboard'))->assertRedirect(route('dashboard'));
    $this->actingAs($user)->get(route('teacher.evaluations.index'))->assertRedirect(route('dashboard'));

    // password + guide are shared by every signed-in role
    $this->actingAs($user)->get(route('teacher.password.edit'))->assertOk();
});

test('changing the password from the teacher page clears must_change_password', function () {
    $teacher = Teacher::factory()->create();
    $teacher->user->forceFill(['must_change_password' => true])->save();

    $this->actingAs($teacher->user)->get(route('teacher.password.edit'))->assertOk();

    $this->actingAs($teacher->user)
        ->from(route('teacher.password.edit'))
        ->put(route('user-password.update'), [
            'current_password' => 'password',
            'password' => 'NewPass@12345',
            'password_confirmation' => 'NewPass@12345',
        ])
        ->assertSessionHasNoErrors();

    expect($teacher->user->fresh()->must_change_password)->toBeFalse();
});
