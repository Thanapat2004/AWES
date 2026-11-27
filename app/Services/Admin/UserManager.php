<?php

namespace App\Services\Admin;

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use App\Support\ActivityLogger;
use App\Support\ImageProcessor;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Account changes made from the admin area (docs/admin.md §5). Every write is logged.
 */
class UserManager
{
    /** teachers columns the admin form edits */
    private const TEACHER_FIELDS = [
        'prefix', 'first_name', 'last_name', 'position', 'academic_rank', 'academic_standing',
        'administrative_title', 'department', 'is_department_head', 'work_category_id', 'phone_number',
    ];

    /**
     * Create or update a user (+ teachers row). $data is SaveUserRequest::validated().
     *
     * @param  array<string, mixed>  $data
     */
    public function save(?User $user, array $data, User $actor): User
    {
        $role = Role::findOrFail($data['role_id']);
        $isNew = $user === null;
        $user ??= new User;

        $this->guardSelfAndLastAdmin($user, $actor, $role->role_name, (bool) $data['is_active']);

        $teacherData = in_array($role->role_name, ['teacher', 'supervisor'], true)
            ? collect($data['teacher'] ?? [])->only(self::TEACHER_FIELDS)->all()
            : null;

        if ($teacherData !== null && ! empty($teacherData['is_department_head'])) {
            $this->guardDepartmentHead($user, $teacherData['department'], (bool) ($data['confirm_head_transfer'] ?? false));
        }

        $old = $isNew ? null : $this->snapshot($user);

        DB::transaction(function () use ($user, $data, $role, $isNew, $teacherData) {
            $user->fill([
                'name' => $teacherData
                    ? trim("{$teacherData['prefix']}{$teacherData['first_name']} {$teacherData['last_name']}")
                    : $data['name'],
                'username' => $data['username'],
                'email' => $data['email'],
            ]);
            $user->forceFill([
                'role_id' => $role->id,
                'is_active' => (bool) $data['is_active'],
                'must_change_password' => $isNew ? true : (bool) $data['must_change_password'],
            ]);

            if ($isNew) {
                $user->forceFill([
                    'password' => Hash::make($data['password'] ?? $this->defaultPassword()),
                    'email_verified_at' => now(),
                ]);
            }

            $user->save();

            if ($teacherData !== null) {
                if (! empty($teacherData['is_department_head'])) {
                    Teacher::where('department', $teacherData['department'])
                        ->where('user_id', '!=', $user->id)
                        ->update(['is_department_head' => false]);
                }

                $teacher = Teacher::firstOrNew(['user_id' => $user->id]);
                $teacher->fill([...$teacherData, 'email' => $data['email']])->save();
            } elseif (! ($data['keep_teacher'] ?? true)) {
                $this->deleteTeacher($user);
            }

            if (($data['remove_avatar'] ?? false) && ($teacher = $user->teacher()->first())) {
                $this->deletePublicFile($teacher->avatar_url, $teacher->id);
                $teacher->update(['avatar_url' => null]);
            }

            if (($data['avatar'] ?? null) instanceof UploadedFile && ($teacher = $user->teacher()->first())) {
                $this->storeAvatar($teacher, $data['avatar']);
            }

            if (($data['signature'] ?? null) instanceof UploadedFile) {
                $this->storeSignature($user, $data['signature']);
            }
        });

        $user->refresh();
        ActivityLogger::log(
            $isNew ? 'user.created' : 'user.updated',
            $user,
            ($isNew ? 'สร้างผู้ใช้ ' : 'แก้ไขผู้ใช้ ').$user->name,
            $old,
            $this->snapshot($user),
        );

        return $user;
    }

    public function delete(User $user, User $actor): void
    {
        $this->guardSelfAndLastAdmin($user, $actor, null, false);

        $teacher = $user->teacher;

        if ($teacher && ($teacher->evaluations()->exists() || $teacher->sarSubmissions()->exists())) {
            throw ValidationException::withMessages(['user' => __('ผู้ใช้นี้มีแบบประเมินแล้ว — กรุณาใช้การปิดใช้งานแทน')]);
        }

        $old = $this->snapshot($user);

        DB::transaction(function () use ($user) {
            $this->deleteTeacher($user);
            $this->deletePrivateSignature($user);
            DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->delete();
        });

        ActivityLogger::log('user.deleted', null, "ลบผู้ใช้ {$old['name']}", $old);
    }

    public function setActive(User $user, bool $active, User $actor): void
    {
        if ($user->is_active === $active) {
            return;
        }

        $this->guardSelfAndLastAdmin($user, $actor, $user->roleName(), $active);
        $user->forceFill(['is_active' => $active])->save();

        if (! $active) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        ActivityLogger::log(
            $active ? 'user.activated' : 'user.deactivated',
            $user,
            ($active ? 'เปิดใช้งานบัญชี ' : 'ปิดใช้งานบัญชี ').$user->name,
            ['is_active' => ! $active],
            ['is_active' => $active],
        );
    }

    /**
     * Back to SEED_DEFAULT_PASSWORD, must change it, signed out everywhere. The password is never shown.
     */
    public function resetPassword(User $user, User $actor): void
    {
        if ($user->is($actor)) {
            throw ValidationException::withMessages(['user' => __('กรุณาเปลี่ยนรหัสผ่านของตนเองที่เมนู "เปลี่ยนรหัสผ่าน"')]);
        }

        $user->forceFill([
            'password' => Hash::make($this->defaultPassword()),
            'must_change_password' => true,
            'remember_token' => Str::random(60),
        ])->save();
        DB::table('sessions')->where('user_id', $user->id)->delete();

        ActivityLogger::log('user.password_reset', $user, "รีเซ็ตรหัสผ่านของ {$user->name} เป็นรหัสเริ่มต้น");
    }

    /**
     * Clear the Fortify login throttle for this account (both the username and the email the person may type).
     */
    public function unlock(User $user): void
    {
        foreach (array_filter([$user->username, $user->email]) as $login) {
            foreach ($this->throttleKeys($login) as $key) {
                RateLimiter::clear($key);
            }
        }

        ActivityLogger::log('user.unlocked', $user, "ล้างการล็อกการเข้าสู่ระบบของ {$user->name}");
    }

    public function isLocked(User $user): bool
    {
        foreach (array_filter([$user->username, $user->email]) as $login) {
            foreach ($this->throttleKeys($login) as $key) {
                if (RateLimiter::tooManyAttempts($key, 5)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * The "login" limiter (FortifyServiceProvider) keys on login|ip and the throttle middleware stores it as
     * md5('login'.key), so an unlock clears every IP seen in recent failed attempts of that name.
     *
     * @return list<string>
     */
    private function throttleKeys(string $login): array
    {
        $login = Str::lower($login);
        $ips = DB::table('activity_logs')
            ->where('action', 'auth.failed')
            ->where('created_at', '>=', now()->subDay())
            ->where('properties', 'like', '%'.addcslashes(json_encode($login) ?: '', '%_\\').'%')
            ->distinct()
            ->pluck('ip')
            ->filter()
            ->push(request()->ip())
            ->unique();

        return $ips->map(fn (string $ip) => md5('login'.Str::transliterate($login.'|'.$ip)))->values()->all();
    }

    /**
     * No change may lock the school out: never deactivate / demote / delete yourself or the last active admin.
     */
    private function guardSelfAndLastAdmin(User $user, User $actor, ?string $newRole, bool $newActive): void
    {
        if (! $user->exists) {
            return;
        }

        $losesAdmin = $user->isAdmin() && ($newRole !== 'admin' || ! $newActive);

        if ($user->is($actor) && ($losesAdmin || ! $newActive)) {
            throw ValidationException::withMessages(['user' => __('ไม่สามารถลบ ปิดใช้งาน หรือลดบทบาทบัญชีของตนเองได้')]);
        }

        if ($losesAdmin && $user->is_active) {
            $otherAdmins = User::query()
                ->whereKeyNot($user->id)
                ->where('is_active', true)
                ->whereRelation('role', 'role_name', 'admin')
                ->exists();

            if (! $otherAdmins) {
                throw ValidationException::withMessages(['user' => __('ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 บัญชี')]);
            }
        }
    }

    /**
     * One head per กลุ่มสาระ: taking the flag from someone else needs an explicit confirmation.
     */
    private function guardDepartmentHead(User $user, ?string $department, bool $confirmed): void
    {
        if ($department === null || $confirmed || $department === config('awes.executive_department')) {
            return;
        }

        $current = Teacher::where('department', $department)
            ->where('is_department_head', true)
            ->when($user->exists, fn ($q) => $q->where('user_id', '!=', $user->id))
            ->first();

        if ($current) {
            throw ValidationException::withMessages([
                'confirm_head_transfer' => __('กลุ่มสาระ:department มีหัวหน้าอยู่แล้ว (:name) — กรุณายืนยันเพื่อแต่งตั้งผู้นี้เป็นหัวหน้าแทน', ['department' => $department, 'name' => $current->fullName()]),
            ]);
        }
    }

    private function storeAvatar(Teacher $teacher, UploadedFile $file): void
    {
        $path = 'avatars/'.Str::uuid().'.webp';
        Storage::disk('public')->put($path, ImageProcessor::squareWebp($file));
        $this->deletePublicFile($teacher->avatar_url, $teacher->id);
        $teacher->update(['avatar_url' => $path]);
    }

    private function storeSignature(User $user, UploadedFile $file): void
    {
        $path = 'signatures/'.Str::uuid().'.'.($file->extension() === 'png' ? 'png' : 'jpg');
        Storage::disk('local')->put($path, (string) file_get_contents($file->getRealPath()));
        $this->deletePrivateSignature($user);
        $user->forceFill(['signature_path' => $path])->save();
    }

    private function deleteTeacher(User $user): void
    {
        if ($teacher = $user->teacher()->first()) {
            $this->deletePublicFile($teacher->avatar_url, $teacher->id);
            $teacher->delete();
        }
    }

    /** Remove an avatar only when no other teacher row still points at the same file. */
    private function deletePublicFile(?string $path, int $ownerTeacherId): void
    {
        if ($path && ! Teacher::where('avatar_url', $path)->whereKeyNot($ownerTeacherId)->exists()) {
            Storage::disk('public')->delete($path);
        }
    }

    private function deletePrivateSignature(User $user): void
    {
        $path = $user->signature_path;

        if ($path && ! User::where('signature_path', $path)->whereKeyNot($user->id)->exists()) {
            Storage::disk('local')->delete($path);
        }
    }

    private function defaultPassword(): string
    {
        return (string) (config('seeding.default_password') ?: throw ValidationException::withMessages([
            'password' => __('ยังไม่ได้ตั้งค่า SEED_DEFAULT_PASSWORD ในไฟล์ .env'),
        ]));
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(User $user): array
    {
        $teacher = $user->teacher()->first();

        return [
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->roleName(),
            'is_active' => $user->is_active,
            'must_change_password' => $user->must_change_password,
            ...($teacher ? collect($teacher->only(self::TEACHER_FIELDS))->mapWithKeys(fn ($v, $k) => ["teacher.{$k}" => $v])->all() : []),
        ];
    }
}
