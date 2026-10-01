<?php

use App\Enums\EvaluationStatus;
use App\Models\AcademicYear;
use App\Models\ActivityLog;
use App\Models\EvaluationComponentScore;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

function periodAdmin(): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'admin'])->id]);
}

test('admin creates a round as a draft, with the window checked', function () {
    $admin = periodAdmin();
    AcademicYear::factory()->current()->create(['year_name' => '2569', 'semester' => 1]);
    $payload = [
        'year_name' => '2569', 'semester' => 1, 'period_name' => 'ครั้งที่ 1', 'form_key' => 'auto',
        'start_date' => '2026-10-01', 'end_date' => '2027-03-31',
        'opens_at' => '2026-10-01T08:00', 'closes_at' => '2026-09-30T16:30',
    ];

    $this->actingAs($admin)->post(route('admin.periods.store'), $payload)->assertSessionHasErrors('closes_at');

    $this->actingAs($admin)->post(route('admin.periods.store'), [...$payload, 'closes_at' => '2026-10-15T16:30'])
        ->assertSessionHasNoErrors();

    $period = EvaluationPeriod::sole();
    expect($period->status)->toBe('draft')
        ->and($period->closes_at->format('Y-m-d H:i'))->toBe('2026-10-15 16:30')
        ->and(EvaluationPeriod::current())->toBeNull();
});

test('a round can go into a ปีการศึกษา / ภาคเรียน that does not exist yet, optionally made current', function () {
    $admin = periodAdmin();
    $old = AcademicYear::factory()->current()->create(['year_name' => '2569', 'semester' => 1]);

    $this->actingAs($admin)->post(route('admin.periods.store'), [
        'year_name' => '2569', 'semester' => 2, 'make_current' => true, 'period_name' => 'ครั้งที่ 1', 'form_key' => 'auto',
        'start_date' => '2026-10-01', 'end_date' => '2027-03-31',
    ])->assertSessionHasNoErrors();

    $new = AcademicYear::where('year_name', '2569')->where('semester', 2)->sole();
    expect($new->is_current)->toBeTrue()
        ->and($old->fresh()->is_current)->toBeFalse()
        ->and(EvaluationPeriod::sole()->academic_year_id)->toBe($new->id);

    $this->actingAs($admin)->post(route('admin.periods.store'), [
        'year_name' => '2569', 'semester' => 3, 'period_name' => 'x', 'form_key' => 'auto',
        'start_date' => '2026-10-01', 'end_date' => '2027-03-31',
    ])->assertSessionHasErrors('semester');
});

test('only one open round per academic year; opening another needs closing the first', function () {
    $admin = periodAdmin();
    $first = EvaluationPeriod::factory()->open()->create();
    $second = EvaluationPeriod::factory()->draft()->create(['academic_year_id' => $first->academic_year_id]);

    $this->actingAs($admin)->post(route('admin.periods.open', $second))->assertSessionHasErrors('close_others');
    expect($second->fresh()->status)->toBe('draft');

    $this->actingAs($admin)->post(route('admin.periods.open', $second), ['close_others' => true])->assertSessionHasNoErrors();
    expect($first->fresh()->status)->toBe('closed')
        ->and($second->fresh()->status)->toBe('open')
        ->and($second->fresh()->opened_by)->toBe($admin->id)
        ->and(ActivityLog::where('action', 'period.opened')->exists())->toBeTrue();
});

test('closing by hand stops teachers but the director can still review', function () {
    $admin = periodAdmin();
    $evaluation = TeacherEvaluation::factory()->create([
        'period_id' => EvaluationPeriod::factory()->open()->create()->id,
        'status' => EvaluationStatus::Draft,
    ]);

    $this->actingAs($admin)->post(route('admin.periods.close', $evaluation->period))->assertSessionHasNoErrors();

    $this->actingAs($evaluation->teacher->user)->put(route('teacher.evaluations.update', $evaluation), [])->assertForbidden();
});

test('extensions let the chosen teachers submit after closing, and can be removed', function () {
    $admin = periodAdmin();
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $evaluation = TeacherEvaluation::factory()->create(['period_id' => $period->id, 'status' => EvaluationStatus::Draft]);

    $this->actingAs($admin)->post(route('admin.periods.extensions.store', $period), [
        'teacher_ids' => [$evaluation->teacher_id], 'until' => now()->addDays(2)->format('Y-m-d\TH:i'), 'reason' => '',
    ])->assertSessionHasErrors('reason');

    $this->actingAs($admin)->post(route('admin.periods.extensions.store', $period), [
        'teacher_ids' => [$evaluation->teacher_id], 'until' => now()->addDays(2)->format('Y-m-d\TH:i'), 'reason' => 'ลาป่วย',
    ])->assertSessionHasNoErrors();

    expect($period->fresh()->acceptsSubmissions($evaluation->teacher))->toBeTrue();

    $extension = EvaluationPeriodExtension::sole();
    $this->actingAs($admin)->delete(route('admin.periods.extensions.destroy', [$period, $extension]))->assertSessionHasNoErrors();
    expect($period->fresh()->acceptsSubmissions($evaluation->teacher))->toBeFalse();
});

test('reopen puts a submitted evaluation back to draft, but never a finalized one', function () {
    $admin = periodAdmin();
    $submitted = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Submitted, 'submitted_at' => now()]);
    $reviewed = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Reviewed]);

    $this->actingAs($admin)->post(route('admin.evaluations.reopen', $submitted), ['reason' => 'แนบไฟล์ผิด'])
        ->assertRedirect(route('password.confirm'));

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.evaluations.reopen', $submitted), ['reason' => 'แนบไฟล์ผิด'])
        ->assertSessionHasNoErrors();
    expect($submitted->fresh())
        ->status->toBe(EvaluationStatus::Draft)
        ->submitted_at->toBeNull()
        ->returned_reason->toBe('แนบไฟล์ผิด');

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->post(route('admin.evaluations.reopen', $reviewed), ['reason' => 'x'])
        ->assertSessionHasErrors('reason');
    expect($reviewed->fresh()->status)->toBe(EvaluationStatus::Reviewed);
});

test('the form of a round with evaluations cannot change', function () {
    $admin = periodAdmin();
    $evaluation = TeacherEvaluation::factory()->create();
    $period = $evaluation->period->load('academicYear');
    $period->update(['form_key' => 'kso3-2568']);

    $this->actingAs($admin)->put(route('admin.periods.update', $period), [
        'year_name' => $period->academicYear->year_name, 'semester' => $period->academicYear->semester,
        'period_name' => $period->period_name, 'form_key' => 'auto',
        'start_date' => $period->start_date->toDateString(), 'end_date' => $period->end_date->toDateString(),
    ])->assertSessionHasErrors('form_key');
});

test('a round is deleted with its evaluations and evidence — only after the password and the confirmation tick', function () {
    Storage::fake('public');
    $admin = periodAdmin();
    $evaluation = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Reviewed]);
    $period = $evaluation->period;
    Storage::disk('public')->put("evidence/{$evaluation->id}/proof.pdf", 'x');

    $this->actingAs($admin)->delete(route('admin.periods.destroy', $period), ['confirm' => true])
        ->assertRedirect(route('password.confirm'));

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->delete(route('admin.periods.destroy', $period), [])
        ->assertSessionHasErrors('confirm');
    expect($period->fresh())->not->toBeNull();

    $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
        ->delete(route('admin.periods.destroy', $period), ['confirm' => true])
        ->assertRedirect(route('admin.periods.index'));

    expect($period->fresh())->toBeNull()
        ->and(TeacherEvaluation::find($evaluation->id))->toBeNull()
        ->and(EvaluationComponentScore::where('teacher_eval_id', $evaluation->id)->count())->toBe(0)
        ->and(ActivityLog::where('action', 'period.deleted')->sole()->properties['new']['reviewed'])->toBe(1);
    Storage::disk('public')->assertMissing("evidence/{$evaluation->id}/proof.pdf");
});

test('the period pages render for admin only', function () {
    $admin = periodAdmin();
    $period = EvaluationPeriod::factory()->open()->create();
    Teacher::factory()->create();

    $this->actingAs($admin)->get(route('admin.periods.index'))->assertOk()->assertInertia(fn ($p) => $p->component('admin/periods/index')->has('periods', 1));
    $this->actingAs($admin)->get(route('admin.periods.show', $period))->assertOk()->assertInertia(fn ($p) => $p->component('admin/periods/show'));
    $this->actingAs($admin)->get(route('admin.periods.edit', $period))->assertOk();

    $teacher = Teacher::factory()->create()->user;
    $this->actingAs($teacher)->get(route('admin.periods.index'))->assertRedirect(route('dashboard'));
});
