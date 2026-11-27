<?php

namespace App\Services\Admin;

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * CSV import of teachers (docs/admin.md §5 — columns of docs/seed-teachers.md §4). Step 1 previews every
 * row (create / update / error with the line and reason); step 2 applies the valid rows in one transaction.
 * Existing accounts (matched by email) never get their password reset.
 */
class UserImporter
{
    /** accepted header spellings → field */
    private const HEADERS = [
        'prefix' => 'prefix', 'คำนำหน้า' => 'prefix',
        'first_name' => 'first_name', 'ชื่อ' => 'first_name',
        'last_name' => 'last_name', 'นามสกุล' => 'last_name',
        'position' => 'position', 'ตำแหน่ง' => 'position',
        'academic_rank' => 'academic_rank', 'อันดับ' => 'academic_rank',
        'academic_standing' => 'academic_standing', 'วิทยฐานะ' => 'academic_standing',
        'department' => 'department', 'กลุ่มสาระ' => 'department', 'กลุ่มสาระ (department)' => 'department',
        'email' => 'email', 'อีเมล' => 'email',
        'role' => 'role', 'บทบาท' => 'role',
        'username' => 'username', 'ชื่อผู้ใช้' => 'username',
    ];

    public const MAX_ROWS = 500;

    /**
     * @return array{rows: list<array<string, mixed>>, error: ?string}
     */
    public function preview(string $path): array
    {
        $handle = fopen($path, 'r');
        $header = fgetcsv($handle, escape: '\\');

        if ($header === false || $header === [null]) {
            return ['rows' => [], 'error' => __('ไฟล์ว่างเปล่า')];
        }

        $header[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $header[0]);
        $fields = array_map(fn ($h) => self::HEADERS[Str::lower(trim((string) $h))] ?? null, $header);
        $missing = array_diff(['prefix', 'first_name', 'last_name', 'position', 'email'], $fields);

        if ($missing !== []) {
            fclose($handle);

            return ['rows' => [], 'error' => __('ไม่พบคอลัมน์: :columns', ['columns' => implode(', ', $missing)])];
        }

        $rows = [];
        $seen = [];
        $line = 1;

        while (($values = fgetcsv($handle, escape: '\\')) !== false) {
            $line++;

            if ($values === [null] || implode('', $values) === '') {
                continue;
            }

            if (count($rows) >= self::MAX_ROWS) {
                fclose($handle);

                return ['rows' => [], 'error' => __('นำเข้าได้ครั้งละไม่เกิน :max แถว', ['max' => self::MAX_ROWS])];
            }

            $data = [];
            foreach ($fields as $i => $field) {
                if ($field !== null) {
                    $value = trim((string) ($values[$i] ?? ''));
                    $data[$field] = $value === '' ? null : $value;
                }
            }

            $data['email'] = Str::lower((string) ($data['email'] ?? ''));
            $data['role'] = Str::lower($data['role'] ?? 'teacher');
            $data['username'] = Str::lower($data['username'] ?? Str::before($data['email'], '@'));

            $rows[] = $this->check($line, $data, $seen);
        }

        fclose($handle);

        return ['rows' => $rows, 'error' => $rows === [] ? __('ไม่มีข้อมูลในไฟล์') : null];
    }

    /**
     * @param  list<array<string, mixed>>  $rows  preview rows
     * @return array{created: int, updated: int}
     */
    public function import(array $rows): array
    {
        $counts = ['created' => 0, 'updated' => 0];
        $roles = Role::pluck('id', 'role_name');
        $password = Hash::make((string) config('seeding.default_password'));

        DB::transaction(function () use ($rows, $roles, $password, &$counts) {
            foreach ($rows as $row) {
                if ($row['action'] === 'error') {
                    continue;
                }

                $d = $row['data'];
                $user = User::firstOrNew(['email' => $d['email']]);
                $isNew = ! $user->exists;
                $user->fill(['name' => trim("{$d['prefix']}{$d['first_name']} {$d['last_name']}"), 'email' => $d['email']]);

                if ($isNew) {
                    $user->fill(['username' => $d['username']]);
                    $user->forceFill([
                        'role_id' => $roles[$d['role']],
                        'password' => $password,
                        'must_change_password' => true,
                        'is_active' => true,
                        'email_verified_at' => now(),
                    ]);
                }

                $user->save();

                $teacher = Teacher::firstOrNew(['user_id' => $user->id]);
                $teacher->fill(collect($d)->only(['prefix', 'first_name', 'last_name', 'position', 'academic_rank', 'academic_standing'])->all());
                $teacher->email = $d['email'];

                if ($d['department'] !== null) {
                    $teacher->department = $d['department'];
                }

                $teacher->save();
                $counts[$isNew ? 'created' : 'updated']++;
            }
        });

        ActivityLogger::log('user.imported', null, "นำเข้าผู้ใช้จาก CSV: เพิ่ม {$counts['created']} · อัปเดต {$counts['updated']}", new: $counts);

        return $counts;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, int>  $seen  emails already in the file → line
     * @return array<string, mixed>
     */
    private function check(int $line, array $data, array &$seen): array
    {
        $existing = User::with('role')->where('email', $data['email'])->first();
        $domain = config('awes.email_domain');

        $validator = Validator::make($data + ['department' => null, 'academic_rank' => null, 'academic_standing' => null], [
            'prefix' => ['required', Rule::in(config('awes.prefixes'))],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'position' => ['required', Rule::in(config('awes.positions'))],
            'academic_rank' => ['nullable', Rule::in(config('awes.academic_ranks'))],
            'academic_standing' => ['nullable', Rule::in(config('awes.academic_standings'))],
            'department' => ['nullable', Rule::in([...array_values(config('awes.departments')), config('awes.executive_department')])],
            'email' => ['required', 'email', 'max:255', 'ends_with:@'.$domain],
            'role' => ['required', Rule::in(['teacher', 'supervisor'])],
            'username' => ['required', 'alpha_dash:ascii', 'max:50', Rule::unique('users', 'username')->ignore($existing)],
        ], [
            'email.ends_with' => __('อีเมลต้องลงท้ายด้วย @:domain', ['domain' => $domain]),
            'role.in' => __('บทบาทต้องเป็น teacher หรือ supervisor'),
        ], [
            'prefix' => __('คำนำหน้า'), 'first_name' => __('ชื่อ'), 'last_name' => __('นามสกุล'), 'position' => __('ตำแหน่ง'),
            'academic_rank' => __('อันดับ'), 'academic_standing' => __('วิทยฐานะ'), 'department' => __('กลุ่มสาระ'),
            'email' => __('อีเมล'), 'role' => __('บทบาท'), 'username' => __('ชื่อผู้ใช้'),
        ]);

        $errors = $validator->errors()->all();

        if (isset($seen[$data['email']])) {
            $errors[] = __('อีเมลซ้ำกับบรรทัด :line', ['line' => $seen[$data['email']]]);
        }

        if ($existing?->isAdmin()) {
            $errors[] = __('อีเมลนี้เป็นบัญชีผู้ดูแลระบบ');
        }

        if ($data['email'] !== '') {
            $seen[$data['email']] ??= $line;
        }

        return [
            'line' => $line,
            'action' => $errors !== [] ? 'error' : ($existing ? 'update' : 'create'),
            'errors' => $errors,
            'name' => trim(($data['prefix'] ?? '').($data['first_name'] ?? '').' '.($data['last_name'] ?? '')),
            'data' => $data,
        ];
    }
}
