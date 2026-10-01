<?php

namespace App\Http\Requests\Teacher;

use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

/**
 * Draft save of the whole edit page state. Everything is optional here —
 * completeness is checked only when submitting (EvaluationCompleteness).
 * Evidence lists are not listed in the rules; EvaluationFormState keeps only
 * well-formed files stored under the evaluation's own folder.
 */
class UpdateEvaluationRequest extends FormRequest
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
        $form = $this->route('evaluation')->form();
        $level4 = ['nullable', 'integer', 'between:1,4'];
        $count = ['nullable', 'integer', 'min:0', 'max:1000'];
        $days = ['nullable', 'numeric', 'min:0', 'max:366'];
        $text = ['nullable', 'string', 'max:2000'];

        return [
            'general' => ['required', 'array'],
            'general.position_at_eval' => ['nullable', 'string', 'max:255'],
            'general.salary' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            'general.school_name' => ['nullable', 'string', 'max:255'],
            'general.grade_levels' => ['array'],
            'general.grade_levels.*' => ['string', 'in:ม.1,ม.2,ม.3,ม.4,ม.5,ม.6'],
            'general.subjects' => ['array', 'max:30'],
            'general.subjects.*.name' => ['nullable', 'string', 'max:255'],
            'general.subjects.*.code' => ['nullable', 'string', 'max:50'],
            'general.teaching_hours_per_week' => ['nullable', 'numeric', 'min:0', 'max:999'],
            'general.sick_leave_times' => $count,
            'general.sick_leave_days' => $days,
            'general.personal_leave_times' => $count,
            'general.personal_leave_days' => $days,
            'general.other_leave_type' => ['nullable', 'string', 'max:255'],
            'general.other_leave_times' => $count,
            'general.other_leave_days' => $days,
            'general.late_count' => $count,

            'c1.part1' => ['array'],
            'c1.part1.*.code' => ['required', 'string'],
            'c1.part1.*.self' => $level4,
            'c1.part1.*.note' => $text,
            'c1.part2.challenge_title' => ['nullable', 'string', 'max:500'],
            'c1.part2.items' => ['array:'.implode(',', array_keys($form['part2']))],
            'c1.part2.items.*.self' => $level4,
            'c1.part2.achievement.students_total' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'c1.part2.achievement.students_level3_up' => ['nullable', 'integer', 'min:0', 'lte:c1.part2.achievement.students_total'],
            'c1.part2.excellence_works' => ['array', 'max:50'],
            'c1.part2.excellence_works.*.title' => ['nullable', 'string', 'max:500'],
            'c1.part2.excellence_works.*.level' => ['nullable', 'in:'.implode(',', array_keys($form['excellence_levels']))],
            'c1.part2.excellence_works.*.date' => ['nullable', 'date'],
            'c1.part2.excellence_works.*.students' => ['nullable', 'string', 'max:500'],

            'c2.attendance.early_leave_count' => $count,
            'c2.attendance.note' => $text,
            'c2.daily_duty.points' => ['array'],
            'c2.daily_duty.points.*' => ['in:'.implode(',', array_keys($form['c2']['duty_points']))],
            'c2.daily_duty.other_point' => ['nullable', 'string', 'max:255'],
            'c2.daily_duty.days' => ['array'],
            'c2.daily_duty.days.*' => ['in:'.implode(',', array_keys($form['c2']['duty_days']))],
            'c2.daily_duty.assigned_times' => $count,
            'c2.daily_duty.done_times' => $count,
            'c2.assigned_roles' => ['array', 'max:50'],
            'c2.assigned_roles.*.work_category_id' => ['nullable', 'integer', 'exists:work_categories,id'],
            'c2.assigned_roles.*.sub_task_id' => ['nullable', 'integer', 'exists:sub_tasks,id'],
            'c2.assigned_roles.*.role_title' => ['nullable', 'string', 'max:150'],
            'c2.assigned_roles.*.from_order' => ['boolean'],
            'c2.assigned_roles.*.title' => ['nullable', 'string', 'max:255'],
            'c2.assigned_roles.*.role' => ['nullable', 'in:'.implode(',', array_keys($form['c2']['roles']))],
            'c2.contributions' => ['array', 'max:50'],
            'c2.contributions.*.title' => ['nullable', 'string', 'max:500'],
            'c2.contributions.*.detail' => $text,
            'c2.completion_percent' => ['nullable', 'numeric', 'between:0,100'],
            'c2.self' => ['nullable', 'integer', 'between:1,5'],

            'c3.items' => ['array'],
            'c3.items.*.no' => ['required', 'integer'],
            'c3.items.*.self' => $level4,
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'c1.part2.achievement.students_level3_up' => __('จำนวนนักเรียนระดับ 3 ขึ้นไป'),
            'c1.part2.achievement.students_total' => __('จำนวนนักเรียนทั้งหมด'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'c1.part2.achievement.students_level3_up.lte' => __('จำนวนนักเรียนระดับ 3 ขึ้นไปต้องไม่เกินจำนวนนักเรียนทั้งหมด'),
            'between' => __('ค่าที่เลือกไม่ถูกต้อง'),
            'integer' => __('กรุณากรอกเป็นตัวเลขจำนวนเต็ม'),
            'numeric' => __('กรุณากรอกเป็นตัวเลข'),
            'min' => __('ค่าต้องไม่ติดลบ'),
            'max' => __('ข้อมูลยาวหรือมากเกินไป'),
            'in' => __('ค่าที่เลือกไม่ถูกต้อง'),
            'date' => __('วันที่ไม่ถูกต้อง'),
            'exists' => __('ไม่พบงานที่เลือก'),
        ];
    }
}
