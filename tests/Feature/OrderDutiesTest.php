<?php

use App\Enums\DutyRole;
use App\Models\DutyAssignment;
use App\Models\EvaluationPeriod;
use App\Models\SubTask;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\WorkCategory;
use App\Services\EvaluationFormState;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
});

/**
 * A teacher with a draft evaluation and two duties from the order for its academic year
 * (หัวหน้างาน in a section + หัวหน้ากลุ่มงาน at group level), plus one duty of another year.
 *
 * @return array{Teacher, TeacherEvaluation, WorkCategory, SubTask}
 */
function teacherWithOrderDuties(): array
{
    $teacher = Teacher::factory()->create();
    $period = EvaluationPeriod::factory()->open()->create();
    $evaluation = TeacherEvaluation::factory()->for($teacher)->create(['period_id' => $period->id]);
    $year = $period->academicYear->year_name;

    $group = WorkCategory::create(['code' => 'admin_affairs', 'category_name' => 'กลุ่มงานอำนวยการ', 'sort_order' => 1]);
    $section = SubTask::create(['category_id' => $group->id, 'code' => '2', 'sub_task_name' => 'งานสารบรรณ', 'sort_order' => 2]);

    $duty = fn (array $attributes) => DutyAssignment::create([
        'teacher_id' => $teacher->id,
        'work_category_id' => $group->id,
        'academic_year' => $year,
        'order_no' => "431/{$year}",
        ...$attributes,
    ]);
    $duty(['sub_task_id' => null, 'role' => DutyRole::GroupHead, 'role_title' => 'หัวหน้ากลุ่มงานอำนวยการ', 'sort_order' => 1]);
    $duty(['sub_task_id' => $section->id, 'role' => DutyRole::Head, 'role_title' => 'หัวหน้างานสารบรรณ', 'sort_order' => 2]);
    $duty(['sub_task_id' => $section->id, 'role' => DutyRole::Member, 'role_title' => 'กรรมการ', 'academic_year' => 'old', 'sort_order' => 3]);

    return [$teacher, $evaluation, $group, $section];
}

function stateOf(TeacherEvaluation $evaluation): array
{
    return app(EvaluationFormState::class)->toState($evaluation->fresh()->load('componentScores', 'period.academicYear'));
}

test('an empty ข้อ ค) is filled in from the order of the evaluation\'s academic year', function () {
    [, $evaluation, $group, $section] = teacherWithOrderDuties();

    $rows = stateOf($evaluation)['c2']['assigned_roles'];

    expect($rows)->toHaveCount(2)
        ->and($rows[0])->toMatchArray([
            'work_category_id' => $group->id,
            'sub_task_id' => null,
            'title' => 'กลุ่มงานอำนวยการ',
            'role' => 'head',
            'role_title' => 'หัวหน้ากลุ่มงานอำนวยการ',
            'from_order' => true,
        ])
        ->and($rows[1])->toMatchArray([
            'sub_task_id' => $section->id,
            'title' => 'งานสารบรรณ',
            'role' => 'head',
            'role_title' => 'หัวหน้างานสารบรรณ',
        ]);
});

test('rows the teacher already filled in are not replaced by the order', function () {
    [$teacher, $evaluation] = teacherWithOrderDuties();
    $state = stateOf($evaluation);
    $state['c2']['assigned_roles'] = [[
        'work_category_id' => null, 'sub_task_id' => null, 'title' => 'งานที่กรอกเอง',
        'role' => 'member', 'role_title' => '', 'from_order' => false, 'evidence' => [],
    ]];

    $this->actingAs($teacher->user)
        ->put(route('teacher.evaluations.update', $evaluation), $state)
        ->assertSessionHasNoErrors();

    expect(stateOf($evaluation)['c2']['assigned_roles'])->toHaveCount(1)
        ->and(stateOf($evaluation)['c2']['assigned_roles'][0]['title'])->toBe('งานที่กรอกเอง');
});

test('order rows need one order file instead of a file per row', function () {
    [$teacher, $evaluation] = teacherWithOrderDuties();
    $state = [...completeState($evaluation), 'certify' => true];

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), $state)
        ->assertSessionHasErrors('c2.order_evidence')
        ->assertSessionDoesntHaveErrors(['c2.assigned_roles.0.evidence', 'c2.assigned_roles.1.evidence']);

    $path = EvaluationFormState::evidenceFolder($evaluation).'/order.pdf';
    Storage::disk('public')->put($path, 'x');
    $state['c2']['order_evidence'] = [['path' => $path, 'name' => 'order.pdf', 'size' => 1]];

    $this->actingAs($teacher->user)
        ->post(route('teacher.evaluations.submit', $evaluation), $state)
        ->assertSessionHasNoErrors();

    $details = $evaluation->refresh()->component(2)->details;
    expect($details['assigned_roles'])->toHaveCount(2)
        ->and($details['assigned_roles'][0]['from_order'])->toBeTrue()
        ->and($details['order_evidence'][0]['path'])->toBe($path);
});

test('the teacher overview lists duties grouped by work group with the main group first', function () {
    [$teacher, , $group] = teacherWithOrderDuties();
    $other = WorkCategory::create(['code' => 'academic', 'category_name' => 'กลุ่มงานวิชาการ', 'sort_order' => 0]);
    DutyAssignment::create([
        'teacher_id' => $teacher->id, 'work_category_id' => $other->id, 'sub_task_id' => null,
        'role' => DutyRole::Member, 'role_title' => 'กรรมการ', 'academic_year' => $teacher->evaluations()->first()->period->academicYear->year_name,
        'order_no' => '431/2569', 'sort_order' => 9,
    ]);
    $teacher->update(['work_category_id' => $group->id]);

    $this->actingAs($teacher->user)
        ->get(route('teacher.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('profile.workGroup', 'กลุ่มงานอำนวยการ')
            ->where('duties.orderNo', fn ($no) => str_starts_with($no, '431/'))
            ->has('duties.groups', 2)
            ->where('duties.groups.0.name', 'กลุ่มงานอำนวยการ')
            ->where('duties.groups.0.isMain', true)
            ->has('duties.groups.0.items', 2)
            ->where('duties.groups.0.items.1.code', '2')
            ->where('duties.groups.0.items.1.roleTitle', 'หัวหน้างานสารบรรณ')
            ->where('duties.groups.1.name', 'กลุ่มงานวิชาการ'));
});
