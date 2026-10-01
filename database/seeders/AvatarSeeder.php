<?php

namespace Database\Seeders;

use App\Models\Teacher;
use App\Services\OrgChartService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * รูปประจำตัวบุคลากรจากเว็บไซต์โรงเรียน (160×160 WebP) — docs/avatars.md §2.
 * Copies each file to the public disk and sets teachers.avatar_url only when it is still empty,
 * so a photo the teacher changed later is never overwritten. Safe to re-run.
 * Must run after TeacherSeeder and SupervisorSeeder.
 */
class AvatarSeeder extends Seeder
{
    private const SOURCE_DIR = 'seeders/data/avatars';

    private const TARGET_DIR = 'avatars';

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $source = database_path(self::SOURCE_DIR);
        $manifest = json_decode((string) file_get_contents("{$source}/avatars_manifest.json"), true, flags: JSON_THROW_ON_ERROR);
        $disk = Storage::disk('public');

        // email (lower-case) → teacher
        $teachers = Teacher::with('user:id,email')->get()
            ->filter(fn (Teacher $teacher) => $teacher->user !== null)
            ->keyBy(fn (Teacher $teacher) => mb_strtolower($teacher->user->email));

        $set = 0;
        $kept = 0;
        $skipped = [];

        foreach ($manifest['items'] as $item) {
            $teacher = collect([$item['email'], $item['web_email']])
                ->filter()
                ->map(fn (string $email) => $teachers->get(mb_strtolower($email)))
                ->first(fn (?Teacher $teacher) => $teacher !== null);

            if ($teacher === null) {
                $skipped[] = $item['name'].($item['web_email'] ? " ({$item['web_email']})" : '');

                continue;
            }

            $path = self::TARGET_DIR.'/'.$item['file'];
            $disk->put($path, (string) file_get_contents("{$source}/{$item['file']}"));

            if ($teacher->avatar_url !== null) {
                $kept++;

                continue;
            }

            $teacher->update(['avatar_url' => $path]);
            $set++;
        }

        // bulk writes skip model events, so the org chart cache is cleared here
        OrgChartService::flush();

        $this->command?->info("รูปประจำตัว: ตั้งให้ {$set} คน · มีรูปอยู่แล้ว (ไม่ทับ) {$kept} คน");

        if ($skipped !== []) {
            $this->command?->warn('ข้ามบุคลากรที่ยังไม่มีบัญชีในระบบ: '.count($skipped).' คน');

            foreach ($skipped as $name) {
                $this->command?->warn("  - {$name}");
            }
        }
    }
}
