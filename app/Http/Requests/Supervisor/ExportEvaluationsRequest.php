<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Batch download of Word forms. Kept to 20 per request so it finishes within a normal web request
 * on shared hosting (docs/evaluation-export.md §4 — larger batches would need a queued job).
 */
class ExportEvaluationsRequest extends FormRequest
{
    public const MAX = 20;

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1', 'max:'.self::MAX],
            'ids.*' => ['integer', 'distinct', 'exists:teacher_evaluations,id'],
            'format' => ['nullable', 'in:docx,pdf'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'ids.required' => __('กรุณาเลือกแบบประเมินอย่างน้อย 1 รายการ'),
            'ids.min' => __('กรุณาเลือกแบบประเมินอย่างน้อย 1 รายการ'),
            'ids.max' => __('ดาวน์โหลดได้ครั้งละไม่เกิน :max รายการ', ['max' => self::MAX]),
            'format.in' => __('รูปแบบไฟล์ไม่ถูกต้อง (docx หรือ pdf)'),
        ];
    }
}
