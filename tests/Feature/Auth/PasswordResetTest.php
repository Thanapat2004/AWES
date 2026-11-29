<?php

test('forgot password route redirects to login', function () {
    $this->get('/forgot-password')->assertRedirect(route('login'));
    $this->post('/forgot-password', ['email' => 'test@phanphit.ac.th'])->assertRedirect(route('login'));
});

test('reset password routes redirect to login', function () {
    $this->get('/reset-password/some-token')->assertRedirect(route('login'));
    $this->post('/reset-password')->assertRedirect(route('login'));
});
