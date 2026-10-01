<?php

namespace App\Services;

use App\Models\TeacherEvaluation;

/**
 * Scoring rules of แบบประเมินผลการปฏิบัติงาน (docs/evaluation-form.md §2–5).
 * Pure functions over the `details` JSON so they can be unit tested without a database.
 * $side is 'self' or 'supervisor'. Missing levels count as 0.
 */
class EvaluationScoringService
{
    /**
     * องค์ประกอบที่ 1 ตอนที่ 1: sum of 15 levels (full 60).
     *
     * @param  array<string, mixed>  $details  component 1 details
     * @param  array<string, mixed>  $form
     */
    public function part1(array $details, array $form, string $side = 'self'): float
    {
        $sum = 0;

        foreach (self::indicatorCodes($form) as $code) {
            $sum += (int) ($details['part1'][$code][$side] ?? 0);
        }

        return round($sum, 2);
    }

    /**
     * องค์ประกอบที่ 1 ตอนที่ 2 before conversion: level 4/3/2/1 = full × 1/.75/.5/.25 (full 40).
     *
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     */
    public function part2Raw(array $details, array $form, string $side = 'self'): float
    {
        $sum = 0;

        foreach ($form['part2'] as $key => $item) {
            $level = (int) ($details['part2']['items'][$key][$side] ?? 0);
            $sum += $item['full_score'] * $level / 4;
        }

        return round($sum, 2);
    }

    /**
     * ตอนที่ 2 converted to 20 points (× 20 ÷ 40).
     *
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     */
    public function part2(array $details, array $form, string $side = 'self'): float
    {
        return round($this->part2Raw($details, $form, $side) * 20 / 40, 2);
    }

    /**
     * องค์ประกอบที่ 1 (full 80).
     *
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     */
    public function component1(array $details, array $form, string $side = 'self'): float
    {
        return round($this->part1($details, $form, $side) + $this->part2($details, $form, $side), 2);
    }

    /**
     * องค์ประกอบที่ 2: level (1–5) × 2 (full 10).
     *
     * @param  array<string, mixed>  $details
     */
    public function component2(array $details, string $side = 'self'): float
    {
        return round((int) ($details[$side] ?? 0) * 2, 2);
    }

    /**
     * องค์ประกอบที่ 3 before conversion: sum of 10 levels (full 40).
     *
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     */
    public function component3Raw(array $details, array $form, string $side = 'self'): float
    {
        $sum = 0;

        foreach (array_keys($form['c3']) as $no) {
            $sum += (int) ($details['items'][$no][$side] ?? 0);
        }

        return round($sum, 2);
    }

    /**
     * องค์ประกอบที่ 3: sum ÷ 4 (full 10).
     *
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $form
     */
    public function component3(array $details, array $form, string $side = 'self'): float
    {
        return round($this->component3Raw($details, $form, $side) / 4, 2);
    }

    /**
     * Suggested องค์ประกอบที่ 2 level for a completion percent (docs §3).
     *
     * @param  array<string, mixed>  $form
     */
    public function suggestC2Level(float $percent, array $form): int
    {
        $level = 1;

        foreach ($form['c2']['levels'] as $candidate => $definition) {
            if ($percent >= $definition['min']) {
                $level = $candidate;
            }
        }

        return $level;
    }

    public function resultLevel(float $total): string
    {
        foreach (config('evaluation_forms.result_levels') as $level) {
            if (round($total, 2) >= $level['min']) {
                return $level['label'];
            }
        }

        return 'ปรับปรุง';
    }

    /**
     * Write self/supervisor scores of the 3 components and return the totals.
     *
     * @return array{self: float, supervisor: float|null}
     */
    public function apply(TeacherEvaluation $evaluation): array
    {
        $form = $evaluation->form();
        $totals = ['self' => 0.0, 'supervisor' => null];

        foreach ($evaluation->componentScores as $component) {
            $details = $component->details ?? [];

            foreach (['self', 'supervisor'] as $side) {
                [$raw, $score] = match ($component->component_no) {
                    1 => [$this->part1($details, $form, $side) + $this->part2Raw($details, $form, $side), $this->component1($details, $form, $side)],
                    2 => [(float) ($details[$side] ?? 0), $this->component2($details, $side)],
                    3 => [$this->component3Raw($details, $form, $side), $this->component3($details, $form, $side)],
                };

                $hasSupervisor = $side === 'supervisor' && $this->hasSupervisorLevels($details);

                if ($side === 'self') {
                    $component->self_raw_score = $raw;
                    $component->self_score = $score;
                    $totals['self'] += $score;
                } elseif ($hasSupervisor) {
                    $component->supervisor_raw_score = $raw;
                    $component->supervisor_score = $score;
                    $totals['supervisor'] = ($totals['supervisor'] ?? 0) + $score;
                }
            }

            $component->save();
        }

        return [
            'self' => round($totals['self'], 2),
            'supervisor' => $totals['supervisor'] === null ? null : round($totals['supervisor'], 2),
        ];
    }

    /**
     * @param  array<string, mixed>  $form
     * @return list<string>
     */
    public static function indicatorCodes(array $form): array
    {
        return collect($form['part1'])
            ->flatMap(fn (array $domain) => array_column($domain['indicators'], 'code'))
            ->all();
    }

    /**
     * @param  array<string, mixed>  $details
     */
    private function hasSupervisorLevels(array $details): bool
    {
        $found = false;

        array_walk_recursive($details, function ($value, $key) use (&$found) {
            if ($key === 'supervisor' && $value !== null) {
                $found = true;
            }
        });

        return $found;
    }
}
