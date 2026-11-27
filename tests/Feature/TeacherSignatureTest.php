<?php

use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    Storage::fake('public');
});

test('a teacher can upload and preview their own private signature', function () {
    $teacher = Teacher::factory()->create();

    $this->actingAs($teacher->user)
        ->post(route('teacher.signature.update'), ['signature' => UploadedFile::fake()->image('signature.png')])
        ->assertRedirect();

    $path = $teacher->user->fresh()->signature_path;
    expect($path)->toStartWith("signatures/teachers/{$teacher->user_id}/");
    Storage::disk('local')->assertExists($path);
    Storage::disk('public')->assertMissing($path);

    $this->actingAs($teacher->user)
        ->get(route('teacher.signature.show'))
        ->assertOk()
        ->assertHeader('Cache-Control', 'private, no-store')
        ->assertHeader('X-Content-Type-Options', 'nosniff');
});

test('a teacher cannot submit an evaluation without an existing signature', function () {
    $teacher = Teacher::factory()->create();
    $period = EvaluationPeriod::factory()->open()->create();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), [...completeState($evaluation), 'certify' => true])
        ->assertSessionHasErrors('signature');

    expect($evaluation->fresh()->status->value)->toBe('draft');
});

test('a teacher can submit after uploading a signature', function () {
    $teacher = Teacher::factory()->create();
    $period = EvaluationPeriod::factory()->open()->create();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);

    $this->actingAs($teacher->user)
        ->post(route('teacher.signature.update'), ['signature' => UploadedFile::fake()->image('signature.png')])
        ->assertRedirect();

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), [...completeState($evaluation), 'certify' => true])
        ->assertRedirect(route('teacher.dashboard'));

    expect($evaluation->fresh()->status->value)->toBe('submitted');
});
