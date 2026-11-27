<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreEvidenceRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('evaluation'));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'file' => [
                'required',
                'file',
                'mimes:'.implode(',', config('evaluation_forms.evidence.mimes')),
                'max:'.config('evaluation_forms.evidence.max_kb'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.required' => __('กรุณาเลือกไฟล์'),
            'file.mimes' => __('รองรับเฉพาะไฟล์ PDF, JPG, PNG, DOCX และ XLSX'),
            'file.max' => __('ไฟล์ต้องมีขนาดไม่เกิน 10 MB'),
            'file.uploaded' => __('อัปโหลดไฟล์ไม่สำเร็จ (ขนาดไฟล์อาจเกินกว่าที่เซิร์ฟเวอร์กำหนด)'),
        ];
    }
}
