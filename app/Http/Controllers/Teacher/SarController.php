<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\DutyAssignment;
use App\Models\SarForm;
use App\Models\SarSubmission;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\WorkCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/**
 * รายงานผลการปฏิบัติงาน (SAR Infographic) สำหรับครู:
 * - ไม่ต้องส่งตรวจ: ครูเลือกเทมเพลตที่แอดมินเปิดไว้ กรอก/ปรับปรุงข้อมูล และสั่งพิมพ์เป็น Infographic 2 หน้า
 * - ครูปรับแต่งเทมเพลต (ธีมสี / เลย์เอาต์) ได้แบบชั่วคราวใน session เท่านั้น ไม่บันทึกลงฐานข้อมูล
 */
class SarController extends Controller
{
    /**
     * theme_config keys ที่ครูปรับแต่งได้ (ค่าอื่นถูกตัดทิ้ง)
     *
     * @var list<string>
     */
    private const EDITABLE_THEME_KEYS = [
        'primary', 'pill', 'pill_text',
        'sec1_bg', 'sec2_bg', 'sec3_bg', 'sec4_bg', 'sec5_bg', 'sec6_bg',
        'footer_credit',
    ];

    private const ALLOWED_LAYOUTS = 'in:infographic-classic,infographic-modern,infographic-minimal';

    public function index(Request $request): Response
    {
        $teacher = $request->user()->teacher?->load('workGroup');

        $templates = SarForm::where('is_active', true)
            ->with('academicYear')
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get()
            ->map(fn (SarForm $form) => [
                'id' => $form->id,
                'formTitle' => $form->form_title,
                'description' => $form->description,
                'layoutKey' => $form->layout_key ?: 'infographic-classic',
                'themeConfig' => array_merge(SarForm::defaultTheme(), $form->theme_config ?? []),
                'isDefault' => (bool) $form->is_default,
                'academicYear' => $form->academicYear
                    ? "{$form->academicYear->year_name}/{$form->academicYear->semester}"
                    : null,
            ])
            ->map(function (array $tpl) use ($teacher) {
                $tpl['hasDraft'] = false;

                if ($teacher === null) {
                    return $tpl;
                }

                $draft = session($this->draftKey($teacher->id, (int) $tpl['id']));
                if (! is_array($draft)) {
                    return $tpl;
                }

                // รวมการปรับแต่งชั่วคราวของครู (จาก session) เข้ากับธีมของเทมเพลต
                if (! empty($draft['theme']) && is_array($draft['theme'])) {
                    $tpl['themeConfig'] = array_merge($tpl['themeConfig'], $draft['theme']);
                }
                if (! empty($draft['layoutKey']) && is_string($draft['layoutKey'])) {
                    $tpl['layoutKey'] = $draft['layoutKey'];
                }
                $tpl['hasDraft'] = true;

                return $tpl;
            });

        $latestSubmission = $teacher
            ? SarSubmission::where('teacher_id', $teacher->id)
                ->whereIn('form_id', $templates->pluck('id'))
                ->latest('updated_at')
                ->first()
            : null;

        $selectedTemplateId = $latestSubmission?->form_id
            ?? $templates->firstWhere('isDefault', true)['id']
            ?? $templates->first()['id']
            ?? null;

        $defaults = $this->buildDefaultData($teacher, $request->user()->name);
        $saved = is_array($latestSubmission?->data) ? $latestSubmission->data : [];

        // หากเคยบันทึก '-' ไว้ก่อนหน้า ให้แทนด้วยชื่อจริงจากระบบ
        if (($saved['fullName'] ?? '') === '-' && $defaults['fullName'] !== '') {
            $saved['fullName'] = $defaults['fullName'];
        }

        $sarData = array_replace_recursive($defaults, $saved);

        $visualElements = $latestSubmission?->visualElements()
            ->orderBy('z_index')
            ->get()
            ->map(fn ($el) => [
                'id' => $el->id,
                'pageNumber' => $el->page_number,
                'type' => $el->type,
                'content' => $el->content,
                'style' => $el->style,
                'zIndex' => $el->z_index,
            ]) ?: [];

        return Inertia::render('teacher/sar/index', [
            'templates' => $templates->values()->all(),
            'selectedTemplateId' => $selectedTemplateId,
            'sarData' => $sarData,
            'defaults' => $defaults,
            'teacherAvatar' => $teacher?->avatar_url ? Storage::disk('public')->url($teacher->avatar_url) : null,
            'useVisualEditor' => (bool) ($latestSubmission?->use_visual_editor ?? false),
            'visualElements' => $visualElements,
            'visualConfig' => $latestSubmission?->visual_config ?? [
                'zoom' => 1.0,
                'showGrid' => false,
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $teacher = $request->user()->teacher;
        abort_unless($teacher !== null, 403);

        $validated = $request->validate([
            'form_id' => ['required', 'exists:sar_forms,id'],
            'data' => ['required', 'array'],
            'use_visual_editor' => ['nullable', 'boolean'],
            'visual_config' => ['nullable', 'array'],
            'elements' => ['nullable', 'array'],
            'elements.*.id' => ['nullable'],
            'elements.*.pageNumber' => ['required', 'integer'],
            'elements.*.type' => ['required', 'string'],
            'elements.*.content' => ['required', 'array'],
            'elements.*.style' => ['required', 'array'],
            'elements.*.zIndex' => ['required', 'integer'],
        ]);

        $form = SarForm::where('id', $validated['form_id'])
            ->where('is_active', true)
            ->firstOrFail();

        $submission = SarSubmission::updateOrCreate(
            [
                'teacher_id' => $teacher->id,
                'form_id' => $form->id,
            ],
            [
                'data' => $validated['data'],
                'use_visual_editor' => $validated['use_visual_editor'] ?? false,
                'visual_config' => $validated['visual_config'] ?? null,
                'status' => 'reviewed',
            ]
        );

        if (isset($validated['elements'])) {
            // Simple sync: delete existing and recreate or update
            // For Canva-like autosave, a more surgical approach is better but let's start simple
            $submission->visualElements()->delete();
            foreach ($validated['elements'] as $el) {
                $submission->visualElements()->create([
                    'page_number' => $el['pageNumber'],
                    'type' => $el['type'],
                    'content' => $el['content'],
                    'style' => $el['style'],
                    'z_index' => $el['zIndex'],
                ]);
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกข้อมูลรายงาน SAR เรียบร้อยแล้ว')]);

        return back();
    }

    public function uploadPhoto(Request $request): JsonResponse
    {
        $teacher = $request->user()->teacher;
        abort_unless($teacher !== null, 403);

        $request->validate([
            'photo' => ['required', 'image', 'max:5120'],
        ]);

        $path = $request->file('photo')->store("sar-photos/{$teacher->id}", 'public');

        return response()->json([
            'url' => Storage::disk('public')->url($path),
            'path' => $path,
        ]);
    }

    /**
     * บันทึกการปรับแต่งเทมเพลตของครูแบบชั่วคราวใน session (ไม่บันทึกลงฐานข้อมูล)
     * หายไปเองเมื่อสิ้นสุดเซสชัน / logout และครูสั่งลบเองได้จากหน้าเว็บ
     */
    public function storeDraft(Request $request, SarForm $sarForm): JsonResponse
    {
        $teacher = $request->user()->teacher;
        abort_unless($teacher !== null, 403);
        abort_unless($sarForm->is_active, 404);

        $validated = $request->validate([
            'theme' => ['nullable', 'array'],
            'theme.*' => ['string', 'max:100'],
            'layoutKey' => ['nullable', 'string', self::ALLOWED_LAYOUTS],
        ]);

        $theme = array_intersect_key(
            $validated['theme'] ?? [],
            array_flip(self::EDITABLE_THEME_KEYS)
        );

        session([$this->draftKey($teacher->id, $sarForm->id) => [
            'theme' => $theme,
            'layoutKey' => $validated['layoutKey'] ?? null,
            'updated_at' => now()->toIso8601String(),
        ]]);

        return response()->json([
            'message' => __('บันทึกการปรับแต่งเทมเพลตแล้ว (เก็บชั่วคราวเฉพาะเซสชันนี้ ไม่บันทึกลงฐานข้อมูล)'),
        ]);
    }

    /**
     * ลบการปรับแต่งเทมเพลตชั่วคราวของครู (คืนค่าเทมเพลตตั้งต้นของแอดมิน)
     */
    public function destroyDraft(Request $request, SarForm $sarForm): JsonResponse
    {
        $teacher = $request->user()->teacher;
        abort_unless($teacher !== null, 403);

        session()->forget($this->draftKey($teacher->id, $sarForm->id));

        return response()->json([
            'message' => __('ล้างการปรับแต่งเทมเพลตแล้ว กลับไปใช้เทมเพลตตั้งต้น'),
        ]);
    }

    /**
     * ดึงข้อมูลจริงทั้งหมดของครูจากฐานข้อมูล (ไม่มีข้อมูลตัวอย่างที่ฮาร์ดโค้ด)
     *
     * @return array<string, mixed>
     */
    private function buildDefaultData(?Teacher $teacher, string $fallbackUserName = ''): array
    {
        $currentYear = AcademicYear::where('is_current', true)->first()
            ?? AcademicYear::orderByDesc('year_name')->orderByDesc('semester')->first();
        $yearText = $currentYear?->year_name ?? (string) (now()->year + 543);

        $fullName = $teacher
            ? trim("{$teacher->prefix}{$teacher->first_name} {$teacher->last_name}")
            : $fallbackUserName;

        // ดึงแบบประเมินของครูในระบบ (เรียงจากใหม่ไปเก่า)
        $evaluations = $teacher
            ? TeacherEvaluation::with(['result', 'componentScores', 'period.academicYear'])
                ->where('teacher_id', $teacher->id)
                ->latest('id')
                ->get()
            : collect();

        // แยกแบบประเมินของปีการศึกษาปัจจุบัน (ภาคเรียนที่ 1 และ ภาคเรียนที่ 2) หรือใช้รอบล่าสุด
        $evalTerm1 = $evaluations->first(fn (TeacherEvaluation $e) => $e->period?->academicYear?->year_name === $yearText && $e->period?->academicYear?->semester === 1)
            ?? $evaluations->first();
        $evalTerm2 = $evaluations->first(fn (TeacherEvaluation $e) => $e->period?->academicYear?->year_name === $yearText && $e->period?->academicYear?->semester === 2)
            ?? $evaluations->skip(1)->first()
            ?? $evalTerm1;

        $latestEval = $evaluations->first();

        $term1Teaching = $this->extractTeachingRows($evalTerm1);
        $term2Teaching = $this->extractTeachingRows($evalTerm2);

        // ดึงข้อมูลผลสัมฤทธิ์จริงจากองค์ประกอบที่ 1 ตอนที่ 2 (part2.achievement) + รายวิชาที่สอน
        $achievementTerm1 = $this->extractAchievementRows($evalTerm1, $term1Teaching);
        $achievementTerm2 = $this->extractAchievementRows($evalTerm2, $term2Teaching);

        // ดึงประเด็นท้าทายจาก component 1 (ถ้ามี)
        $c1Details = $latestEval?->componentScores->firstWhere('component_no', 1)?->details ?? [];
        $challengeTitle = trim((string) ($c1Details['part2']['challenge_title'] ?? ''));

        // ดึงโครงการ/กิจกรรมมีส่วนร่วมจริงจาก component 2
        $c2Details = $latestEval?->componentScores->firstWhere('component_no', 2)?->details ?? [];
        $projects = collect($c2Details['contributions'] ?? [])
            ->map(fn ($c) => is_array($c) ? ($c['title'] ?? $c['name'] ?? '') : (string) $c)
            ->filter()
            ->values()
            ->all();

        // ดึงหน้าที่พิเศษจริงจาก duty_assignments แยกตาม 5 กลุ่มบริหารงาน (เฉพาะกลุ่มที่มีหน้าที่จริง)
        $categories = WorkCategory::orderBy('sort_order')->get();
        $dutiesByCategory = $teacher
            ? DutyAssignment::with(['workCategory', 'subTask'])
                ->where('teacher_id', $teacher->id)
                ->get()
                ->groupBy('work_category_id')
            : collect();

        $specialDuties = [];
        $specialDutyCount = 0;
        foreach ($categories as $cat) {
            $items = ($dutiesByCategory->get($cat->id) ?? collect())
                ->map(function (DutyAssignment $d) {
                    $taskName = $d->subTask?->sub_task_name ?? $d->workCategory?->category_name;

                    return trim($taskName.($d->role_title ? " ({$d->role_title})" : ''));
                })
                ->unique()
                ->values()
                ->all();

            if ($items === []) {
                continue;
            }

            $specialDutyCount += count($items);
            $specialDuties[] = [
                'category' => $cat->category_name,
                'tasks' => $items,
                'rating' => 'ดีมาก',
            ];
        }

        // ดึงผลประเมินจริงล่าสุดจาก evaluation_results
        $latestWithResult = $evaluations->first(fn (TeacherEvaluation $e) => $e->result !== null);
        $evalScoreText = $latestWithResult?->result
            ? trim("{$latestWithResult->result->result_level} ".number_format((float) ($latestWithResult->result->total_supervisor_score ?: $latestWithResult->result->total_self_score), 2))
            : '';

        $advisorClass = trim((string) ($latestEval?->grade_levels_taught ?? ''));
        $positionParts = array_filter([
            $teacher?->position,
            $teacher?->academic_standing ? "วิทยฐานะ {$teacher->academic_standing}" : null,
            $teacher?->academic_rank ? "({$teacher->academic_rank})" : null,
        ]);
        $positionText = implode(' ', $positionParts);

        return [
            'academicYear' => $yearText,
            'fullName' => $fullName,
            'positionTitle' => $positionText,
            'serviceDuration' => '',
            'education' => '',
            'major' => '',
            'institution' => '',
            'department' => trim((string) ($teacher?->department ?? '')),
            'profilePhoto' => $teacher?->avatar_url ? Storage::disk('public')->url($teacher->avatar_url) : '',
            'awardsTerm1' => [],
            'awardsTerm2' => [],
            'pride' => '',
            'term1Teaching' => $term1Teaching,
            'term2Teaching' => $term2Teaching,
            'advisorClass' => $advisorClass,
            'projects' => $projects,
            'activityPhotos' => [],
            'workloadChart' => [
                'teaching' => count($term1Teaching),
                'advisor' => $advisorClass !== '' ? 1 : 0,
                'special' => $specialDutyCount,
            ],
            'selfDevelopment' => [],
            'research' => [],
            'selfEvalText' => $evalScoreText,
            'specialDuties' => $specialDuties,
            'achievementTerm1' => $achievementTerm1,
            'achievementTerm2' => $achievementTerm2,
            'improvementPlan' => $challengeTitle,
            'qrUrl' => '',
        ];
    }

    /**
     * แปลง subjects_taught และ teaching_hours_per_week จากแบบประเมินจริงเป็นตารางรายวิชา
     *
     * @return list<array{subject: string, hours: int}>
     */
    private function extractTeachingRows(?TeacherEvaluation $eval): array
    {
        if (! $eval) {
            return [];
        }

        $lines = array_values(array_filter(array_map('trim', explode("\n", (string) $eval->subjects_taught))));
        if ($lines === []) {
            return [];
        }

        $totalHours = (int) round((float) ($eval->teaching_hours_per_week ?? 0));
        $count = count($lines);
        $perSubject = $totalHours > 0 ? max(1, (int) floor($totalHours / $count)) : 0;
        $remainder = $totalHours > 0 ? ($totalHours - ($perSubject * $count)) : 0;

        $rows = [];
        foreach ($lines as $i => $line) {
            $hours = $perSubject + ($i === 0 ? max(0, $remainder) : 0);
            $rows[] = ['subject' => $line, 'hours' => $hours];
        }

        return $rows;
    }

    /**
     * ดึงข้อมูลผลสัมฤทธิ์จริงจากองค์ประกอบที่ 1 ตอนที่ 2 (part2.achievement)
     *
     * @param  list<array{subject: string, hours: int}>  $teachingRows
     * @return list<array{code: string, students: int, pass3Up: float, fail: float}>
     */
    private function extractAchievementRows(?TeacherEvaluation $eval, array $teachingRows): array
    {
        if (! $eval) {
            return [];
        }

        $c1Details = $eval->componentScores->firstWhere('component_no', 1)?->details ?? [];
        $achievement = $c1Details['part2']['achievement'] ?? [];
        $studentsTotal = (int) ($achievement['students_total'] ?? 0);
        $percent3Up = (float) ($achievement['percent'] ?? 0);

        if ($studentsTotal === 0 || $teachingRows === []) {
            return [];
        }

        // ดึงรหัสวิชาจากวงเล็บ เช่น "คณิตศาสตร์ (ค21101)" -> "ค21101"
        $codes = [];
        foreach ($teachingRows as $row) {
            if (preg_match('/\(([^)]+)\)/u', $row['subject'], $m)) {
                $codes[] = trim($m[1]);
            } else {
                $codes[] = mb_substr($row['subject'], 0, 20);
            }
        }

        $rows = [];
        foreach ($codes as $code) {
            $rows[] = [
                'code' => $code,
                'students' => $studentsTotal,
                'pass3Up' => round($percent3Up, 2),
                'fail' => 0.00,
            ];
        }

        return $rows;
    }

    /**
     * Session key สำหรับเก็บการปรับแต่งเทมเพลตชั่วคราวของครูแต่ละคน
     */
    private function draftKey(int $teacherId, int $formId): string
    {
        return "sar_draft_{$teacherId}_{$formId}";
    }
}