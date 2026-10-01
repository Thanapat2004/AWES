<?php

use App\Enums\AnnouncementCategory;
use App\Enums\EvaluationStatus;
use App\Models\Announcement;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;

test('the teacher dashboard shows announcements, urgent bars and the submission window', function () {
    $period = EvaluationPeriod::factory()->open()->create(['closes_at' => now()->addHours(30), 'notice' => 'ส่งภายในวันศุกร์']);
    $teacher = Teacher::factory()->create();
    Announcement::create(['title' => 'ด่วนมาก', 'body' => 'x', 'category' => AnnouncementCategory::Urgent, 'audience' => 'teacher', 'status' => 'published', 'published_at' => now()->subMinute()]);
    Announcement::create(['title' => 'ผู้บริหารเท่านั้น', 'body' => 'x', 'category' => AnnouncementCategory::General, 'audience' => 'supervisor', 'status' => 'published', 'published_at' => now()->subMinute()]);

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p
            ->where('announcements.urgent.0.title', 'ด่วนมาก')
            ->has('announcements.latest', 1)
            ->where('currentPeriod.id', $period->id)
            ->where('currentPeriod.accepting', true)
            ->where('currentPeriod.notice', 'ส่งภายในวันศุกร์')
            ->where('currentPeriod.closesAt', $period->closes_at->toIso8601String()));
});

test('after closing, the teacher sees it ended — or the extension', function () {
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $teacher = Teacher::factory()->create();

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($p) => $p->where('currentPeriod.accepting', false)->where('evaluationCta', null));

    EvaluationPeriodExtension::create(['period_id' => $period->id, 'teacher_id' => $teacher->id, 'until' => now()->addDay(), 'reason' => 'ลาป่วย']);

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($p) => $p->where('currentPeriod.accepting', true)->where('currentPeriod.extensionUntil', fn ($v) => $v !== null));
});

test('the supervisor and admin dashboards carry the window and announcements', function () {
    EvaluationPeriod::factory()->open()->create(['review_closes_at' => now()->addWeek()]);
    $supervisor = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'supervisor'])->id]);
    Teacher::factory()->create(['user_id' => $supervisor->id]);

    $this->actingAs($supervisor)->get(route('supervisor.dashboard'))
        ->assertInertia(fn ($p) => $p->has('announcements.latest')->where('window.reviewClosesAt', fn ($v) => $v !== null));

    $admin = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'admin'])->id]);
    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertInertia(fn ($p) => $p->component('admin/dashboard')->has('period.evaluatees')->has('tools.database.rows')->has('tools.backup')->has('tools.activity.recent')->has('tools.auth.failed24')->missing('tools.system')->missing('activity'));
});

test('after the deadline the start / continue action is locked; an extension unlocks it', function () {
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $teacher = Teacher::factory()->create();
    TeacherEvaluation::factory()->create(['teacher_id' => $teacher->id, 'period_id' => $period->id, 'status' => EvaluationStatus::Draft]);

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($p) => $p->where('items.0.type', 'evaluation')->where('items.0.locked', true));

    EvaluationPeriodExtension::create(['period_id' => $period->id, 'teacher_id' => $teacher->id, 'until' => now()->addDay(), 'reason' => 'ลาป่วย']);

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($p) => $p->where('items.0.locked', false));
});

test('the evaluations list also locks continue / resubmit after the deadline', function () {
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $teacher = Teacher::factory()->create();
    $evaluation = TeacherEvaluation::factory()->create(['teacher_id' => $teacher->id, 'period_id' => $period->id, 'status' => EvaluationStatus::Draft]);

    $this->actingAs($teacher->user)->get(route('teacher.evaluations.index'))
        ->assertInertia(fn ($p) => $p->where('evaluations.0.locked', true)->where('currentPeriod.accepting', false)->where('canStart', false));

    // opening the edit URL directly is refused too
    $this->actingAs($teacher->user)->get(route('teacher.evaluations.edit', $evaluation))
        ->assertRedirect(route('teacher.evaluations.show', $evaluation));
});

test('an evaluation not handed in by the deadline shows as expired (หมดเวลาส่ง) and counts as overdue', function () {
    $period = EvaluationPeriod::factory()->open()->ended()->create();
    $teacher = Teacher::factory()->create();
    TeacherEvaluation::factory()->create(['teacher_id' => $teacher->id, 'period_id' => $period->id, 'status' => EvaluationStatus::Draft]);

    $this->actingAs($teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($p) => $p->where('items.0.status', 'expired')->where('stats.overdueCount', 1));
});
