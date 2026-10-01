<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Services\EvaluationFormState;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
});

function teacherWithOpenPeriod(): array
{
    $teacher = Teacher::factory()->create();

    return [$teacher, EvaluationPeriod::factory()->open()->create()];
}

test('a teacher creates one evaluation per period', function () {
    [$teacher] = teacherWithOpenPeriod();

    $this->actingAs($teacher->user)->post(route('teacher.evaluations.store'))->assertRedirect();
    $this->actingAs($teacher->user)->post(route('teacher.evaluations.store'))->assertRedirect();

    expect($teacher->evaluations()->count())->toBe(1)
        ->and($teacher->evaluations()->first()->componentScores()->count())->toBe(3);
});

test('store without an open period does not create anything', function () {
    $teacher = Teacher::factory()->create();

    $this->actingAs($teacher->user)->post(route('teacher.evaluations.store'))->assertRedirect();

    expect(TeacherEvaluation::count())->toBe(0);
});

test('the edit page renders the form', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);

    $this->actingAs($teacher->user)
        ->get(route('teacher.evaluations.edit', $evaluation))
        ->assertInertia(fn ($page) => $page
            ->component('teacher/evaluations/edit')
            ->has('state.c1.part1', 15)
            ->has('state.c3.items', 10)
            ->where('progress.part1Done', 0));
});

test('a teacher cannot open or change another teacher\'s evaluation', function () {
    $evaluation = TeacherEvaluation::factory()->create();
    $other = Teacher::factory()->create();

    $this->actingAs($other->user)->get(route('teacher.evaluations.edit', $evaluation))->assertForbidden();
    $this->actingAs($other->user)->put(route('teacher.evaluations.update', $evaluation), ['general' => []])->assertForbidden();
    $this->actingAs($other->user)->post(route('teacher.evaluations.evidence.store', $evaluation), [
        'file' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf'),
    ])->assertForbidden();
});

test('draft save keeps self answers and never overwrites supervisor values', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $evaluation->componentScores()->where('component_no', 2)->update(['details' => json_encode(['supervisor' => 4])]);

    $state = completeState($evaluation);
    $state['c2']['supervisor'] = 1;
    $state['c1']['part1'][0]['evidence'][] = ['path' => 'evidence/999/x.pdf', 'name' => 'x.pdf', 'size' => 1];

    $this->actingAs($teacher->user)->put(route('teacher.evaluations.update', $evaluation), $state)->assertRedirect();

    $evaluation->refresh();
    expect($evaluation->component(2)->details['self'])->toBe(5)
        ->and($evaluation->component(2)->details['supervisor'])->toBe(4)
        ->and($evaluation->component(1)->details['part1']['1.1']['evidence'])->toHaveCount(1)
        ->and($evaluation->subjects_taught)->toBe('ไมโครคอนโทรลเลอร์ (ว32287)');
});

test('submitting an incomplete evaluation returns errors per field', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $state = app(EvaluationFormState::class)->toState($evaluation->load('componentScores', 'period.academicYear'));

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), [...$state, 'certify' => false])
        ->assertSessionHasErrors(['general.position_at_eval', 'c1.part1.0.self', 'c1.part1.0.evidence', 'c2.self', 'c3.items.0.self', 'certify']);

    expect($evaluation->refresh()->status)->toBe(EvaluationStatus::Draft);
});

test('a complete evaluation is submitted with server-side scores', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), [...completeState($evaluation), 'certify' => true])
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('teacher.dashboard'));

    $evaluation->refresh()->load('componentScores', 'result');

    // part1 60 + part2 (15+7.5+7.5)×20/40 = 15 → 75; c2 10; c3 7.5 → 92.5
    expect($evaluation->status)->toBe(EvaluationStatus::Submitted)
        ->and((float) $evaluation->component(1)->self_score)->toBe(75.0)
        ->and((float) $evaluation->component(2)->self_score)->toBe(10.0)
        ->and((float) $evaluation->component(3)->self_score)->toBe(7.5)
        ->and((float) $evaluation->result->total_self_score)->toBe(92.5)
        ->and($evaluation->result->self_signed_date->isToday())->toBeTrue();
});

test('a submitted evaluation can no longer be edited', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create([
        'period_id' => $period->id,
        'status' => EvaluationStatus::Submitted,
    ]);

    $this->actingAs($teacher->user)->put(route('teacher.evaluations.update', $evaluation), ['general' => []])->assertForbidden();
    $this->actingAs($teacher->user)->get(route('teacher.evaluations.edit', $evaluation))
        ->assertRedirect(route('teacher.evaluations.show', $evaluation));
});

test('evidence upload accepts allowed files and rejects others', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $url = route('teacher.evaluations.evidence.store', $evaluation);

    $response = $this->actingAs($teacher->user)
        ->postJson($url, ['file' => UploadedFile::fake()->create('plan.pdf', 100, 'application/pdf')])
        ->assertCreated();
    Storage::disk('public')->assertExists($response->json('path'));
    expect($response->json('path'))->toStartWith("evidence/{$evaluation->id}/");

    $this->actingAs($teacher->user)
        ->postJson($url, ['file' => UploadedFile::fake()->create('virus.exe', 10)])
        ->assertUnprocessable();

    $this->actingAs($teacher->user)
        ->postJson($url, ['file' => UploadedFile::fake()->create('big.pdf', 10241, 'application/pdf')])
        ->assertUnprocessable();
});

test('the dashboard counts components that are self-complete', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $state = completeState($evaluation);
    $state['c3']['items'][0]['self'] = null; // component 3 incomplete

    $this->actingAs($teacher->user)->put(route('teacher.evaluations.update', $evaluation), $state);

    $this->actingAs($teacher->user)
        ->get(route('teacher.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->component('teacher/dashboard')
            ->where('stats.componentsDone', 2));
});

test('the guide page shows every instruction section', function () {
    $teacher = Teacher::factory()->create();

    $this->actingAs($teacher->user)
        ->get(route('teacher.guide'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('teacher/guide')
            ->has('instructions', 10)
            ->where('instructions.c1_part1.title', fn ($title) => str_contains($title, 'องค์ประกอบที่ 1 ตอนที่ 1')));
});

test('the edit page receives the instructions separately from the form definition', function () {
    [$teacher, $period] = teacherWithOpenPeriod();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);

    $this->actingAs($teacher->user)
        ->get(route('teacher.evaluations.edit', $evaluation))
        ->assertInertia(fn ($page) => $page
            ->has('instructions.overview.steps')
            ->has('form.level_hints.c3', 4)
            ->missing('form.instructions'));
});
