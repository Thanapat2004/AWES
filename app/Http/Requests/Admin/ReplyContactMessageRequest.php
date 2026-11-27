<?php

namespace App\Http\Requests\Admin;

use App\Models\ContactMessage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Admin answer to a ติดต่อผู้ดูแลระบบ message: a reply (optional) and the new status.
 */
class ReplyContactMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin');
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'reply' => ['nullable', 'string', 'max:3000'],
            'status' => ['required', Rule::in(array_keys(ContactMessage::STATUSES))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'reply.max' => __('คำตอบต้องมีความยาวไม่เกิน :max ตัวอักษร'),
            'status.in' => __('สถานะไม่ถูกต้อง'),
        ];
    }
}
