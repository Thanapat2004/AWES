<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Supervisor draft save / finalize payload. Only supervisor levels, remarks and the comment
 * are read (EvaluationFormState::saveSupervisor); everything is optional for a draft.
 */
class SaveReviewRequest extends FormRequest
{
    /** 3.2.2 ความเห็นของผู้บังคับบัญชา — what fits on page 2 of the Word form without moving later pages */
    public const COMMENT_MAX_CHARS = 600;

    public const COMMENT_MAX_LINES = 8;

    public function authorize(): bool
    {
        return $this->user()->can('review', $this->route('evaluation'));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $level4 = ['nullable', 'integer', 'between:1,4'];

        return [
            'c1.part1' => ['array'],
            'c1.part1.*.code' => ['required', 'string'],
            'c1.part1.*.supervisor' => $level4,
            'c1.part2.items' => ['array'],
            'c1.part2.items.*.supervisor' => $level4,
            'c2.supervisor' => ['nullable', 'integer', 'between:1,5'],
            'c3.items' => ['array'],
            'c3.items.*.no' => ['required', 'integer'],
            'c3.items.*.supervisor' => $level4,
            'remarks' => ['array'],
            'remarks.*' => ['nullable', 'string', 'max:2000'],
            // must fit the comment space on page 2 of the printed form (docs/evaluation-export.md)
            'comment' => [
                'nullable', 'string', 'max:'.self::COMMENT_MAX_CHARS,
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (substr_count(str_replace("\r\n", "\n", (string) $value), "\n") >= self::COMMENT_MAX_LINES) {
                        $fail(__('ความเห็นของผู้บังคับบัญชาเขียนได้ไม่เกิน :max บรรทัด เพื่อให้พอดีกับแบบฟอร์ม', ['max' => self::COMMENT_MAX_LINES]));
                    }
                },
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'between' => __('ระดับที่เลือกไม่ถูกต้อง'),
            'max' => __('ข้อความยาวเกินไป'),
            'comment.max' => __('ความเห็นของผู้บังคับบัญชาเขียนได้ไม่เกิน :max ตัวอักษร เพื่อให้พอดีกับแบบฟอร์ม', ['max' => self::COMMENT_MAX_CHARS]),
        ];
    }
}
