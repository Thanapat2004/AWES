<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Services\EvaluationFormState;
use Illuminate\Support\Facades\Gate;

function supervisorWithPosition(string $position): User
{
    $user = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'supervisor'])->id]);
    Teacher::factory()->create(['user_id' => $user->id, 'position' => $position, 'department' => 'ฝ่ายบริหาร']);

    return $user->fresh();
}

/**
 * A submitted evaluation: teacher chose level 3 everywhere (c2 = 5).
 */
function submittedEvaluation(): TeacherEvaluation
{
    $period = EvaluationPeriod::factory()->open()->create();
    $evaluation = TeacherEvaluation::factory()->create([
        'period_id' => $period->id,
        'status' => EvaluationStatus::Submitted,
        'submitted_at' => now()->subDays(2),
    ]);
    $evaluation->load('componentScores', 'period.academicYear');

    $state = app(EvaluationFormState::class)->toState($evaluation);
    foreach ($state['c1']['part1'] as $i => $a) {
        $state['c1']['part1'][$i]['self'] = 3;
    }
    foreach (array_keys($state['c1']['part2']['items']) as $k) {
        $state['c1']['part2']['items'][$k]['self'] = 3;
    }
    $state['c2']['self'] = 5;
    foreach ($state['c3']['items'] as $i => $item) {
        $state['c3']['items'][$i]['self'] = 3;
    }
    app(EvaluationFormState::class)->save($evaluation, $state);

    return $evaluation->fresh();
}

/**
 * Supervisor payload: every level 4 (c2 = 4) + comment.
 *
 * @return array<string, mixed>
 */
function supervisorPayload(TeacherEvaluation $evaluation, bool $withComment = true): array
{
    $state = app(EvaluationFormState::class)->toState($evaluation->load('componentScores'));

    return [
        'c1' => [
            'part1' => collect($state['c1']['part1'])->map(fn ($a) => ['code' => $a['code'], 'supervisor' => 4])->all(),
            'part2' => ['items' => collect($state['c1']['part2']['items'])->map(fn () => ['supervisor' => 4])->all()],
        ],
        'c2' => ['supervisor' => 4],
        'c3' => ['items' => collect($state['c3']['items'])->map(fn ($i) => ['no' => $i['no'], 'supervisor' => 4])->all()],
        'remarks' => [1 => 'ดีมาก'],
        'comment' => $withComment ? 'ปฏิบัติงานได้ดี' : null,
    ];
}

test('only the director passes evaluate-teachers', function () {
    expect(Gate::forUser(supervisorWithPosition('ผู้อำนวยการ'))->allows('evaluate-teachers'))->toBeTrue()
        ->and(Gate::forUser(supervisorWithPosition('รองผู้อำนวยการ'))->allows('evaluate-teachers'))->toBeFalse();
});

test('a deputy can view but not score, return or finalize', function () {
    $evaluation = submittedEvaluation();
    $deputy = supervisorWithPosition('รองผู้อำนวยการ');

    $this->actingAs($deputy)->get(route('supervisor.evaluations.show', $evaluation))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('supervisor/evaluations/show')->where('canReview', false));
    $this->actingAs($deputy)->put(route('supervisor.evaluations.update', $evaluation), supervisorPayload($evaluation))->assertForbidden();
    $this->actingAs($deputy)->post(route('supervisor.evaluations.finalize', $evaluation), supervisorPayload($evaluation))->assertForbidden();
    $this->actingAs($deputy)->post(route('supervisor.evaluations.return', $evaluation), ['reason' => 'x'])->assertForbidden();
});

test('finalizing without every level and a comment is rejected', function () {
    $evaluation = submittedEvaluation();
    $payload = supervisorPayload($evaluation, withComment: false);
    $payload['c3']['items'][0]['supervisor'] = null;

    $this->actingAs(supervisorWithPosition('ผู้อำนวยการ'))
        ->post(route('supervisor.evaluations.finalize', $evaluation), $payload)
        ->assertSessionHasErrors(['c3.items.0.supervisor', 'comment']);

    expect($evaluation->fresh()->status)->toBe(EvaluationStatus::Submitted);
});

test('the director finalizes with server-side scores and never touches teacher answers', function () {
    $evaluation = submittedEvaluation();
    $director = supervisorWithPosition('ผู้อำนวยการ');
    $payload = supervisorPayload($evaluation);
    $payload['c2']['self'] = 1; // ignored — supervisors cannot change the teacher's answers

    $this->actingAs($director)
        ->post(route('supervisor.evaluations.finalize', $evaluation), $payload)
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('supervisor.evaluations.show', $evaluation));

    $evaluation->refresh()->load('componentScores', 'result');
    // supervisor: part1 60 + part2 20 = 80 · c2 4×2 = 8 · c3 40÷4 = 10 → 98 ดีเด่น; teacher self: 45+15 + 10 + 7.5 = 77.5
    expect($evaluation->status)->toBe(EvaluationStatus::Reviewed)
        ->and($evaluation->evaluated_by)->toBe($director->id)
        ->and($evaluation->reviewed_at)->not->toBeNull()
        ->and((float) $evaluation->result->total_supervisor_score)->toBe(98.0)
        ->and($evaluation->result->result_level)->toBe('ดีเด่น')
        ->and($evaluation->result->supervisor_signed_date->isToday())->toBeTrue()
        ->and((float) $evaluation->result->total_self_score)->toBe(77.5)
        ->and($evaluation->component(2)->details['self'])->toBe(5)
        ->and($evaluation->component(1)->supervisor_remark)->toBe('ดีมาก');
});

test('returning sends it back to the teacher, who can edit and submit again', function () {
    $evaluation = submittedEvaluation();

    $this->actingAs(supervisorWithPosition('ผู้อำนวยการ'))
        ->post(route('supervisor.evaluations.return', $evaluation), ['reason' => 'แนบหลักฐานข้อ 1.3 เพิ่ม'])
        ->assertRedirect();

    $evaluation->refresh();
    expect($evaluation->status)->toBe(EvaluationStatus::Returned)
        ->and($evaluation->returned_reason)->toBe('แนบหลักฐานข้อ 1.3 เพิ่ม');

    $teacher = $evaluation->teacher->user;
    $this->actingAs($teacher)->get(route('teacher.evaluations.edit', $evaluation))
        ->assertInertia(fn ($page) => $page
            ->component('teacher/evaluations/edit')
            ->where('evaluation.returnedReason', 'แนบหลักฐานข้อ 1.3 เพิ่ม'));
    $this->actingAs($teacher)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($page) => $page->where('items.0.status', 'returned')->where('items.0.note', 'ผู้บังคับบัญชาส่งกลับ: แนบหลักฐานข้อ 1.3 เพิ่ม'));
});

test('teachers never see the supervisor draft before it is finalized', function () {
    $evaluation = submittedEvaluation();
    $this->actingAs(supervisorWithPosition('ผู้อำนวยการ'))
        ->put(route('supervisor.evaluations.update', $evaluation), supervisorPayload($evaluation));

    $this->actingAs($evaluation->teacher->user)
        ->get(route('teacher.evaluations.show', $evaluation))
        ->assertInertia(fn ($page) => $page
            ->where('state.c2.supervisor', null)
            ->where('state.c1.part1.0.supervisor', null)
            ->where('result.supervisor_comment', null)
            ->where('remarks', []));
});

test('acknowledgement: recorded when the teacher opens the result, or the director records the witness', function () {
    $evaluation = submittedEvaluation();
    $director = supervisorWithPosition('ผู้อำนวยการ');
    $this->actingAs($director)->post(route('supervisor.evaluations.finalize', $evaluation), supervisorPayload($evaluation));

    $this->actingAs($director)
        ->post(route('supervisor.evaluations.notify', $evaluation), ['notified_date' => today()->toDateString(), 'witness_name' => 'นางพยาน'])
        ->assertSessionHasNoErrors();
    expect($evaluation->result()->first()->witness_name)->toBe('นางพยาน');

    // the supervisor looking at it, or an Inertia hover-prefetch, is not the teacher reading it
    $this->actingAs($director)->get(route('supervisor.evaluations.show', $evaluation));
    $this->actingAs($evaluation->teacher->user)->get(route('teacher.evaluations.show', $evaluation), ['Purpose' => 'prefetch']);
    expect($evaluation->result()->first()->acknowledged)->toBeFalse();

    $this->actingAs($evaluation->teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($page) => $page->where('newResult.url', route('teacher.evaluations.show', $evaluation)));

    $this->actingAs($evaluation->teacher->user)->get(route('teacher.evaluations.show', $evaluation))
        ->assertInertia(fn ($page) => $page->where('justAcknowledged', true)->where('result.acknowledged', true));
    $result = $evaluation->result()->first();
    expect($result->acknowledged)->toBeTrue()
        ->and($result->acknowledged_date->isToday())->toBeTrue();
});

test('the review list puts the longest-waiting submission first and exports CSV', function () {
    $older = submittedEvaluation();
    $newer = TeacherEvaluation::factory()->create([
        'period_id' => $older->period_id,
        'status' => EvaluationStatus::Submitted,
        'submitted_at' => now(),
    ]);
    $director = supervisorWithPosition('ผู้อำนวยการ');

    $this->actingAs($director)->get(route('supervisor.evaluations.index', ['status' => 'submitted']))
        ->assertInertia(fn ($page) => $page
            ->where('evaluations.data.0.id', $older->id)
            ->where('evaluations.data.1.id', $newer->id));

    $this->actingAs($director)->get(route('supervisor.dashboard'))
        ->assertInertia(fn ($page) => $page->where('pendingTotal', 2)->where('pending.0.evaluationId', $older->id));

    $csv = $this->actingAs($director)->get(route('supervisor.evaluations.export-csv'))->streamedContent();
    expect($csv)->toStartWith("\xEF\xBB\xBF")->toContain($older->teacher->fullName());
});

test('the directory lists department heads first and leaves out private fields', function () {
    Teacher::factory()->create(['department' => 'คณิตศาสตร์', 'first_name' => 'ก', 'is_department_head' => false, 'address' => 'บ้านเลขที่ 1']);
    $head = Teacher::factory()->create(['department' => 'คณิตศาสตร์', 'first_name' => 'ฮ', 'is_department_head' => true]);
    supervisorWithPosition('ผู้อำนวยการ');

    $this->actingAs(supervisorWithPosition('รองผู้อำนวยการ'))
        ->get(route('supervisor.directory'))
        ->assertInertia(fn ($page) => $page
            ->component('supervisor/directory')
            ->where('director.position', 'ผู้อำนวยการ')
            ->has('deputies', 1)
            ->where('departments.0.members.0.id', $head->id)
            ->missing('departments.0.members.0.address')
            ->missing('departments.0.members.0.salary'));

    $teacher = Teacher::factory()->create();
    $this->actingAs($teacher->user)->get(route('supervisor.directory'))->assertRedirect(route('dashboard'));
});

test('the review list shows status tab counts and the real acknowledgement state', function () {
    $evaluation = submittedEvaluation();
    $director = supervisorWithPosition('ผู้อำนวยการ');
    $this->actingAs($director)->post(route('supervisor.evaluations.finalize', $evaluation), supervisorPayload($evaluation));

    $this->actingAs($director)->get(route('supervisor.evaluations.index', ['status' => 'reviewed']))
        ->assertInertia(fn ($page) => $page
            ->where('statusCounts.reviewed', 1)
            ->where('statusCounts.submitted', 0)
            ->where('statusCounts.all', 1)
            ->where('evaluations.data.0.acknowledgement.state', 'waiting'));

    $this->actingAs($evaluation->teacher->user)->get(route('teacher.evaluations.show', $evaluation));

    $this->actingAs($evaluation->teacher->user)->get(route('teacher.dashboard'))
        ->assertInertia(fn ($page) => $page->where('newResult', null));

    $this->actingAs($director)->get(route('supervisor.evaluations.index', ['status' => 'reviewed']))
        ->assertInertia(fn ($page) => $page
            ->where('evaluations.data.0.acknowledgement.state', 'signed')
            ->where('evaluations.data.0.acknowledgement.date', today()->toDateString()));

    // the list opens on the review queue by default
    $this->actingAs($director)->get(route('supervisor.evaluations.index'))
        ->assertInertia(fn ($page) => $page->where('filters.status', 'submitted')->has('evaluations.data', 0));
});
