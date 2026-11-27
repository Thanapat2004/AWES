<?php

namespace App\Http\Requests;

use App\Models\ContactMessage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * ติดต่อผู้ดูแลระบบ — a message from a signed-in teacher / supervisor (docs/admin.md §14).
 */
class StoreContactMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array($this->user()?->roleName(), ['teacher', 'supervisor'], true);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category' => ['required', Rule::in(array_keys(ContactMessage::CATEGORIES))],
            'subject' => ['required', 'string', 'max:150'],
            'body' => ['required', 'string', 'min:10', 'max:3000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'category.required' => __('กรุณาเลือกหัวข้อ'),
            'category.in' => __('กรุณาเลือกหัวข้อ'),
            'subject.required' => __('กรุณากรอกเรื่อง'),
            'subject.max' => __('เรื่องต้องมีความยาวไม่เกิน :max ตัวอักษร'),
            'body.required' => __('กรุณากรอกรายละเอียด'),
            'body.min' => __('กรุณาระบุรายละเอียดอย่างน้อย :min ตัวอักษร'),
            'body.max' => __('รายละเอียดต้องมีความยาวไม่เกิน :max ตัวอักษร'),
        ];
    }
}
