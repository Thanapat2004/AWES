<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * ผู้บริหาร (role supervisor) — docs/supervisor.md §1. They also get a teachers record for the
 * directory / evaluator name, but are never counted as teachers being evaluated.
 */
class SupervisorSeeder extends Seeder
{
    /**
     * [prefix, first_name, last_name, position, administrative_title, academic_rank, academic_standing, email]
     * The director's email comes from config (SEED_DIRECTOR_EMAIL) — not confirmed by the school yet.
     *
     * @var list<array{string, string, string, string, string, string, string, string|null}>
     */
    private const SUPERVISORS = [
        ['นาย', 'ไกร', 'ธรรมากาศ', 'ผู้อำนวยการ', 'ผู้อำนวยการโรงเรียนพานพิทยาคม', 'คศ.3', 'ชำนาญการพิเศษ', null],
        ['นาง', 'ษรวรัศศ์', 'วงค์อารยกร', 'รองผู้อำนวยการ', 'รองผู้อำนวยการกลุ่มงานวิชาการ', 'คศ.3', 'ชำนาญการพิเศษ', 'sownvaruth@phanphit.ac.th'],
        ['นาง', 'ธิดาสวรรค์', 'แก่นแก้ว', 'รองผู้อำนวยการ', 'รองผู้อำนวยการกลุ่มงานกิจการนักเรียน', 'คศ.3', 'ชำนาญการพิเศษ', 'thidasawan@phanphit.ac.th'],
        ['นางสาว', 'กมลวรรณ', 'ธรรมสอน', 'รองผู้อำนวยการ', 'รองผู้อำนวยการกลุ่มงานบริหารงานทั่วไป', 'คศ.2', 'ชำนาญการ', 'kamonwan@phanphit.ac.th'],
        ['นาย', 'ศุภวัจน์', 'พรมตัน', 'รองผู้อำนวยการ', 'รองผู้อำนวยการกลุ่มงานนโยบายและแผน', 'คศ.3', 'ชำนาญการพิเศษ', 'supawat@phanphit.ac.th'],
    ];

    /**
     * ผู้ช่วยผู้อำนวยการ stays a teacher (ภาษาไทย); only the title is shown in the directory.
     */
    private const ASSISTANT_DIRECTOR = ['email' => 'pissamai@phanphit.ac.th', 'title' => 'ผู้ช่วยผู้อำนวยการกลุ่มงานอำนวยการ'];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $roleId = Role::where('role_name', 'supervisor')->valueOrFail('id');
        $password = Hash::make(config('seeding.default_password'));
        $created = 0;

        DB::transaction(function () use ($roleId, $password, &$created) {
            foreach (self::SUPERVISORS as [$prefix, $firstName, $lastName, $position, $title, $rank, $standing, $email]) {
                $email ??= config('seeding.director_email');

                $user = User::firstOrNew(['email' => $email]);
                $user->fill([
                    'name' => "{$prefix}{$firstName} {$lastName}",
                    'username' => Str::before($email, '@'),
                    'role_id' => $roleId,
                ]);

                // Never reset the password of an existing account.
                if (! $user->exists) {
                    $user->forceFill([
                        'password' => $password,
                        'must_change_password' => true,
                        'is_active' => true,
                        'email_verified_at' => now(),
                    ]);
                    $created++;
                }

                $user->save();

                Teacher::updateOrCreate(['user_id' => $user->id], [
                    'prefix' => $prefix,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'position' => $position,
                    'administrative_title' => $title,
                    'academic_rank' => $rank,
                    'academic_standing' => $standing,
                    'department' => 'ฝ่ายบริหาร',
                    'email' => $email,
                ]);
            }

            Teacher::whereRelation('user', 'email', self::ASSISTANT_DIRECTOR['email'])
                ->update(['administrative_title' => self::ASSISTANT_DIRECTOR['title']]);
        });

        $this->command?->info(sprintf('Supervisors: %d total, %d new accounts.', count(self::SUPERVISORS), $created));
        $this->command?->warn('ผู้อำนวยการใช้ email '.config('seeding.director_email').' — ยืนยันกับโรงเรียนก่อนใช้งานจริง (SEED_DIRECTOR_EMAIL)');
    }
}
