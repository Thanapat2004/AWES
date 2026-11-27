<?php

namespace App\Http\Requests\Admin;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Validator;

/**
 * Create / edit a user and (for teacher / supervisor) the teachers row — docs/admin.md §5.1.
 */
class SaveUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin');
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'username' => Str::lower(trim((string) $this->input('username'))),
            'email' => Str::lower(trim((string) $this->input('email'))),
            'is_active' => $this->boolean('is_active'),
            'must_change_password' => $this->boolean('must_change_password'),
        ]);

        // ตรวจสอบ role_id ก่อน merge teacher data
        $roleId = $this->integer('role_id');
        if ($roleId && ! \App\Models\Role::find($roleId)) {
            $this->merge(['role_id' => null]);
        }

        if (is_array($teacher = $this->input('teacher'))) {
            $teacher['is_department_head'] = filter_var($teacher['is_department_head'] ?? false, FILTER_VALIDATE_BOOL);

            foreach (['academic_rank', 'academic_standing', 'administrative_title', 'work_category_id', 'phone_number'] as $key) {
                if (($teacher[$key] ?? null) === '') {
                    $teacher[$key] = null;
                }
            }

            $this->merge(['teacher' => $teacher]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var User|null $user */
        $user = $this->route('user');
        $hasTeacher = $this->needsTeacher();
        $departments = [...array_values(config('awes.departments')), config('awes.executive_department')];

        return [
            'name' => [Rule::requiredIf(! $hasTeacher), 'nullable', 'string', 'max:255'],
            'username' => ['required', 'string', 'alpha_dash:ascii', 'max:50', Rule::unique('users', 'username')->ignore($user)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user)],
            'role_id' => ['required', 'integer', 'exists:roles,id'],
            'is_active' => ['boolean'],
            'must_change_password' => ['boolean'],
            'password' => $user ? ['prohibited'] : ['nullable', 'string', Password::defaults()],
            // teacher → admin: keep the teachers row (default) or delete it
            'keep_teacher' => ['nullable', 'boolean'],
            // take the department-head flag from the current head
            'confirm_head_transfer' => ['nullable', 'boolean'],

            'teacher' => [Rule::requiredIf($hasTeacher), 'nullable', 'array'],
            'teacher.prefix' => [Rule::requiredIf($hasTeacher), 'nullable', Rule::in(config('awes.prefixes'))],
            'teacher.first_name' => [Rule::requiredIf($hasTeacher), 'nullable', 'string', 'max:100'],
            'teacher.last_name' => [Rule::requiredIf($hasTeacher), 'nullable', 'string', 'max:100'],
            'teacher.position' => [Rule::requiredIf($hasTeacher), 'nullable', Rule::in(config('awes.positions'))],
            'teacher.academic_rank' => ['nullable', Rule::in(config('awes.academic_ranks'))],
            'teacher.academic_standing' => ['nullable', Rule::in(config('awes.academic_standings'))],
            'teacher.administrative_title' => ['nullable', 'string', 'max:255'],
            'teacher.department' => [Rule::requiredIf($hasTeacher), 'nullable', Rule::in($departments)],
            'teacher.is_department_head' => ['boolean'],
            'teacher.work_category_id' => ['nullable', 'integer', 'exists:work_categories,id'],
            'teacher.phone_number' => ['nullable', 'string', 'max:30'],

            'avatar' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:5120'],
            'remove_avatar' => ['nullable', 'boolean'],
            'signature' => ['nullable', 'file', 'mimes:png,jpg,jpeg', 'mimetypes:image/png,image/jpeg', 'max:1024'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            $role = $this->roleName();
            $domain = config('awes.email_domain');

            if ($role !== 'admin' && ! $validator->errors()->has('email') && ! Str::endsWith($this->input('email'), '@'.$domain)) {
                $validator->errors()->add('email', __('อีเมลต้องลงท้ายด้วย @:domain', ['domain' => $domain]));
            }

            if ($this->hasFile('signature') && $role !== 'supervisor') {
                $validator->errors()->add('signature', __('อัปโหลดลายเซ็นได้เฉพาะบัญชีผู้บริหาร'));
            }
        }];
    }

    public function roleName(): ?string
    {
        return Role::query()->whereKey($this->integer('role_id'))->value('role_name');
    }

    /** teacher and supervisor accounts carry a teachers row (admin does not) */
    public function needsTeacher(): bool
    {
        return in_array($this->roleName(), ['teacher', 'supervisor'], true);
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => __('ชื่อที่แสดง'),
            'username' => __('ชื่อผู้ใช้'),
            'email' => __('อีเมล'),
            'role_id' => __('บทบาท'),
            'password' => __('รหัสผ่าน'),
            'teacher.prefix' => __('คำนำหน้า'),
            'teacher.first_name' => __('ชื่อ'),
            'teacher.last_name' => __('นามสกุล'),
            'teacher.position' => __('ตำแหน่ง'),
            'teacher.academic_rank' => __('อันดับ'),
            'teacher.academic_standing' => __('วิทยฐานะ'),
            'teacher.administrative_title' => __('ตำแหน่งทางการบริหาร'),
            'teacher.department' => __('กลุ่มสาระ'),
            'teacher.work_category_id' => __('สังกัดกลุ่มงาน'),
            'teacher.phone_number' => __('หมายเลขโทรศัพท์'),
            'avatar' => __('รูปประจำตัว'),
            'signature' => __('ลายเซ็น'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'username.alpha_dash' => __('ชื่อผู้ใช้ใช้ได้เฉพาะ a-z, 0-9, - และ _'),
            'username.unique' => __('ชื่อผู้ใช้นี้ถูกใช้งานแล้ว'),
            'email.unique' => __('อีเมลนี้มีบัญชีอยู่แล้ว'),
            'password.prohibited' => __('กรุณาเปลี่ยนรหัสผ่านของผู้ใช้เดิมด้วยปุ่ม "รีเซ็ตรหัสผ่าน"'),
        ];
    }
}
