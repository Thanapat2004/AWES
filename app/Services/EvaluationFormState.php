<?php

namespace App\Services;

use App\Models\TeacherEvaluation;

/**
 * Converts between the edit page state and the stored columns + `details` JSON.
 *
 * The page sends lists (part1, c3 items) instead of maps keyed by "1.1" so that
 * Laravel validation paths never contain indicator codes with dots.
 * Only self-side values are taken from input — supervisor values always come
 * from what is already stored.
 */
class EvaluationFormState
{
    public function __construct(private OrderDuties $orderDuties) {}

    /**
     * @return array<string, mixed>
     */
    public function toState(TeacherEvaluation $evaluation): array
    {
        $form = $evaluation->form();
        $c1 = $evaluation->component(1)?->details ?? [];
        $c2 = $evaluation->component(2)?->details ?? [];
        $c3 = $evaluation->component(3)?->details ?? [];
        $part2 = $c1['part2'] ?? [];

        return [
            'general' => [
                'position_at_eval' => $evaluation->position_at_eval,
                'salary' => $evaluation->salary,
                'school_name' => $evaluation->school_name,
                'grade_levels' => self::splitList($evaluation->grade_levels_taught),
                'subjects' => self::parseSubjects($evaluation->subjects_taught),
                'teaching_hours_per_week' => $evaluation->teaching_hours_per_week,
                'sick_leave_times' => $evaluation->sick_leave_times,
                'sick_leave_days' => $evaluation->sick_leave_days,
                'personal_leave_times' => $evaluation->personal_leave_times,
                'personal_leave_days' => $evaluation->personal_leave_days,
                'other_leave_type' => $evaluation->other_leave_type,
                'other_leave_times' => $evaluation->other_leave_times,
                'other_leave_days' => $evaluation->other_leave_days,
                'late_count' => $evaluation->late_count,
            ],
            'c1' => [
                'part1' => collect(EvaluationScoringService::indicatorCodes($form))->map(fn (string $code) => [
                    'code' => $code,
                    'self' => $c1['part1'][$code]['self'] ?? null,
                    'supervisor' => $c1['part1'][$code]['supervisor'] ?? null,
                    'note' => $c1['part1'][$code]['note'] ?? '',
                    'evidence' => $c1['part1'][$code]['evidence'] ?? [],
                ])->all(),
                'part2' => [
                    'challenge_title' => $part2['challenge_title'] ?? '',
                    'items' => collect($form['part2'])->map(fn (array $item, string $key) => [
                        'self' => $part2['items'][$key]['self'] ?? null,
                        'supervisor' => $part2['items'][$key]['supervisor'] ?? null,
                        'evidence' => $part2['items'][$key]['evidence'] ?? [],
                    ])->all(),
                    'achievement' => [
                        'students_total' => $part2['achievement']['students_total'] ?? null,
                        'students_level3_up' => $part2['achievement']['students_level3_up'] ?? null,
                        'evidence' => $part2['achievement']['evidence'] ?? [],
                    ],
                    'excellence_works' => $part2['excellence_works'] ?? [],
                ],
            ],
            'c2' => [
                'attendance' => [
                    'early_leave_count' => $c2['attendance']['early_leave_count'] ?? 0,
                    'note' => $c2['attendance']['note'] ?? '',
                ],
                'daily_duty' => [
                    'points' => $c2['daily_duty']['points'] ?? [],
                    'other_point' => $c2['daily_duty']['other_point'] ?? '',
                    'days' => $c2['daily_duty']['days'] ?? [],
                    'assigned_times' => $c2['daily_duty']['assigned_times'] ?? null,
                    'done_times' => $c2['daily_duty']['done_times'] ?? null,
                    'evidence' => $c2['daily_duty']['evidence'] ?? [],
                ],
                'assigned_roles' => $this->assignedRoles($evaluation, $c2['assigned_roles'] ?? []),
                'order_evidence' => $c2['order_evidence'] ?? [],
                'contributions' => $c2['contributions'] ?? [],
                'completion_percent' => $c2['completion_percent'] ?? null,
                'self' => $c2['self'] ?? null,
                'supervisor' => $c2['supervisor'] ?? null,
            ],
            'c3' => [
                'items' => collect(array_keys($form['c3']))->map(fn (int $no) => [
                    'no' => $no,
                    'self' => $c3['items'][$no]['self'] ?? null,
                    'supervisor' => $c3['items'][$no]['supervisor'] ?? null,
                ])->all(),
            ],
        ];
    }

    /**
     * Save validated page state. Unknown indicator keys are dropped; evidence must live under this evaluation's folder.
     *
     * @param  array<string, mixed>  $state
     */
    public function save(TeacherEvaluation $evaluation, array $state): void
    {
        $form = $evaluation->form();
        $general = $state['general'] ?? [];

        $evaluation->fill([
            'position_at_eval' => $general['position_at_eval'] ?? null,
            'salary' => $general['salary'] ?? null,
            'school_name' => $general['school_name'] ?? null,
            'grade_levels_taught' => self::joinList($general['grade_levels'] ?? []),
            'subjects_taught' => self::joinSubjects($general['subjects'] ?? []),
            'teaching_hours_per_week' => $general['teaching_hours_per_week'] ?? null,
            'sick_leave_times' => $general['sick_leave_times'] ?? 0,
            'sick_leave_days' => $general['sick_leave_days'] ?? 0,
            'personal_leave_times' => $general['personal_leave_times'] ?? 0,
            'personal_leave_days' => $general['personal_leave_days'] ?? 0,
            'other_leave_type' => $general['other_leave_type'] ?? null,
            'other_leave_times' => $general['other_leave_times'] ?? 0,
            'other_leave_days' => $general['other_leave_days'] ?? 0,
            'late_count' => $general['late_count'] ?? 0,
        ])->save();

        $evidence = fn (?array $files) => $this->evidence($evaluation, $files ?? []);

        if ($component = $evaluation->component(1)) {
            $old = $component->details ?? [];
            $input = $state['c1'] ?? [];
            $byCode = collect($input['part1'] ?? [])->keyBy('code');

            $part1 = [];
            foreach (EvaluationScoringService::indicatorCodes($form) as $code) {
                $part1[$code] = [
                    'self' => $byCode[$code]['self'] ?? null,
                    'supervisor' => $old['part1'][$code]['supervisor'] ?? null,
                    'note' => (string) ($byCode[$code]['note'] ?? ''),
                    'evidence' => $evidence($byCode[$code]['evidence'] ?? []),
                ];
            }

            $items = [];
            foreach (array_keys($form['part2']) as $key) {
                $items[$key] = [
                    'self' => $input['part2']['items'][$key]['self'] ?? null,
                    'supervisor' => $old['part2']['items'][$key]['supervisor'] ?? null,
                    'evidence' => $evidence($input['part2']['items'][$key]['evidence'] ?? []),
                ];
            }

            $achievementInput = $input['part2']['achievement'] ?? [];
            $total = (int) ($achievementInput['students_total'] ?? 0);
            $level3 = (int) ($achievementInput['students_level3_up'] ?? 0);
            $target = (float) ($evaluation->period->academicYear->achievement_target_percent ?? 68);
            $percent = $total > 0 ? round($level3 / $total * 100, 2) : null;

            $component->details = [
                'part1' => $part1,
                'part2' => [
                    'challenge_title' => (string) ($input['part2']['challenge_title'] ?? ''),
                    'items' => $items,
                    'achievement' => [
                        'students_total' => $total ?: null,
                        'students_level3_up' => $achievementInput['students_level3_up'] ?? null,
                        'percent' => $percent,
                        'target_percent' => $target,
                        'met' => $percent !== null && $percent >= $target,
                        'evidence' => $evidence($achievementInput['evidence'] ?? []),
                    ],
                    'excellence_works' => collect($input['part2']['excellence_works'] ?? [])->map(fn (array $work) => [
                        'title' => (string) ($work['title'] ?? ''),
                        'level' => array_key_exists($work['level'] ?? '', $form['excellence_levels']) ? $work['level'] : 'regional',
                        'date' => $work['date'] ?? null,
                        'students' => (string) ($work['students'] ?? ''),
                        'evidence' => $evidence($work['evidence'] ?? []),
                    ])->values()->all(),
                ],
            ];
            $component->save();
        }

        if ($component = $evaluation->component(2)) {
            $old = $component->details ?? [];
            $input = $state['c2'] ?? [];
            $duty = $input['daily_duty'] ?? [];

            $component->details = [
                'attendance' => [
                    'late_count' => $evaluation->late_count,
                    'early_leave_count' => (int) ($input['attendance']['early_leave_count'] ?? 0),
                    'note' => (string) ($input['attendance']['note'] ?? ''),
                ],
                'daily_duty' => [
                    'points' => array_values(array_intersect($duty['points'] ?? [], array_keys($form['c2']['duty_points']))),
                    'other_point' => (string) ($duty['other_point'] ?? ''),
                    'days' => array_values(array_intersect($duty['days'] ?? [], array_keys($form['c2']['duty_days']))),
                    'assigned_times' => $duty['assigned_times'] ?? null,
                    'done_times' => $duty['done_times'] ?? null,
                    'evidence' => $evidence($duty['evidence'] ?? []),
                ],
                'assigned_roles' => collect($input['assigned_roles'] ?? [])->map(fn (array $role) => [
                    'work_category_id' => $role['work_category_id'] ?? null,
                    'sub_task_id' => $role['sub_task_id'] ?? null,
                    'title' => (string) ($role['title'] ?? ''),
                    'role' => array_key_exists($role['role'] ?? '', $form['c2']['roles']) ? $role['role'] : 'member',
                    'role_title' => (string) ($role['role_title'] ?? ''),
                    'from_order' => (bool) ($role['from_order'] ?? false),
                    // rows from the order are covered by the one order_evidence file
                    'evidence' => ($role['from_order'] ?? false) ? [] : $evidence($role['evidence'] ?? []),
                ])->values()->all(),
                'order_evidence' => $evidence($input['order_evidence'] ?? []),
                'contributions' => collect($input['contributions'] ?? [])->map(fn (array $item) => [
                    'title' => (string) ($item['title'] ?? ''),
                    'detail' => (string) ($item['detail'] ?? ''),
                    'evidence' => $evidence($item['evidence'] ?? []),
                ])->values()->all(),
                'completion_percent' => $input['completion_percent'] ?? null,
                'self' => $input['self'] ?? null,
                'supervisor' => $old['supervisor'] ?? null,
            ];
            $component->save();
        }

        if ($component = $evaluation->component(3)) {
            $old = $component->details ?? [];
            $byNo = collect($state['c3']['items'] ?? [])->keyBy('no');

            $items = [];
            foreach (array_keys($form['c3']) as $no) {
                $items[$no] = [
                    'self' => $byNo[$no]['self'] ?? null,
                    'supervisor' => $old['items'][$no]['supervisor'] ?? null,
                ];
            }

            $component->details = ['items' => $items];
            $component->save();
        }
    }

    /**
     * Supervisor side: only the `supervisor` levels, the per-component remarks and the overall
     * comment are taken from input — the teacher's answers are never touched.
     *
     * @param  array<string, mixed>  $input
     */
    public function saveSupervisor(TeacherEvaluation $evaluation, array $input): void
    {
        $form = $evaluation->form();
        $level = fn ($value, int $max) => is_int($value) && $value >= 1 && $value <= $max ? $value : null;
        $remarks = $input['remarks'] ?? [];

        foreach ($evaluation->componentScores as $component) {
            $details = $component->details ?? [];

            if ($component->component_no === 1) {
                $byCode = collect($input['c1']['part1'] ?? [])->keyBy('code');
                foreach (EvaluationScoringService::indicatorCodes($form) as $code) {
                    $details['part1'][$code]['supervisor'] = $level($byCode[$code]['supervisor'] ?? null, 4);
                }
                foreach (array_keys($form['part2']) as $key) {
                    $details['part2']['items'][$key]['supervisor'] = $level($input['c1']['part2']['items'][$key]['supervisor'] ?? null, 4);
                }
            } elseif ($component->component_no === 2) {
                $details['supervisor'] = $level($input['c2']['supervisor'] ?? null, 5);
            } elseif ($component->component_no === 3) {
                $byNo = collect($input['c3']['items'] ?? [])->keyBy('no');
                foreach (array_keys($form['c3']) as $no) {
                    $details['items'][$no]['supervisor'] = $level($byNo[$no]['supervisor'] ?? null, 4);
                }
            }

            $component->details = $details;
            $component->supervisor_remark = isset($remarks[$component->component_no])
                ? mb_substr((string) $remarks[$component->component_no], 0, 2000)
                : $component->supervisor_remark;
            $component->save();
        }

        if (array_key_exists('comment', $input)) {
            $evaluation->result()->updateOrCreate([], [
                'supervisor_comment' => $input['comment'] !== null ? mb_substr((string) $input['comment'], 0, 5000) : null,
            ]);
        }
    }

    /**
     * Keep only files uploaded for this evaluation.
     *
     * @param  array<int, mixed>  $files
     * @return list<array{path: string, name: string, size: int}>
     */
    private function evidence(TeacherEvaluation $evaluation, array $files): array
    {
        $prefix = self::evidenceFolder($evaluation).'/';

        return collect($files)
            ->filter(fn ($file) => is_array($file) && is_string($file['path'] ?? null)
                && str_starts_with($file['path'], $prefix) && ! str_contains($file['path'], '..'))
            ->map(fn (array $file) => [
                'path' => $file['path'],
                'name' => mb_substr((string) ($file['name'] ?? basename($file['path'])), 0, 255),
                'size' => (int) ($file['size'] ?? 0),
            ])
            ->values()
            ->all();
    }

    public static function evidenceFolder(TeacherEvaluation $evaluation): string
    {
        return "evidence/{$evaluation->id}";
    }

    /**
     * @return list<string>
     */
    private static function splitList(?string $value): array
    {
        return $value ? array_values(array_filter(array_map('trim', explode(',', $value)))) : [];
    }

    /**
     * @param  array<int, string>  $values
     */
    private static function joinList(array $values): ?string
    {
        return $values ? implode(', ', $values) : null;
    }

    /**
     * subjects_taught is stored as "ชื่อวิชา (รหัส)" lines.
     *
     * @return list<array{name: string, code: string}>
     */
    public static function parseSubjects(?string $value): array
    {
        return collect(preg_split('/\R/u', (string) $value))
            ->map(fn (string $line) => trim($line))
            ->filter()
            ->map(fn (string $line) => preg_match('/^(.*?)\s*\(([^()]*)\)$/u', $line, $m)
                ? ['name' => $m[1], 'code' => $m[2]]
                : ['name' => $line, 'code' => ''])
            ->values()
            ->all();
    }

    /**
     * @param  array<int, array{name?: string|null, code?: string|null}>  $subjects
     */
    private static function joinSubjects(array $subjects): ?string
    {
        $lines = collect($subjects)
            ->map(fn (array $s) => trim((string) ($s['name'] ?? '')).(filled($s['code'] ?? null) ? ' ('.trim($s['code']).')' : ''))
            ->filter()
            ->all();

        return $lines ? implode("\n", $lines) : null;
    }

    /**
     * Stored ข้อ ค) rows; when the teacher has not filled anything yet (none, or only blank rows)
     * the duties from the school's appointment order are filled in instead.
     *
     * @param  list<array<string, mixed>>  $stored
     * @return list<array<string, mixed>>
     */
    private function assignedRoles(TeacherEvaluation $evaluation, array $stored): array
    {
        $rows = array_map(fn (array $role) => [
            'work_category_id' => $role['work_category_id'] ?? null,
            'sub_task_id' => $role['sub_task_id'] ?? null,
            'title' => $role['title'] ?? '',
            'role' => $role['role'] ?? 'member',
            'role_title' => $role['role_title'] ?? '',
            'from_order' => (bool) ($role['from_order'] ?? false),
            'evidence' => $role['evidence'] ?? [],
        ], $stored);

        $blank = collect($rows)->every(fn (array $role) => $role['sub_task_id'] === null
            && blank($role['title']) && $role['evidence'] === []);

        if ($blank && $evaluation->isEditable()) {
            return $this->orderDuties->rows($evaluation) ?: $rows;
        }

        return $rows;
    }
}
