<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PasswordUpdateRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'current_password' => $this->currentPasswordRules(),
            'password' => $this->passwordRules(),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'current_password.required' => __('กรุณากรอกรหัสผ่านปัจจุบัน'),
            'current_password.current_password' => __('รหัสผ่านปัจจุบันไม่ถูกต้อง'),
            'password.required' => __('กรุณากรอกรหัสผ่านใหม่'),
            'password.confirmed' => __('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน'),
            'password.min' => __('รหัสผ่านใหม่ต้องมีอย่างน้อย :min ตัวอักษร'),
        ];
    }
}
