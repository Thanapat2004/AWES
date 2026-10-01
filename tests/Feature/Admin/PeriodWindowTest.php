<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;

function windowDraft(array $period = []): TeacherEvaluation
{
    $evaluation = TeacherEvaluation::factory()->create([
        'period_id' => EvaluationPeriod::factory()->open()->create($period)->id,
        'status' => EvaluationStatus::Draft,
    ]);

    return $evaluation->fresh(['teacher.user', 'period']);
}

test('before opens_at and after closes_at the teacher can neither edit nor save', function (array $window) {
    $evaluation = windowDraft($window);
    $user = $evaluation->teacher->user;

    $this->actingAs($user)->get(route('teacher.evaluations.edit', $evaluation))
        ->assertRedirect(route('teacher.evaluations.show', $evaluation));
    $this->actingAs($user)->put(route('teacher.evaluations.update', $evaluation), [])
        ->assertForbidden();
    $this->actingAs($user)->post(route('teacher.evaluations.submit', $evaluation), [])
        ->assertForbidden();
})->with([
    'not open yet' => [['opens_at' => now()->addDay()]],
    'ended' => [['closes_at' => now()->subMinute()]],
    'closed by hand' => [['status' => 'closed']],
]);

test('the closed message tells the teacher to contact the admin', function () {
    $evaluation = windowDraft(['closes_at' => now()->subMinute()]);

    $this->actingAs($evaluation->teacher->user)
        ->putJson(route('teacher.evaluations.update', $evaluation), [])
        ->assertForbidden()
        ->assertJsonPath('message', EvaluationPeriod::CLOSED_MESSAGE);
});

test('a live extension lets that one teacher keep working after closes_at', function () {
    $evaluation = windowDraft(['closes_at' => now()->subMinute()]);
    $other = Teacher::factory()->create();
    EvaluationPeriodExtension::create([
        'period_id' => $evaluation->period_id, 'teacher_id' => $evaluation->teacher_id,
        'until' => now()->addDay(), 'reason' => 'ลาป่วย',
    ]);

    expect($evaluation->period->acceptsSubmissions($evaluation->teacher))->toBeTrue()
        ->and($evaluation->period->acceptsSubmissions($other))->toBeFalse()
        ->and($evaluation->period->acceptsSubmissions())->toBeFalse();

    $this->actingAs($evaluation->teacher->user)->get(route('teacher.evaluations.edit', $evaluation))->assertOk();
});

test('an ended round is still current but no longer starts new evaluations', function () {
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $teacher = Teacher::factory()->create();

    expect(EvaluationPeriod::current()?->id)->toBe($period->id)
        ->and($period->state())->toBe('ended');

    $this->actingAs($teacher->user)->post(route('teacher.evaluations.store'))->assertRedirect();
    expect(TeacherEvaluation::count())->toBe(0);
});

test('a draft or scheduled round is not current', function () {
    EvaluationPeriod::factory()->open()->draft()->create();
    $scheduled = EvaluationPeriod::factory()->open()->create(['opens_at' => now()->addWeek()]);

    expect(EvaluationPeriod::current())->toBeNull()
        ->and($scheduled->state())->toBe('scheduled');
});

test('admin can view an evaluation but cannot score, return, finalize or notify', function () {
    $admin = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'admin'])->id]);
    $submitted = windowDraft();
    $submitted->update(['status' => EvaluationStatus::Submitted, 'submitted_at' => now()]);

    $this->actingAs($admin)->get(route('supervisor.evaluations.show', $submitted))->assertOk();
    $this->actingAs($admin)->put(route('supervisor.evaluations.update', $submitted), [])->assertForbidden();
    $this->actingAs($admin)->post(route('supervisor.evaluations.return', $submitted), [])->assertForbidden();
    $this->actingAs($admin)->post(route('supervisor.evaluations.finalize', $submitted), [])->assertForbidden();

    $submitted->update(['status' => EvaluationStatus::Reviewed]);
    $this->actingAs($admin)->post(route('supervisor.evaluations.notify', $submitted), [])->assertForbidden();
});
