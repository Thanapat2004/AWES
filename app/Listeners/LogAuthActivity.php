<?php

namespace App\Listeners;

use App\Support\ActivityLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Sign-in history for the admin log pages (docs/admin.md §10). Never stores the password — only the
 * name that was typed. Registered by Laravel's listener discovery (the handle() type-hint).
 */
class LogAuthActivity
{
    public function handle(Login|Failed|Lockout|Logout|PasswordReset $event): void
    {
        match (true) {
            $event instanceof Login => $this->log('auth.login', $event->user, 'เข้าสู่ระบบ'),
            $event instanceof Logout => $this->log('auth.logout', $event->user, 'ออกจากระบบ'),
            $event instanceof PasswordReset => $this->log('auth.password_reset', $event->user, 'ตั้งรหัสผ่านใหม่ผ่านลิงก์รีเซ็ต'),
            $event instanceof Failed => $this->log(
                'auth.failed',
                $event->user,
                'เข้าสู่ระบบไม่สำเร็จ',
                ['login' => self::loginName($event->credentials['email'] ?? null)],
            ),
            $event instanceof Lockout => $this->log(
                'auth.lockout',
                null,
                'ถูกล็อกชั่วคราวเพราะพยายามเข้าสู่ระบบหลายครั้ง',
                ['login' => self::loginName($event->request->input('email'))],
            ),
        };
    }

    /**
     * @param  array<string, mixed>  $extra
     */
    private function log(string $action, mixed $user, string $description, array $extra = []): void
    {
        $user = $user instanceof Model ? $user : null;

        ActivityLogger::log($action, $user, $description, extra: $extra, userId: $user?->getKey());
    }

    private static function loginName(mixed $value): string
    {
        return Str::limit(Str::lower(trim((string) $value)), 100, '');
    }
}
