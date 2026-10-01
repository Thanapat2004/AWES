<?php

test('the root url sends guests to the login page', function () {
    $response = $this->get(route('home'));

    $response->assertRedirect(route('login'));
});
