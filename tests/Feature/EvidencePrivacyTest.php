<?php

use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    Storage::fake('public');
});

test('evaluation evidence downloads require view permission and use private storage', function () {
    $teacher = Teacher::factory()->create();
    $period = EvaluationPeriod::factory()->open()->create();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $path = "evidence/{$evaluation->id}/plan.pdf";

    Storage::disk('local')->put($path, 'private evidence');
    $url = route('evaluations.evidence.show', ['evaluation' => $evaluation, 'file' => basename($path)]);

    $this->actingAs($teacher->user)
        ->get($url)
        ->assertOk()
        ->assertHeader('Cache-Control', 'private, no-store')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertStreamedContent('private evidence');

    $otherTeacher = Teacher::factory()->create();
    $this->actingAs($otherTeacher->user)->get($url)->assertForbidden();

    auth()->logout();
    $this->get($url)->assertRedirect(route('login'));
});

test('evaluation evidence uploads are stored on the private disk', function () {
    expect(config('evaluation_forms.evidence.disk'))->toBe('local');
});
