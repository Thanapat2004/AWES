<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use Illuminate\Database\Seeder;

/**
 * รอบการประเมิน ปีงบประมาณ 2569 (docs/evaluation-form.md §7).
 *
 * evaluation_periods must belong to an academic year, so each round is attached to the
 * semester it mostly overlaps: ครั้งที่ 1 (ต.ค.–มี.ค.) → 2568/2, ครั้งที่ 2 (เม.ย.–ก.ย.) → 2569/1.
 */
class EvaluationPeriodSeeder extends Seeder
{
    private const PERIODS = [
        ['year' => '2568', 'semester' => 2, 'name' => 'ครั้งที่ 1', 'start' => '2025-10-01', 'end' => '2026-03-31'],
        ['year' => '2569', 'semester' => 1, 'name' => 'ครั้งที่ 2', 'start' => '2026-04-01', 'end' => '2026-09-30'],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach (self::PERIODS as $row) {
            $year = AcademicYear::firstOrCreate(
                ['year_name' => $row['year'], 'semester' => $row['semester']],
                ['is_current' => false],
            );

            $period = $year->evaluationPeriods()->updateOrCreate(
                ['period_name' => $row['name']],
                ['start_date' => $row['start'], 'end_date' => $row['end']],
            );

            // A new round is opened for its whole work period; later changes are the admin's (docs/admin.md §3.1).
            if ($period->wasRecentlyCreated) {
                $period->update([
                    'status' => 'open',
                    'opens_at' => $period->start_date->copy()->startOfDay(),
                    'closes_at' => $period->end_date->copy()->endOfDay()->startOfSecond(),
                ]);
            }
        }

        // Mark the year of the latest seeded round as current only when no year is current yet.
        if (! AcademicYear::where('is_current', true)->exists()) {
            AcademicYear::where('year_name', '2569')->where('semester', 1)->update(['is_current' => true]);
        }
    }
}
