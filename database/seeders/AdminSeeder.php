<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * ผู้ดูแลระบบ — docs/admin.md §2.2. Username / email / password come from .env (SEED_ADMIN_*).
 * A new account must change its password at first login; an existing one is never reset.
 * The admin has no teachers row.
 */
class AdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $username = config('seeding.admin_username');
        $email = config('seeding.admin_email');
        $password = config('seeding.admin_password');

        if (blank($username) || blank($email) || blank($password)) {
            $this->command?->warn('ข้ามการสร้าง admin — ยังไม่ได้ตั้ง SEED_ADMIN_USERNAME / SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD ใน .env');

            return;
        }

        // By username; an older admin created by email keeps working instead of clashing on the unique email.
        $user = User::where('username', $username)->first() ?? User::firstOrNew(['email' => $email]);
        $user->fill([
            'username' => $username,
            'email' => $email,
            'role_id' => Role::where('role_name', 'admin')->valueOrFail('id'),
        ]);

        // Never reset the password of an existing account.
        if (! $user->exists) {
            $user->forceFill([
                'name' => 'ผู้ดูแลระบบ',
                'password' => Hash::make($password),
                'must_change_password' => true,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);
        }

        $user->save();

        $this->command?->info("Admin: {$username} ({$email})".($user->wasRecentlyCreated ? ' — สร้างใหม่ ต้องเปลี่ยนรหัสผ่านเมื่อเข้าครั้งแรก' : ''));
    }
}
