<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;

function calendarUser(string $role): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => $role])->id]);
}

test('the calendar shows the round dates, extensions and daily submissions of the month', function () {
    $this->travelTo('2026-10-10 09:00');
    $period = EvaluationPeriod::factory()->open()->create([
        'period_name' => 'ครั้งที่ 2',
        'opens_at' => '2026-10-01 08:00', 'closes_at' => '2026-10-20 16:30', 'review_closes_at' => '2026-10-31 16:30',
    ]);
    $teachers = Teacher::factory()->count(2)->create();
    foreach ($teachers as $teacher) {
        TeacherEvaluation::factory()->for($teacher)->create([
            'period_id' => $period->id, 'status' => EvaluationStatus::Submitted, 'submitted_at' => '2026-10-05 10:00',
        ]);
    }
    EvaluationPeriodExtension::create(['period_id' => $period->id, 'teacher_id' => $teachers[0]->id, 'until' => '2026-10-25 16:30', 'reason' => 'ลาป่วย']);

    $this->actingAs(calendarUser('supervisor'))->get(route('supervisor.calendar', ['month' => '2026-10']))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('supervisor/calendar')
            ->where('month', '2026-10')
            ->where('from', '2026-09-27') // the Sunday before 1 Oct
            ->where('events', fn ($events) => collect($events)->contains(fn ($e) => $e['date'] === '2026-10-01' && $e['type'] === 'round')
                && collect($events)->contains(fn ($e) => $e['date'] === '2026-10-20' && $e['type'] === 'deadline')
                && collect($events)->contains(fn ($e) => $e['date'] === '2026-10-31' && $e['type'] === 'deadline')
                && collect($events)->contains(fn ($e) => $e['date'] === '2026-10-25' && $e['type'] === 'extension')
                && collect($events)->contains(fn ($e) => $e['date'] === '2026-10-05' && $e['type'] === 'submitted' && str_contains($e['title'], '2')))
            ->where('ranges.0.type', 'window')
            ->where('summary.pending', 2)
            ->where('summary.submittedThisMonth', 2)
            ->where('upcoming.0.date', '2026-10-20'));
});

test('a bad month falls back to this month, and teachers cannot open the calendar', function () {
    $this->travelTo('2026-10-10 09:00');

    $this->actingAs(calendarUser('supervisor'))->get(route('supervisor.calendar', ['month' => '2026-13']))
        ->assertInertia(fn ($p) => $p->where('month', '2026-10'));

    $this->actingAs(calendarUser('teacher'))->get(route('supervisor.calendar'))->assertRedirect(route('dashboard'));
});

test('a teacher sees only their own milestones and extension on their calendar', function () {
    $this->travelTo('2026-10-10 09:00');
    $period = EvaluationPeriod::factory()->open()->create([
        'opens_at' => '2026-10-01 08:00', 'closes_at' => '2026-10-20 16:30', 'review_closes_at' => '2026-10-31 16:30',
    ]);
    $me = Teacher::factory()->create(['user_id' => calendarUser('teacher')->id]);
    $other = Teacher::factory()->create();
    TeacherEvaluation::factory()->for($me)->create(['period_id' => $period->id, 'status' => EvaluationStatus::Submitted, 'submitted_at' => '2026-10-05 10:00']);
    TeacherEvaluation::factory()->for($other)->create(['period_id' => $period->id, 'status' => EvaluationStatus::Submitted, 'submitted_at' => '2026-10-06 10:00']);
    EvaluationPeriodExtension::create(['period_id' => $period->id, 'teacher_id' => $other->id, 'until' => '2026-10-25 16:30', 'reason' => 'อื่น ๆ']);

    $this->actingAs($me->user)->get(route('teacher.calendar', ['month' => '2026-10']))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('teacher/calendar')
            ->where('events', fn ($events) => collect($events)->contains(fn ($e) => $e['date'] === '2026-10-05' && $e['type'] === 'submitted')
                && ! collect($events)->contains(fn ($e) => $e['date'] === '2026-10-06')
                && ! collect($events)->contains(fn ($e) => $e['type'] === 'extension')
                && collect($events)->contains(fn ($e) => $e['date'] === '2026-10-20' && $e['type'] === 'deadline'))
            ->where('summary.status', 'submitted')
            ->where('summary.extensionUntil', null));
});
