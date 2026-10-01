<?php

namespace App\Services;

use App\Models\EvaluationComponentScore;
use App\Models\TeacherEvaluation;

/**
 * What is still missing before a teacher may submit (docs/evaluation-form.md §6.4).
 * Error keys use the same paths as the edit page state, so the page can show them next to the field.
 */
class EvaluationCompleteness
{
    /**
     * Step of the edit page that owns an error key.
     */
    public static function stepOf(string $key): int
    {
        return match (true) {
            str_starts_with($key, 'general.') => 1,
            str_starts_with($key, 'c1.part1.') => 2,
            str_starts_with($key, 'c1.') => 3,
            str_starts_with($key, 'c2.') => 4,
            str_starts_with($key, 'c3.') => 5,
            default => 6,
        };
    }

    /**
     * @return array<string, string>
     */
    public function errors(TeacherEvaluation $evaluation, bool $certified = true): array
    {
        $errors = $this->generalErrors($evaluation);

        foreach ($evaluation->componentScores as $component) {
            $errors += $this->componentErrors($component);
        }

        if (! $certified) {
            $errors['certify'] = __('กรุณาติ๊กรับรองว่าได้ประเมินตนเองตรงตามความเป็นจริง');
        }

        return $errors;
    }

    /**
     * What the ผู้อำนวยการ still has to fill before finalizing (docs/supervisor.md §6.2).
     *
     * @return array<string, string>
     */
    public function supervisorErrors(TeacherEvaluation $evaluation): array
    {
        $form = $evaluation->form();
        $errors = [];
        $c1 = $evaluation->component(1)?->details ?? [];
        $c2 = $evaluation->component(2)?->details ?? [];
        $c3 = $evaluation->component(3)?->details ?? [];

        foreach (EvaluationScoringService::indicatorCodes($form) as $index => $code) {
            if (! $this->levelSet($c1['part1'][$code]['supervisor'] ?? null)) {
                $errors["c1.part1.{$index}.supervisor"] = __('ตัวชี้วัด :code: กรุณาเลือกระดับของผู้บังคับบัญชา', ['code' => $code]);
            }
        }

        foreach ($form['part2'] as $key => $item) {
            if (! $this->levelSet($c1['part2']['items'][$key]['supervisor'] ?? null)) {
                $errors["c1.part2.items.{$key}.supervisor"] = __(':title: กรุณาเลือกระดับของผู้บังคับบัญชา', ['title' => $item['title']]);
            }
        }

        if (! $this->levelSet($c2['supervisor'] ?? null)) {
            $errors['c2.supervisor'] = __('องค์ประกอบที่ 2: กรุณาเลือกระดับของผู้บังคับบัญชา');
        }

        foreach (array_keys($form['c3']) as $index => $no) {
            if (! $this->levelSet($c3['items'][$no]['supervisor'] ?? null)) {
                $errors["c3.items.{$index}.supervisor"] = __('องค์ประกอบที่ 3 ข้อ :no: กรุณาเลือกระดับของผู้บังคับบัญชา', ['no' => $no]);
            }
        }

        if (blank($evaluation->result?->supervisor_comment)) {
            $errors['comment'] = __('กรุณากรอกความเห็นของผู้บังคับบัญชา (3.2.2)');
        }

        return $errors;
    }

    /**
     * Completion per step (1–6) plus the part 1 counter shown in the stepper.
     *
     * @return array{steps: array<int, bool>, part1Done: int, part1Total: int}
     */
    public function progress(TeacherEvaluation $evaluation): array
    {
        $steps = array_fill(1, 5, true);

        foreach (array_keys($this->errors($evaluation)) as $key) {
            $steps[self::stepOf($key)] = false;
        }

        $form = $evaluation->form();
        $part1 = $evaluation->component(1)?->details['part1'] ?? [];
        $codes = EvaluationScoringService::indicatorCodes($form);

        return [
            'steps' => $steps,
            'part1Done' => collect($codes)->filter(fn (string $code) => $this->levelSet($part1[$code]['self'] ?? null) && ! empty($part1[$code]['evidence']))->count(),
            'part1Total' => count($codes),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function componentErrors(EvaluationComponentScore $component): array
    {
        $details = $component->details ?? [];
        $form = $component->teacherEvaluation->form();

        return match ($component->component_no) {
            1 => $this->component1Errors($details, $form),
            2 => $this->component2Errors($details),
            3 => $this->component3Errors($details, $form),
            default => [],
        };
    }

    /**
     * @return array<string, string>
     */
    private function generalErrors(TeacherEvaluation $evaluation): array
    {
        $errors = [];
        $required = [
            'position_at_eval' => __('กรุณากรอกตำแหน่ง'),
            'school_name' => __('กรุณากรอกสถานศึกษา'),
            // "สอนระดับชั้น" is a line of the official form (ส่วนที่ ๑)
            'grade_levels_taught' => __('กรุณาเลือกระดับชั้นที่สอนอย่างน้อย 1 ระดับ'),
            'subjects_taught' => __('กรุณาเพิ่มวิชาที่สอนอย่างน้อย 1 วิชา'),
            'teaching_hours_per_week' => __('กรุณากรอกชั่วโมงการสอนต่อสัปดาห์'),
        ];

        foreach ($required as $field => $message) {
            if (blank($evaluation->{$field})) {
                $errors[match ($field) {
                    'subjects_taught' => 'general.subjects',
                    'grade_levels_taught' => 'general.grade_levels',
                    default => "general.{$field}",
                }] = $message;
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     * @return array<string, string>
     */
    private function component1Errors(array $details, array $form): array
    {
        $errors = [];

        foreach (EvaluationScoringService::indicatorCodes($form) as $index => $code) {
            $answer = $details['part1'][$code] ?? [];

            if (! $this->levelSet($answer['self'] ?? null)) {
                $errors["c1.part1.{$index}.self"] = __('ตัวชี้วัด :code: กรุณาเลือกระดับ', ['code' => $code]);
            }

            if (empty($answer['evidence'])) {
                $errors["c1.part1.{$index}.evidence"] = __('ตัวชี้วัด :code: กรุณาแนบหลักฐานอย่างน้อย 1 ไฟล์', ['code' => $code]);
            }
        }

        $part2 = $details['part2'] ?? [];

        if (blank($part2['challenge_title'] ?? null)) {
            $errors['c1.part2.challenge_title'] = __('กรุณากรอกชื่อประเด็นท้าทาย');
        }

        foreach ($form['part2'] as $key => $item) {
            if (! $this->levelSet($part2['items'][$key]['self'] ?? null)) {
                $errors["c1.part2.items.{$key}.self"] = __(':title: กรุณาเลือกระดับ', ['title' => $item['title']]);
            }
        }

        $achievement = $part2['achievement'] ?? [];

        if (empty($achievement['students_total'])) {
            $errors['c1.part2.achievement.students_total'] = __('กรุณากรอกจำนวนนักเรียนทั้งหมด');
        }

        if (empty($achievement['evidence'])) {
            $errors['c1.part2.achievement.evidence'] = __('กรุณาแนบหลักฐานผลสัมฤทธิ์ (ปพ.5 / รายงานผลสัมฤทธิ์)');
        }

        foreach ($part2['excellence_works'] ?? [] as $index => $work) {
            $no = $index + 1;

            if (blank($work['title'] ?? null)) {
                $errors["c1.part2.excellence_works.{$index}.title"] = __('ผลงานรายการที่ :no: กรุณากรอกชื่อผลงาน', ['no' => $no]);
            }

            if (empty($work['evidence'])) {
                $errors["c1.part2.excellence_works.{$index}.evidence"] = __('ผลงานรายการที่ :no: กรุณาแนบเกียรติบัตร', ['no' => $no]);
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $details
     * @return array<string, string>
     */
    private function component2Errors(array $details): array
    {
        $errors = [];
        $fromOrder = false;

        foreach ($details['assigned_roles'] ?? [] as $index => $role) {
            $no = $index + 1;

            if (blank($role['title'] ?? null)) {
                $errors["c2.assigned_roles.{$index}.title"] = __('งานที่ได้รับมอบหมายรายการที่ :no: กรุณาระบุงาน', ['no' => $no]);
            }

            if (($role['from_order'] ?? false) === true) {
                $fromOrder = true;
            } elseif (empty($role['evidence'])) {
                $errors["c2.assigned_roles.{$index}.evidence"] = __('งานที่ได้รับมอบหมายรายการที่ :no: กรุณาแนบคำสั่งแต่งตั้ง', ['no' => $no]);
            }
        }

        // One file of the school's order covers every row taken from it.
        if ($fromOrder && empty($details['order_evidence'])) {
            $errors['c2.order_evidence'] = __('งานที่ได้รับมอบหมาย: กรุณาแนบไฟล์คำสั่งแต่งตั้งของโรงเรียน');
        }

        if (! $this->levelSet($details['self'] ?? null)) {
            $errors['c2.self'] = __('องค์ประกอบที่ 2: กรุณาเลือกระดับการประเมินตนเอง');
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     * @return array<string, string>
     */
    private function component3Errors(array $details, array $form): array
    {
        $errors = [];

        foreach (array_keys($form['c3']) as $index => $no) {
            if (! $this->levelSet($details['items'][$no]['self'] ?? null)) {
                $errors["c3.items.{$index}.self"] = __('องค์ประกอบที่ 3 ข้อ :no: กรุณาเลือกระดับ', ['no' => $no]);
            }
        }

        return $errors;
    }

    private function levelSet(mixed $level): bool
    {
        return is_int($level) && $level > 0;
    }
}
