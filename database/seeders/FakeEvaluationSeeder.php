<?php

namespace Database\Seeders;

use App\Enums\EvaluationStatus;
use App\Models\AcademicYear;
use App\Models\EvaluationComponentScore;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Services\EvaluationScoringService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Seeder สำหรับจำลองข้อมูลรอบการประเมิน 10 รอบ และข้อมูลแบบประเมินของครูทุกคน (87 คน)
 * - 9 รอบในอดีต (2565 - 2569/1): ครูทุกคนประเมินครบถ้วน 100% (สถานะ reviewed)
 * - รอบล่าสุด (รอบที่ 10 - 2569/2): รอบปัจจุบัน (status open) พร้อมข้อมูลแบบประเมินครูครบทุกคน
 *   (กระจายสถานะ reviewed, submitted, draft, returned เพื่อให้กราฟ MIS แสดงผลครบทุกมิติ)
 */
class FakeEvaluationSeeder extends Seeder
{
    private const SUBJECTS_BY_DEPT = [
        'คณิตศาสตร์' => "คณิตศาสตร์พื้นฐาน (ค21101)\nคณิตศาสตร์เพิ่มเติม (ค21201)",
        'วิทยาศาสตร์' => "วิทยาศาสตร์กายภาพ (ว31101)\nฟิสิกส์ 1 (ว30201)",
        'เทคโนโลยี' => "การออกแบบและเทคโนโลยี (ว21103)\nวิทยาการคำนวณ (ว21104)",
        'ภาษาต่างประเทศ' => "ภาษาอังกฤษพื้นฐาน (อ21101)\nภาษาอังกฤษเพื่อการสื่อสาร (อ20201)",
        'ภาษาไทย' => "ภาษาไทยพื้นฐาน (ท21101)\nวรรณคดีวิจักษ์ (ท21102)",
        'สังคมศึกษา ศาสนาและวัฒนธรรม' => "สังคมศึกษา (ส21101)\nประวัติศาสตร์ (ส21102)",
        'การงานอาชีพ' => "การงานอาชีพและเทคโนโลยี (ง21101)\nงานเกษตรเพื่อชีวิต (ง20201)",
        'ศิลปศึกษาและดนตรี' => "ทัศนศิลป์ (ศ21101)\nดนตรี-นาฏศิลป์ (ศ21102)",
        'กิจกรรมพัฒนาผู้เรียน' => "แนะแนว (ก21901)\nลูกเสือ-เนตรนารี (ก21902)",
        'สุขศึกษาและพลศึกษา' => "สุขศึกษา (พ21101)\nพลศึกษา (พ21102)",
    ];

    private const COMMENTS = [
        'มีความมุ่งมั่นตั้งใจในการจัดการเรียนรู้และพัฒนาผู้เรียนอย่างต่อเนื่อง มีผลงานเชิงประจักษ์ชัดเจน',
        'ผลการปฏิบัติงานเป็นไปตามมาตรฐานวิทยฐานะ มีการใช้สื่อนวัตกรรมและเทคโนโลยีในการจัดการเรียนรู้อย่างเหมาะสม',
        'มีความรับผิดชอบในภาระงานที่ได้รับมอบหมายเป็นอย่างดี มีส่วนร่วมในกิจกรรมพัฒนาสถานศึกษาอย่างสม่ำเสมอ',
        'ปฏิบัติหน้าที่ด้วยความวิริยะอุตสาหะ เป็นแบบอย่างที่ดีด้านวินัยและจรรยาบรรณวิชาชีพ',
        'จัดการเรียนการสอนได้ตามเกณฑ์มาตรฐาน มีการวัดและประเมินผลผู้เรียนตามสภาพจริงและนำผลไปพัฒนา',
        'มีความคิดริเริ่มสร้างสรรค์ในการพัฒนาการจัดการเรียนรู้ มีมนุษยสัมพันธ์และทำงานร่วมกับผู้อื่นได้ดีมาก',
    ];

    public function run(): void
    {
        $scoring = app(EvaluationScoringService::class);

        // 1. หาผู้ประเมินหลัก (ผู้อำนวยการ)
        $directorTeacher = Teacher::where('position', 'ผู้อำนวยการ')->first();
        $directorUserId = $directorTeacher?->user_id
            ?? User::whereHas('role', fn ($q) => $q->where('role_name', 'supervisor'))->first()?->id
            ?? 1;

        // 2. ดึงรายชื่อครูทุกคนที่มีสิทธิ์รับการประเมิน (role teacher และ user เปิดใช้งานอยู่)
        $teachers = Teacher::whereHas('user', function ($q) {
            $q->where('is_active', true)->whereHas('role', fn ($r) => $r->where('role_name', 'teacher'));
        })->get();

        if ($teachers->isEmpty()) {
            $this->command?->warn('ไม่พบข้อมูลครู (role teacher) ในระบบ');
            return;
        }

        $this->command?->info("พบครูผู้รับการประเมินทั้งหมด {$teachers->count()} คน");

        // 3. กำหนดข้อมูลรอบการประเมิน 10 รอบ (ย้อนหลัง 5 ปีการศึกษา จนถึงรอบล่าสุด)
        $roundDefinitions = [
            ['year' => '2565', 'sem' => 1, 'name' => 'ครั้งที่ 2/2565', 'start' => '2022-04-01', 'end' => '2022-09-30', 'status' => 'closed', 'is_current' => false],
            ['year' => '2565', 'sem' => 2, 'name' => 'ครั้งที่ 1/2565', 'start' => '2022-10-01', 'end' => '2023-03-31', 'status' => 'closed', 'is_current' => false],
            ['year' => '2566', 'sem' => 1, 'name' => 'ครั้งที่ 2/2566', 'start' => '2023-04-01', 'end' => '2023-09-30', 'status' => 'closed', 'is_current' => false],
            ['year' => '2566', 'sem' => 2, 'name' => 'ครั้งที่ 1/2566', 'start' => '2023-10-01', 'end' => '2024-03-31', 'status' => 'closed', 'is_current' => false],
            ['year' => '2567', 'sem' => 1, 'name' => 'ครั้งที่ 2/2567', 'start' => '2024-04-01', 'end' => '2024-09-30', 'status' => 'closed', 'is_current' => false],
            ['year' => '2567', 'sem' => 2, 'name' => 'ครั้งที่ 1/2567', 'start' => '2024-10-01', 'end' => '2025-03-31', 'status' => 'closed', 'is_current' => false],
            ['year' => '2568', 'sem' => 1, 'name' => 'ครั้งที่ 2/2568', 'start' => '2025-04-01', 'end' => '2025-09-30', 'status' => 'closed', 'is_current' => false],
            ['year' => '2568', 'sem' => 2, 'name' => 'ครั้งที่ 1/2568', 'start' => '2025-10-01', 'end' => '2026-03-31', 'status' => 'closed', 'is_current' => false],
            ['year' => '2569', 'sem' => 1, 'name' => 'ครั้งที่ 2/2569', 'start' => '2026-04-01', 'end' => '2026-09-30', 'status' => 'closed', 'is_current' => false],
            // รอบที่ 10 (รอบล่าสุด - ปัจจุบัน)
            ['year' => '2569', 'sem' => 2, 'name' => 'ครั้งที่ 1/2569', 'start' => '2026-10-01', 'end' => '2027-03-31', 'status' => 'open', 'is_current' => true],
        ];

        // ลบรอบทดสอบที่เป็นดราฟต์ที่ไม่มีข้อมูล (เช่น period id=7)
        EvaluationPeriod::where('status', 'draft')->whereDoesntHave('teacherEvaluations')->delete();

        // รีเซ็ตสถานะ is_current ของทุกปีการศึกษาไว้ก่อน
        AcademicYear::query()->update(['is_current' => false]);

        $createdPeriods = [];

        foreach ($roundDefinitions as $index => $round) {
            $year = AcademicYear::firstOrCreate(
                ['year_name' => $round['year'], 'semester' => $round['sem']],
                ['is_current' => $round['is_current'], 'achievement_target_percent' => 68.00]
            );

            if ($round['is_current']) {
                $year->update(['is_current' => true]);
            }

            $startDate = Carbon::parse($round['start']);
            $endDate = Carbon::parse($round['end']);
            $isOpen = $round['status'] === 'open';

            $period = EvaluationPeriod::updateOrCreate(
                ['academic_year_id' => $year->id, 'period_name' => $round['name']],
                [
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'form_key' => 'kso3-2568',
                    'status' => $round['status'],
                    'opens_at' => $startDate->copy()->startOfDay(),
                    'closes_at' => $endDate->copy()->endOfDay(),
                    'review_closes_at' => $endDate->copy()->addDays(15)->endOfDay(),
                    'opened_by' => $directorUserId,
                    'closed_by' => $isOpen ? null : $directorUserId,
                ]
            );

            $createdPeriods[] = [
                'index' => $index + 1,
                'period' => $period,
                'is_latest' => $round['is_current'],
            ];
        }

        $this->command?->info('สร้าง/อัปเดตรอบการประเมินครบ 10 รอบเรียบร้อยแล้ว');

        // 4. สร้างข้อมูลแบบประเมินสำหรับครูทุกคนในแต่ละรอบ
        foreach ($createdPeriods as $item) {
            /** @var EvaluationPeriod $period */
            $period = $item['period'];
            $isLatest = $item['is_latest'];
            $roundNo = $item['index'];

            $this->command?->info("กำลังประมวลผลรอบที่ {$roundNo}/10: {$period->period_name} ({$period->academicYear->year_name}/{$period->academicYear->semester}) ...");

            DB::transaction(function () use ($teachers, $period, $isLatest, $directorUserId, $scoring) {
                // จัดลำดับครูเพื่อสุ่มสถานะในรอบล่าสุด
                $teacherIndex = 0;

                foreach ($teachers as $teacher) {
                    $teacherIndex++;

                    // กำหนดสถานะของแบบประเมิน
                    if (! $isLatest) {
                        // รอบที่ 1-9 ในอดีต: ประเมินเสร็จสมบูรณ์ 100%
                        $status = EvaluationStatus::Reviewed;
                    } else {
                        // รอบที่ 10 (รอบล่าสุด):
                        // สุ่มแบบมีแบบแผนเพื่อให้ MIS Dashboard สวยงามและสมจริง
                        // - แผนกการงานอาชีพและสุขศึกษา ให้มีสัดส่วนส่งต่ำกว่าปกติเล็กน้อย เพื่อแสดงป้ายเตือน "ต้องติดตาม"
                        $isLowDept = in_array($teacher->department, ['การงานอาชีพ', 'สุขศึกษาและพลศึกษา'], true);

                        if ($isLowDept && ($teacherIndex % 2 === 0)) {
                            $status = ($teacherIndex % 4 === 0) ? EvaluationStatus::Draft : EvaluationStatus::Returned;
                        } elseif ($teacherIndex <= 54) {
                            $status = EvaluationStatus::Reviewed;   // ~62% ประเมินแล้ว
                        } elseif ($teacherIndex <= 74) {
                            $status = EvaluationStatus::Submitted;  // ~23% ส่งแล้ว รอ ผอ. ประเมิน
                        } elseif ($teacherIndex <= 82) {
                            $status = EvaluationStatus::Draft;      // ~9% อยู่ระหว่างจัดทำ
                        } else {
                            $status = EvaluationStatus::Returned;   // ~5% ส่งกลับให้แก้ไข
                        }
                    }

                    $this->createOrUpdateEvaluation(
                        $teacher,
                        $period,
                        $status,
                        $directorUserId,
                        $scoring
                    );
                }
            });
        }

        $this->command?->info('จำลองข้อมูลเสร็จสิ้นสมบูรณ์ 100%!');
    }

    private function createOrUpdateEvaluation(
        Teacher $teacher,
        EvaluationPeriod $period,
        EvaluationStatus $status,
        int $directorUserId,
        EvaluationScoringService $scoring
    ): void {
        $dept = $teacher->department ?? 'คณิตศาสตร์';
        $subjects = self::SUBJECTS_BY_DEPT[$dept] ?? "วิชาการสอนระดับชั้นมัธยมศึกษา (ว21101)\nวิชาการสอนเพิ่มเติม (ว21201)";

        $submittedAt = null;
        $reviewedAt = null;
        $returnedReason = null;

        if ($status === EvaluationStatus::Submitted) {
            $submittedAt = Carbon::parse($period->start_date)->addDays(rand(10, 45));
            if ($submittedAt->isFuture()) {
                $submittedAt = now()->subDays(rand(1, 10));
            }
        } elseif ($status === EvaluationStatus::Reviewed) {
            $submittedAt = Carbon::parse($period->start_date)->addDays(rand(10, 30));
            $reviewedAt = Carbon::parse($submittedAt)->addDays(rand(2, 7));
            if ($reviewedAt->isFuture()) {
                $submittedAt = now()->subDays(rand(5, 12));
                $reviewedAt = now()->subDays(rand(1, 4));
            }
        } elseif ($status === EvaluationStatus::Returned) {
            $submittedAt = now()->subDays(rand(3, 8));
            $returnedReason = 'กรุณาแนบเอกสารหลักฐานร่องรอยการจัดการเรียนรู้ในองค์ประกอบที่ 1 ให้ครบถ้วนสมบูรณ์';
        }

        // ค้นหาหรือสร้างแบบประเมินของครูในรอบนี้
        $evaluation = TeacherEvaluation::updateOrCreate(
            [
                'teacher_id' => $teacher->id,
                'period_id' => $period->id,
            ],
            [
                'evaluated_by' => $status === EvaluationStatus::Reviewed ? $directorUserId : null,
                'form_key' => 'kso3-2568',
                'position_at_eval' => $teacher->position ?? 'ครู',
                'salary' => rand(28000, 56000),
                'school_name' => 'โรงเรียนพานพิทยาคม',
                'subjects_taught' => $subjects,
                'grade_levels_taught' => 'ม.1, ม.4',
                'teaching_hours_per_week' => rand(16, 22),
                'sick_leave_times' => rand(0, 2),
                'sick_leave_days' => rand(0, 3),
                'personal_leave_times' => rand(0, 1),
                'personal_leave_days' => rand(0, 2),
                'other_leave_times' => 0,
                'other_leave_days' => 0,
                'late_count' => rand(0, 1),
                'status' => $status,
                'submitted_at' => $submittedAt,
                'reviewed_at' => $reviewedAt,
                'returned_reason' => $returnedReason,
            ]
        );

        // กำหนดระดับคะแนนจำลอง (Tier: ดีเด่น 45%, ดีมาก 40%, ดี 12%, พอใช้ 3%)
        $seedRandom = ($teacher->id * 17 + $period->id * 31) % 100;
        if ($seedRandom < 45) {
            $targetTier = 'ดีเด่น'; // 90.00 - 98.00
        } elseif ($seedRandom < 85) {
            $targetTier = 'ดีมาก'; // 80.00 - 89.99
        } elseif ($seedRandom < 97) {
            $targetTier = 'ดี';    // 70.00 - 79.99
        } else {
            $targetTier = 'พอใช้';  // 60.00 - 69.99
        }

        $includeSupervisor = in_array($status, [EvaluationStatus::Reviewed], true);

        // สร้างรายละเอียดคะแนนองค์ประกอบ 1, 2, 3
        $c1Details = $this->buildC1Details($targetTier, $includeSupervisor);
        $c2Details = $this->buildC2Details($targetTier, $includeSupervisor);
        $c3Details = $this->buildC3Details($targetTier, $includeSupervisor);

        // บันทึก/อัปเดต evaluation_component_scores
        $c1 = $evaluation->componentScores()->updateOrCreate(
            ['component_no' => 1],
            ['component_name' => 'การสอน', 'full_score' => 80.00, 'details' => $c1Details]
        );
        $c2 = $evaluation->componentScores()->updateOrCreate(
            ['component_no' => 2],
            ['component_name' => 'การมีส่วนร่วม', 'full_score' => 10.00, 'details' => $c2Details]
        );
        $c3 = $evaluation->componentScores()->updateOrCreate(
            ['component_no' => 3],
            ['component_name' => 'วินัย', 'full_score' => 10.00, 'details' => $c3Details]
        );

        // คำนวณคะแนนผ่าน EvaluationScoringService เพื่อให้ค่าตรงตาม Business Logic 100%
        $evaluation->load('componentScores');
        $totals = $scoring->apply($evaluation);

        foreach ([$c1, $c2, $c3] as $comp) {
            $comp->save();
        }

        // หากเป็นสถานะ Reviewed ให้สร้าง EvaluationResult
        if ($status === EvaluationStatus::Reviewed && $totals['supervisor'] !== null) {
            $resultLevel = $scoring->resultLevel($totals['supervisor']);
            $comment = self::COMMENTS[($teacher->id + $period->id) % count(self::COMMENTS)];

            $selfSigned = $period->end_date->copy()->subDays(rand(1, 3));
            $supSigned = $period->end_date->copy()->addDays(rand(2, 6));
            if ($supSigned->isFuture()) {
                $selfSigned = now()->subDays(rand(5, 10));
                $supSigned = now()->subDays(rand(1, 4));
            }

            $evaluation->result()->updateOrCreate([], [
                'total_self_score' => $totals['self'],
                'total_supervisor_score' => $totals['supervisor'],
                'result_level' => $resultLevel,
                'supervisor_comment' => $comment,
                'self_signed_date' => $selfSigned,
                'supervisor_signed_date' => $supSigned,
                'acknowledged' => true,
                'acknowledged_date' => $supSigned->copy()->addDays(1),
                'witness_name' => null,
            ]);
        } elseif ($status !== EvaluationStatus::Reviewed) {
            // หากไม่ใช่สถานะ Reviewed ให้ลบผลประเมินสรุปเดิมออก
            $evaluation->result()?->delete();
        }
    }

    private function buildC1Details(string $tier, bool $includeSupervisor): array
    {
        $part1Codes = [
            '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8',
            '2.1', '2.2', '2.3', '2.4',
            '3.1', '3.2', '3.3',
        ];

        $part1 = [];
        foreach ($part1Codes as $code) {
            $selfLevel = match ($tier) {
                'ดีเด่น' => 4,
                'ดีมาก' => rand(0, 1) ? 4 : 3,
                'ดี' => 3,
                default => rand(0, 1) ? 3 : 2,
            };

            $supLevel = $includeSupervisor
                ? match ($tier) {
                    'ดีเด่น' => (rand(0, 5) === 0 ? 3 : 4),
                    'ดีมาก' => (rand(0, 1) ? 3 : 4),
                    'ดี' => 3,
                    default => (rand(0, 1) ? 2 : 3),
                }
                : null;

            $part1[$code] = [
                'self' => $selfLevel,
                'supervisor' => $supLevel,
                'note' => '',
                'evidence' => [],
            ];
        }

        $items = [];
        foreach (['method', 'qualitative', 'quantitative'] as $itemKey) {
            $selfL = match ($tier) {
                'ดีเด่น' => 4,
                'ดีมาก' => 4,
                'ดี' => 3,
                default => 2,
            };

            $supL = $includeSupervisor
                ? match ($tier) {
                    'ดีเด่น' => (rand(0, 4) === 0 ? 3 : 4),
                    'ดีมาก' => 3,
                    'ดี' => 3,
                    default => 2,
                }
                : null;

            $items[$itemKey] = [
                'self' => $selfL,
                'supervisor' => $supL,
                'evidence' => [],
            ];
        }

        return [
            'part1' => $part1,
            'part2' => [
                'items' => $items,
                'achievement' => [
                    'met' => true,
                    'percent' => rand(72, 98),
                    'students_total' => 200,
                    'target_percent' => 68,
                    'students_level3_up' => rand(150, 196),
                    'evidence' => [],
                ],
                'challenge_title' => 'การพัฒนาผลสัมฤทธิ์ทางการเรียนด้วยกระบวนการจัดการเรียนรู้เชิงรุก (Active Learning)',
                'excellence_works' => [],
            ],
        ];
    }

    private function buildC2Details(string $tier, bool $includeSupervisor): array
    {
        $selfL = match ($tier) {
            'ดีเด่น' => 5,
            'ดีมาก' => rand(0, 1) ? 5 : 4,
            'ดี' => 4,
            default => 3,
        };

        $supL = $includeSupervisor
            ? match ($tier) {
                'ดีเด่น' => 5,
                'ดีมาก' => 4,
                'ดี' => 4,
                default => 3,
            }
            : null;

        return [
            'self' => $selfL,
            'supervisor' => $supL,
            'attendance' => [
                'note' => '',
                'late_count' => 0,
                'early_leave_count' => 0,
            ],
            'daily_duty' => [
                'days' => ['mon', 'thu'],
                'points' => ['school_front', 'canteen'],
                'assigned_times' => 10,
                'done_times' => 10,
                'other_point' => '',
                'evidence' => [],
            ],
            'contributions' => [],
            'assigned_roles' => [],
            'completion_percent' => null,
        ];
    }

    private function buildC3Details(string $tier, bool $includeSupervisor): array
    {
        $items = [];
        for ($i = 1; $i <= 10; $i++) {
            $selfL = match ($tier) {
                'ดีเด่น' => 4,
                'ดีมาก' => (rand(0, 2) === 0 ? 3 : 4),
                'ดี' => 3,
                default => (rand(0, 1) ? 2 : 3),
            };

            $supL = $includeSupervisor
                ? match ($tier) {
                    'ดีเด่น' => (rand(0, 4) === 0 ? 3 : 4),
                    'ดีมาก' => 3,
                    'ดี' => 3,
                    default => (rand(0, 1) ? 2 : 3),
                }
                : null;

            $items[$i] = [
                'self' => $selfL,
                'supervisor' => $supL,
            ];
        }

        return ['items' => $items];
    }
}
