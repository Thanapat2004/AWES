<?php

namespace Database\Seeders;

use App\Enums\DutyRole;
use App\Models\DutyAssignment;
use App\Models\SubTask;
use App\Models\Teacher;
use App\Models\WorkCategory;
use App\Services\OrgChartService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * กลุ่มงาน + งานตามคำสั่ง + การแต่งตั้งบุคลากร (คำสั่งที่ 431/2569) — docs/duty-assignments.md §2.
 * The order is the source of truth: each run replaces that academic year's assignments, so it is safe to re-run.
 * Must run after TeacherSeeder and SupervisorSeeder.
 */
class DutyAssignmentSeeder extends Seeder
{
    private const STRUCTURE_FILE = 'work_structure_2569.json';

    private const ASSIGNMENTS_FILE = 'duty_assignments_2569.json';

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $structure = $this->readJson(self::STRUCTURE_FILE);
        $data = $this->readJson(self::ASSIGNMENTS_FILE);

        // email (lower-case) → teacher id
        $teacherIds = Teacher::query()
            ->join('users', 'users.id', '=', 'teachers.user_id')
            ->pluck('teachers.id', 'users.email')
            ->mapWithKeys(fn ($id, $email) => [mb_strtolower($email) => $id]);

        $skipped = [];
        $inserted = 0;
        $groupsSet = 0;

        DB::transaction(function () use ($structure, $data, $teacherIds, &$skipped, &$inserted, &$groupsSet) {
            [$groupIds, $sectionIds] = $this->seedStructure($structure);

            DutyAssignment::where('academic_year', $data['academic_year'])->delete();

            $now = now();
            $rows = [];

            foreach ($data['assignments'] as $i => $item) {
                $teacherId = $this->teacherId($item['email'], $teacherIds);

                if ($teacherId === null) {
                    $skipped[$item['name']] = $item['email'];

                    continue;
                }

                $groupId = $groupIds[$item['group']] ?? throw new RuntimeException("Unknown work group {$item['group']}");
                $sectionId = null;

                if ($item['section'] !== null) {
                    $sectionId = $sectionIds[$item['group']][$item['section']]
                        ?? throw new RuntimeException("Unknown section {$item['group']} {$item['section']}");
                }

                $rows[] = [
                    'teacher_id' => $teacherId,
                    'work_category_id' => $groupId,
                    'sub_task_id' => $sectionId,
                    'role' => DutyRole::from($item['role'])->value,
                    'role_title' => $item['role_title'],
                    'academic_year' => $data['academic_year'],
                    'order_no' => $data['order_no'],
                    'sort_order' => $i + 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($rows, 200) as $chunk) {
                DutyAssignment::insert($chunk);
            }
            $inserted = count($rows);

            // สังกัดกลุ่มงานหลัก — only fill empty values so an admin's correction is never overwritten.
            foreach ($data['teacher_work_groups'] as $item) {
                $teacherId = $this->teacherId($item['email'], $teacherIds);

                if ($teacherId === null) {
                    continue;
                }

                $groupsSet += Teacher::whereKey($teacherId)
                    ->whereNull('work_category_id')
                    ->update(['work_category_id' => $groupIds[$item['work_group']]]);
            }
        });

        // bulk writes skip model events, so the org chart cache is cleared here
        OrgChartService::flush();

        $this->command?->info(sprintf(
            'คำสั่ง %s: %d กลุ่มงาน · %d งาน · %d หน้าที่ · ตั้งสังกัดกลุ่มงานให้ %d คน',
            $data['order_no'],
            count($structure['groups']),
            count($structure['sections']),
            $inserted,
            $groupsSet,
        ));

        if ($skipped !== []) {
            $this->command?->warn('ข้ามบุคลากรที่ยังไม่มีบัญชี (ยังไม่มี email หรือไม่พบในระบบ): '.count($skipped).' คน');

            foreach ($skipped as $name => $email) {
                $this->command?->warn("  - {$name}".($email ? " ({$email})" : ' (ไม่มี email)'));
            }
        }
    }

    /**
     * @param  array{groups: list<array<string, mixed>>, sections: list<array<string, mixed>>}  $structure
     * @return array{array<string, int>, array<string, array<string, int>>} [group code → id, group code → section code → id]
     */
    private function seedStructure(array $structure): array
    {
        $groupIds = [];

        foreach ($structure['groups'] as $group) {
            $groupIds[$group['code']] = WorkCategory::updateOrCreate(
                ['code' => $group['code']],
                ['category_name' => $group['name'], 'sort_order' => $group['sort_order']],
            )->id;
        }

        $sectionIds = [];

        // Parents appear before their children in the file, but resolve parents in a second pass to be safe.
        foreach ($structure['sections'] as $section) {
            $sectionIds[$section['group']][$section['code']] = SubTask::updateOrCreate(
                ['category_id' => $groupIds[$section['group']], 'code' => $section['code']],
                ['sub_task_name' => $section['title'], 'sort_order' => $section['sort_order']],
            )->id;
        }

        foreach ($structure['sections'] as $section) {
            $parentId = $section['parent_code'] === null
                ? null
                : ($sectionIds[$section['group']][$section['parent_code']]
                    ?? throw new RuntimeException("Unknown parent {$section['group']} {$section['parent_code']}"));

            SubTask::whereKey($sectionIds[$section['group']][$section['code']])->update(['parent_id' => $parentId]);
        }

        return [$groupIds, $sectionIds];
    }

    /**
     * @param  Collection<string, int>  $teacherIds
     */
    private function teacherId(?string $email, $teacherIds): ?int
    {
        return $email === null ? null : $teacherIds->get(mb_strtolower($email));
    }

    /**
     * @return array<string, mixed>
     */
    private function readJson(string $file): array
    {
        $path = database_path("seeders/data/{$file}");

        return json_decode((string) file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    }
}
