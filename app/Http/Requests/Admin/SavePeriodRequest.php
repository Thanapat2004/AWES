<?php

namespace App\Http\Requests\Admin;

use App\Models\EvaluationPeriod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * รอบการประเมิน (docs/admin.md §7.2). start/end = work period evaluated; opens/closes = submission window.
 */
class SavePeriodRequest extends FormRequest
{
    /** "choose per teacher from config('evaluation_forms.by_standing')" */
    public const FORM_AUTO = 'auto';

    public function authorize(): bool
    {
        return $this->user()->can('admin');
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['make_current' => $this->boolean('make_current')]);

        foreach (['opens_at', 'closes_at', 'review_closes_at', 'notice'] as $key) {
            if ($this->input($key) === '') {
                $this->merge([$key => null]);
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            // ปีการศึกษา + ภาคเรียน — created on save when it does not exist yet
            'year_name' => ['required', 'digits:4', 'integer', 'between:2560,2700'],
            'semester' => ['required', 'integer', 'in:1,2'],
            'make_current' => ['boolean'],
            'period_name' => ['required', 'string', 'max:100'],
            'form_key' => ['required', Rule::in([self::FORM_AUTO, ...array_keys(config('evaluation_forms.forms'))])],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'opens_at' => ['nullable', 'date'],
            'closes_at' => ['nullable', 'date', 'after:opens_at'],
            'review_closes_at' => ['nullable', 'date'],
            'notice' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            /** @var EvaluationPeriod|null $period */
            $period = $this->route('period');

            if ($period && $period->form_key !== $this->input('form_key') && $period->teacherEvaluations()->exists()) {
                $validator->errors()->add('form_key', __('รอบนี้มีแบบประเมินแล้ว ไม่สามารถเปลี่ยนแบบฟอร์มได้'));
            }
        }];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'year_name' => __('ปีการศึกษา'),
            'semester' => __('ภาคเรียน'),
            'period_name' => __('ชื่อรอบ'),
            'form_key' => __('แบบฟอร์ม'),
            'start_date' => __('วันเริ่มช่วงผลงาน'),
            'end_date' => __('วันสิ้นสุดช่วงผลงาน'),
            'opens_at' => __('เวลาเปิดกรอก'),
            'closes_at' => __('เวลาปิดรับ'),
            'review_closes_at' => __('กำหนดผู้อำนวยการประเมินเสร็จ'),
            'notice' => __('ข้อความถึงครู'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'closes_at.after' => __('เวลาปิดรับต้องอยู่หลังเวลาเปิดกรอก'),
            'end_date.after_or_equal' => __('วันสิ้นสุดต้องไม่อยู่ก่อนวันเริ่มต้น'),
        ];
    }
}
