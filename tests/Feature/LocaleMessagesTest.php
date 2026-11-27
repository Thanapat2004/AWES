<?php

use App\Models\Teacher;
use Illuminate\Testing\TestResponse;
use Inertia\Support\SessionKey;

/*
| Server-side messages follow the `locale` cookie (docs/i18n.md) — Thai stays the default.
*/

function changePassword(Teacher $teacher, ?string $locale, string $current): TestResponse
{
    $test = test();

    if ($locale !== null) {
        $test->withCookie('locale', $locale);
    }

    return $test->actingAs($teacher->user)
        ->from(route('teacher.password.edit'))
        ->put(route('user-password.update'), [
            'current_password' => $current,
            'password' => 'NewPass@12345',
            'password_confirmation' => 'NewPass@12345',
        ]);
}

test('a Form Request message comes out in the chosen language', function (?string $locale, string $message) {
    changePassword(Teacher::factory()->create(), $locale, 'wrong-password')
        ->assertSessionHasErrors(['current_password' => $message]);
})->with([
    'default Thai' => [null, 'รหัสผ่านปัจจุบันไม่ถูกต้อง'],
    'English' => ['en', 'The current password is incorrect'],
    'Chinese' => ['zh', '当前密码不正确'],
]);

test('a flash toast comes out in the chosen language', function (?string $locale, string $message) {
    changePassword(Teacher::factory()->create(), $locale, 'password')
        ->assertSessionHasNoErrors()
        ->assertSessionHas(SessionKey::FLASH_DATA.'.toast.message', $message);
})->with([
    'default Thai' => [null, 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว'],
    'English' => ['en', 'Password changed'],
]);

test('Laravel validation messages and the failed sign-in message are translated', function (string $locale, string $required, string $failed) {
    $this->withCookie('locale', $locale)
        ->post(route('login.store'), ['email' => '', 'password' => ''])
        ->assertSessionHasErrors(['password' => $required]);

    $this->withCookie('locale', $locale)
        ->post(route('login.store'), ['email' => 'nobody@example.com', 'password' => 'nope'])
        ->assertSessionHasErrors(['email' => $failed]);
})->with([
    'Thai' => ['th', 'กรุณากรอก รหัสผ่าน', 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'],
    'English' => ['en', 'The password field is required.', 'These credentials do not match our records.'],
    'Chinese' => ['zh', '请填写 密码。', '用户名或密码不正确。'],
]);
