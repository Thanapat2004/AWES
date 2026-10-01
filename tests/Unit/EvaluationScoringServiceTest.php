<?php

use App\Services\EvaluationScoringService;

beforeEach(function () {
    $this->scoring = new EvaluationScoringService;
    $this->form = config('evaluation_forms.forms.kso3-2568');
});

/**
 * @return array<string, mixed>
 */
function part1Details(array $form, int $level): array
{
    return ['part1' => collect(EvaluationScoringService::indicatorCodes($form))
        ->mapWithKeys(fn ($code) => [$code => ['self' => $level]])
        ->all()];
}

/**
 * @return array<string, mixed>
 */
function part2Details(int $method, int $quantitative, int $qualitative): array
{
    return ['part2' => ['items' => [
        'method' => ['self' => $method],
        'quantitative' => ['self' => $quantitative],
        'qualitative' => ['self' => $qualitative],
    ]]];
}

it('scores part 1 as the sum of 15 levels', function () {
    expect($this->scoring->part1(part1Details($this->form, 4), $this->form))->toBe(60.0)
        ->and($this->scoring->part1(part1Details($this->form, 3), $this->form))->toBe(45.0)
        ->and($this->scoring->part1([], $this->form))->toBe(0.0);
});

it('converts part 2 from 40 to 20 points', function (array $levels, float $expected) {
    expect($this->scoring->part2(part2Details(...$levels), $this->form))->toBe($expected);
})->with([
    'all 4' => [[4, 4, 4], 20.0],
    'all 3' => [[3, 3, 3], 15.0],
    '4,3,2' => [[4, 3, 2], 16.25],
]);

it('adds part 1 and part 2 into component 1', function () {
    $details = part1Details($this->form, 4) + part2Details(4, 4, 4);

    expect($this->scoring->component1($details, $this->form))->toBe(80.0);
});

it('scores component 2 as level × 2', function () {
    expect($this->scoring->component2(['self' => 5]))->toBe(10.0)
        ->and($this->scoring->component2(['self' => 3]))->toBe(6.0)
        ->and($this->scoring->component2([]))->toBe(0.0);
});

it('scores component 3 as the sum ÷ 4', function () {
    $details = ['items' => array_fill_keys(range(1, 10), ['self' => 3])];

    expect($this->scoring->component3($details, $this->form))->toBe(7.5);
});

it('suggests the component 2 level from the completion percent', function (float $percent, int $level) {
    expect($this->scoring->suggestC2Level($percent, $this->form))->toBe($level);
})->with([
    [0, 1], [19.99, 1], [20, 2], [59.99, 3], [60, 4], [79.99, 4], [80, 5], [100, 5],
]);

it('maps the total to a result level at the boundaries', function (float $total, string $level) {
    expect($this->scoring->resultLevel($total))->toBe($level);
})->with([
    [100, 'ดีเด่น'], [90.00, 'ดีเด่น'], [89.99, 'ดีมาก'], [80, 'ดีมาก'], [70, 'ดี'],
    [60.00, 'พอใช้'], [59.99, 'ปรับปรุง'], [0, 'ปรับปรุง'],
]);

/*
| Worked examples shown to teachers in config('evaluation_forms.forms.kso3-2568.instructions')
| (docs/evaluation-instructions.md). If one of these fails, the help text and the scoring disagree.
*/

it('matches the part 1 examples in the instructions', function () {
    $codes = EvaluationScoringService::indicatorCodes($this->form);
    $mixed = ['part1' => collect($codes)->mapWithKeys(fn ($code, $i) => [$code => ['self' => $i < 5 ? 4 : 3]])->all()];

    expect($this->scoring->part1(part1Details($this->form, 3), $this->form))->toBe(45.0)
        ->and($this->scoring->part1($mixed, $this->form))->toBe(50.0);
});

it('matches the part 2 example in the instructions', function () {
    $details = part2Details(4, 3, 4);

    expect($this->scoring->part2Raw($details, $this->form))->toBe(37.5)
        ->and($this->scoring->part2($details, $this->form))->toBe(18.75);
});

it('matches the component 2 examples in the instructions', function () {
    expect($this->scoring->suggestC2Level(17 / 20 * 100, $this->form))->toBe(5)
        ->and($this->scoring->component2(['self' => 5]))->toBe(10.0)
        ->and($this->scoring->suggestC2Level(65, $this->form))->toBe(4)
        ->and($this->scoring->component2(['self' => 4]))->toBe(8.0);
});

it('matches the component 3 example in the instructions', function () {
    $details = ['items' => collect(range(1, 10))->mapWithKeys(fn ($no) => [$no => ['self' => $no <= 6 ? 4 : 3]])->all()];

    expect($this->scoring->component3Raw($details, $this->form))->toBe(36.0)
        ->and($this->scoring->component3($details, $this->form))->toBe(9.0);
});

it('matches the overall result example in the instructions', function () {
    // องค์ประกอบที่ 1 = 50 + 18.75 · องค์ประกอบที่ 2 = 10 · องค์ประกอบที่ 3 = 9 → 87.75 = ดีมาก
    $total = 50 + 18.75 + 10 + 9;

    expect($total)->toBe(87.75)
        ->and($this->scoring->resultLevel($total))->toBe('ดีมาก');
});

it('has every instruction section and keeps admin-only notes out', function () {
    $instructions = $this->form['instructions'];

    expect(array_keys($instructions))->toBe([
        'overview', 'part1_info', 'c1_part1', 'c1_part2', 'c1_summary', 'c2', 'c3', 'summary', 'result', 'acknowledge',
    ]);

    foreach ($instructions as $key => $section) {
        expect($section)->toHaveKeys(['title', 'summary', 'official'], "section {$key}");
    }

    expect(json_encode($instructions, JSON_UNESCAPED_UNICODE))->not->toContain('หมายเหตุสำหรับผู้ดูแลระบบ')
        ->and($this->form['level_hints']['c1_part1'])->toHaveCount(4)
        ->and($this->form['level_hints']['c2'])->toHaveCount(5);
});
