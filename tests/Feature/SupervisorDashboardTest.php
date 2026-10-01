<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;

function supervisorUser(): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'supervisor'])->id]);
}

/**
 * 4 teachers in คณิตศาสตร์ (1 reviewed, 1 submitted, 1 draft, 1 not started) and
 * 2 in ภาษาไทย (both not started), plus a supervisor who must not be counted.
 */
function seedMisData(): EvaluationPeriod
{
    $period = EvaluationPeriod::factory()->open()->create();
    $math = Teacher::factory()->count(4)->create(['department' => 'คณิตศาสตร์']);
    Teacher::factory()->count(2)->create(['department' => 'ภาษาไทย']);
    Teacher::factory()->create(['department' => 'ฝ่ายบริหาร', 'user_id' => supervisorUser()->id]);

    $reviewed = TeacherEvaluation::factory()->for($math[0])->create(['period_id' => $period->id, 'status' => EvaluationStatus::Reviewed]);
    $reviewed->result()->create(['total_supervisor_score' => 91.5, 'result_level' => 'ดีเด่น']);
    TeacherEvaluation::factory()->for($math[1])->create(['period_id' => $period->id, 'status' => EvaluationStatus::Submitted]);
    TeacherEvaluation::factory()->for($math[2])->create(['period_id' => $period->id, 'status' => EvaluationStatus::Draft]);

    return $period;
}

test('supervisors land on the MIS dashboard and teachers cannot open it', function () {
    $supervisor = supervisorUser();
    $teacher = Teacher::factory()->create();

    $this->actingAs($supervisor)->get(route('dashboard'))->assertRedirect(route('supervisor.dashboard'));
    $this->actingAs($teacher->user)->get(route('supervisor.dashboard'))->assertRedirect(route('dashboard'));
});

test('the MIS dashboard counts statuses per department, lowest submission rate first', function () {
    $period = seedMisData();

    $this->actingAs(supervisorUser())
        ->get(route('supervisor.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->component('supervisor/dashboard')
            ->where('selectedPeriodId', $period->id)
            ->where('totals.total', 6)
            ->where('totals.not_started', 3)
            ->where('totals.draft', 1)
            ->where('totals.submitted', 1)
            ->where('totals.reviewed', 1)
            ->where('totals.submissionRate', 33.3)
            ->has('departments', 2)
            ->where('departments.0.slug', 'thai')
            ->where('departments.0.submissionRate', 0)
            ->where('departments.0.overall', 'needs_attention')
            ->where('departments.1.slug', 'math')
            ->where('departments.1.submissionRate', 50)
            ->where('departments.1.overall', 'in_progress')
            ->where('resultLevels.ดีเด่น', 1)
            ->where('averageSupervisorScore', 91.5));
});

test('the department filter narrows every chart', function () {
    seedMisData();

    $this->actingAs(supervisorUser())
        ->get(route('supervisor.dashboard', ['department' => 'thai']))
        ->assertInertia(fn ($page) => $page
            ->where('selectedDepartment', 'thai')
            ->where('totals.total', 2)
            ->has('departments', 1)
            ->where('resultLevels.ดีเด่น', 0));

    $this->actingAs(supervisorUser())
        ->get(route('supervisor.dashboard', ['department' => 'not-a-department']))
        ->assertSessionHasErrors('department');
});
