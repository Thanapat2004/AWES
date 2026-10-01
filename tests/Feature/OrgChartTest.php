<?php

use App\Enums\DutyRole;
use App\Models\DutyAssignment;
use App\Models\Role;
use App\Models\SubTask;
use App\Models\Teacher;
use App\Models\User;
use App\Models\WorkCategory;
use App\Services\OrgChartService;
use Database\Seeders\DutyAssignmentSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SupervisorSeeder;
use Database\Seeders\TeacherSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

function orgUser(string $role): User
{
    $user = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => $role])->id]);
    Teacher::factory()->create(['user_id' => $user->id]);

    return $user->fresh();
}

/**
 * One work group with a main section "3" (+ sub-section "3.1") and a section "4" without a head.
 *
 * @return array{WorkCategory, SubTask, SubTask, SubTask}
 */
function orgStructure(): array
{
    $group = WorkCategory::create(['code' => 'admin_affairs', 'category_name' => 'กลุ่มงานอำนวยการ', 'sort_order' => 1]);
    $main = SubTask::create(['category_id' => $group->id, 'code' => '3', 'sub_task_name' => 'งานบุคลากร', 'sort_order' => 1]);
    $sub = SubTask::create(['category_id' => $group->id, 'parent_id' => $main->id, 'code' => '3.1', 'sub_task_name' => 'คณะกรรมการครูต่างชาติ', 'sort_order' => 2]);
    $headless = SubTask::create(['category_id' => $group->id, 'code' => '4', 'sub_task_name' => 'งานการเงิน', 'sort_order' => 3]);

    return [$group, $main, $sub, $headless];
}

function orgDuty(Teacher $teacher, WorkCategory $group, ?SubTask $section, DutyRole $role, int $order = 1): DutyAssignment
{
    return DutyAssignment::create([
        'teacher_id' => $teacher->id, 'work_category_id' => $group->id, 'sub_task_id' => $section?->id,
        'role' => $role, 'role_title' => $role->label(), 'academic_year' => '2569', 'order_no' => '431/2569', 'sort_order' => $order,
    ]);
}

test('supervisors and admins open the org chart; teachers cannot', function () {
    $this->actingAs(orgUser('supervisor'))->get(route('supervisor.org-chart'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('supervisor/org-chart'));
    $this->actingAs(orgUser('admin'))->get(route('supervisor.org-chart'))->assertOk();

    // same middleware as the other supervisor pages: other roles are sent back to their own dashboard
    $this->actingAs(orgUser('teacher'))->get(route('supervisor.org-chart'))->assertRedirect();
});

test('the chart built from the real order matches the school structure', function () {
    $this->seed([RoleSeeder::class, TeacherSeeder::class, SupervisorSeeder::class, DutyAssignmentSeeder::class]);

    $chart = app(OrgChartService::class)->build('2569');
    $name = fn (?int $id) => $id === null ? null : $chart['people'][$id]['name'];
    $groups = collect($chart['groups'])->keyBy('code');

    expect($groups->keys()->all())->toBe(['admin_affairs', 'academic', 'student_affairs', 'general_admin', 'policy_planning'])
        ->and($chart['orderNo'])->toBe('431/2569')
        ->and($name($chart['director']))->toBe('นายไกร ธรรมากาศ')
        ->and($groups->map(fn ($g) => [$name($g['executive']), $name($g['groupHead']), count($g['sections'])])->all())->toBe([
            'admin_affairs' => ['นางพิสมัย พัฒนากุล', 'นางมาลี เจริญสุข', 12],
            'academic' => ['นางษรวรัศศ์ วงค์อารยกร', 'นางสาวเสาวภา มณีมูล', 17],
            'student_affairs' => ['นางธิดาสวรรค์ แก่นแก้ว', 'นายศราวุธ น้ำสา', 10],
            'general_admin' => ['นางสาวกมลวรรณ ธรรมสอน', 'นายวิทยา มาทา', 16],
            'policy_planning' => ['นายศุภวัจน์ พรมตัน', 'นายสมพล อัตถะเรือง', 13],
        ]);

    expect($chart['departments'])->toHaveCount(10)
        ->and(collect($chart['departments'])->pluck('name')->all())->toBe(array_values(config('awes.departments')));

    foreach ($chart['departments'] as $department) {
        if ($department['head'] !== null) {
            $head = Teacher::find($department['head']);
            expect($head->is_department_head)->toBeTrue()->and($head->department)->toBe($department['name']);
        }
    }
});

test('sections are main sections only and count their sub-sections\' members once', function () {
    [$group, $main, $sub] = orgStructure();
    [$a, $b, $c] = Teacher::factory()->count(3)->create();
    orgDuty($a, $group, $main, DutyRole::Head);
    orgDuty($b, $group, $main, DutyRole::Member);
    orgDuty($b, $group, $sub, DutyRole::Member); // same person in the sub-section — counted once
    orgDuty($c, $group, $sub, DutyRole::Member);

    $sections = app(OrgChartService::class)->build('2569')['groups'][0]['sections'];

    expect(collect($sections)->pluck('code')->all())->toBe(['3', '4'])
        ->and($sections[0])->toMatchArray(['memberCount' => 3, 'subCount' => 1]);
});

test('the section head is the chair before the head, and null when nobody leads it', function () {
    [$group, $main] = orgStructure();
    [$head, $chair] = Teacher::factory()->count(2)->create();
    orgDuty($head, $group, $main, DutyRole::Head, 1);
    orgDuty($chair, $group, $main, DutyRole::Chair, 2);

    $sections = app(OrgChartService::class)->build('2569')['groups'][0]['sections'];

    expect($sections[0]['head'])->toBe($chair->id)
        ->and($sections[1]['head'])->toBeNull();
});

test('the chart needs at most 6 queries and is rebuilt after a duty changes', function () {
    [$group, $main] = orgStructure();
    $teacher = Teacher::factory()->create();
    $duty = orgDuty($teacher, $group, $main, DutyRole::Member);
    $service = app(OrgChartService::class);

    DB::enableQueryLog();
    $service->build('2569');
    expect(count(DB::getQueryLog()))->toBeLessThanOrEqual(6);
    DB::disableQueryLog();

    expect(Cache::has(OrgChartService::key('2569')))->toBeTrue();
    $duty->update(['role' => DutyRole::Head]);
    expect(Cache::has(OrgChartService::key('2569')))->toBeFalse()
        ->and($service->build('2569')['groups'][0]['sections'][0]['head'])->toBe($teacher->id);
});

test('the person endpoint lists duties most senior first, and 404 for an unknown person', function () {
    [$group, $main, , $headless] = orgStructure();
    $teacher = Teacher::factory()->create();
    orgDuty($teacher, $group, $headless, DutyRole::Member, 1);
    orgDuty($teacher, $group, null, DutyRole::GroupHead, 2);
    orgDuty($teacher, $group, $main, DutyRole::Head, 3);
    $supervisor = orgUser('supervisor');

    $this->actingAs($supervisor)
        ->getJson(route('supervisor.org-chart.person', ['teacher' => $teacher, 'year' => '2569']))
        ->assertOk()
        ->assertJsonPath('duties.*.role', ['group_head', 'head', 'member'])
        ->assertJsonPath('duties.1.sectionCode', '3');

    $this->actingAs($supervisor)->getJson(route('supervisor.org-chart.person', ['teacher' => 999999]))->assertNotFound();
});

test('a year without a duty order is rejected', function () {
    [$group, $main] = orgStructure();
    orgDuty(Teacher::factory()->create(), $group, $main, DutyRole::Member);

    $this->actingAs(orgUser('supervisor'))
        ->get(route('supervisor.org-chart', ['year' => '2500']))
        ->assertSessionHasErrors('year');
});
