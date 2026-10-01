<?php

use App\Models\TeacherEvaluation;
use App\Services\EvaluationFormState;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind different classes or traits.
|
*/

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

// Unit tests need the container for config() but no database
pest()->extend(TestCase::class)
    ->in('Unit');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

/**
 * Edit-page state with every self-assessed item filled and all required evidence attached.
 *
 * @return array<string, mixed>
 */
function completeState(TeacherEvaluation $evaluation): array
{
    $evaluation->load(['componentScores', 'period.academicYear', 'teacher']);
    $state = app(EvaluationFormState::class)->toState($evaluation);
    $folder = EvaluationFormState::evidenceFolder($evaluation);
    $file = function (string $name) use ($folder) {
        Storage::disk('public')->put("{$folder}/{$name}", 'x');

        return [['path' => "{$folder}/{$name}", 'name' => $name, 'size' => 1]];
    };

    $state['general'] = array_merge($state['general'], [
        'position_at_eval' => 'ครู',
        'school_name' => 'โรงเรียนพานพิทยาคม',
        'grade_levels' => ['ม.4', 'ม.5'],
        'subjects' => [['name' => 'ไมโครคอนโทรลเลอร์', 'code' => 'ว32287']],
        'teaching_hours_per_week' => 19,
    ]);

    foreach ($state['c1']['part1'] as $i => $answer) {
        $state['c1']['part1'][$i]['self'] = 4;
        $state['c1']['part1'][$i]['evidence'] = $file("p1-{$i}.pdf");
    }

    $state['c1']['part2']['challenge_title'] = 'ประเด็นท้าทาย';
    foreach (array_keys($state['c1']['part2']['items']) as $key) {
        $state['c1']['part2']['items'][$key]['self'] = 3;
    }
    $state['c1']['part2']['achievement'] = ['students_total' => 120, 'students_level3_up' => 90, 'evidence' => $file('pp5.pdf')];

    $state['c2']['self'] = 5;

    foreach ($state['c3']['items'] as $i => $item) {
        $state['c3']['items'][$i]['self'] = 3;
    }

    return $state;
}
