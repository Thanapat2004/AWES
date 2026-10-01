<?php

namespace App\Services;

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\TeacherEvaluation;
use App\Support\ThaiDate;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Mpdf\Config\ConfigVariables;
use Mpdf\Config\FontVariables;
use Mpdf\Mpdf;
use Mpdf\Output\Destination;
use PhpOffice\PhpWord\TemplateProcessor;
use RuntimeException;
use ZipArchive;

/**
 * Fills the official Word form (resources/templates/evaluation/{form_key}.docx) — docs/evaluation-export.md.
 * Scores come from EvaluationScoringService, the same rules as the screen.
 */
class EvaluationExportService
{
    private const CHECKED = '☑';

    private const UNCHECKED = '☐';

    private const MARK = '✓';

    /** About 5 lines of the "วิชา" line on page 1 — more would move page 2 */
    private const SUBJECTS_MAX_CHARS = 450;

    /** result_level label → template checkbox key */
    private const RESULT_LEVELS = [
        'ดีเด่น' => 'excellent',
        'ดีมาก' => 'very_good',
        'ดี' => 'good',
        'พอใช้' => 'fair',
        'ปรับปรุง' => 'improve',
    ];

    public const FORMATS = ['docx', 'pdf'];

    /** Pages of the official kso3 form */
    public const PDF_PAGES = 9;

    public function __construct(private EvaluationScoringService $scoring) {}

    /**
     * Build the file in the given format ('docx' or 'pdf') and return the path of a temporary file.
     */
    public function toFile(TeacherEvaluation $evaluation, string $format = 'docx'): string
    {
        return $format === 'pdf' ? $this->toPdf($evaluation) : $this->toDocx($evaluation);
    }

    /**
     * Build the .docx and return the path of a temporary file (the caller deletes it after sending).
     */
    public function toDocx(TeacherEvaluation $evaluation): string
    {
        $this->prepare($evaluation);

        $template = resource_path("templates/evaluation/{$evaluation->form_key}.docx");
        abort_unless(is_file($template), 404, 'ยังไม่มีแบบฟอร์ม Word ของแบบประเมินชุดนี้');

        $processor = new TemplateProcessor($template);

        foreach ($this->values($evaluation) as $key => $value) {
            $processor->setValue($key, self::xml((string) $value));
        }

        foreach ($this->signaturePaths($evaluation) as $key => $image) {
            $image
                ? $processor->setImageValue($key, ['path' => $image, 'width' => 110, 'height' => 37, 'ratio' => true])
                : $processor->setValue($key, '');
        }

        if ($missing = $processor->getVariables()) {
            throw new RuntimeException('ช่องที่ยังไม่ถูกเติม: '.implode(', ', array_unique($missing)));
        }

        $path = self::temporaryPath('docx');
        $processor->saveAs($path);

        return $path;
    }

    /**
     * The same form as a PDF (resources/views/exports/evaluation/{form_key}.blade.php, rendered by mPDF with
     * TH Sarabun New embedded). Every page starts with its own page break, so it always has the official 9 pages.
     */
    public function toPdf(TeacherEvaluation $evaluation): string
    {
        $this->prepare($evaluation);

        $view = "exports.evaluation.{$evaluation->form_key}";
        abort_unless(view()->exists($view), 404, 'ยังไม่มีแบบฟอร์ม PDF ของแบบประเมินชุดนี้');

        $signatures = $this->signaturePaths($evaluation);
        $html = view($view, [
            'v' => $this->values($evaluation),
            'form' => $evaluation->form(),
            'signature' => $signatures['evaluator_signature'],
            'signatureAck' => $signatures['evaluator_signature_ack'],
        ])->render();

        $pdf = new Mpdf(self::mpdfConfig());
        $pdf->SetTitle('แบบประเมินผลการปฏิบัติงาน '.$evaluation->teacher->fullName());
        $pdf->WriteHTML($html);

        // The view starts each official page with a page break; more pages means some page overflowed.
        if ($pdf->page !== self::PDF_PAGES) {
            Log::warning('Evaluation PDF does not have the official page count', ['evaluation_id' => $evaluation->id, 'pages' => $pdf->page]);
        }

        $path = self::temporaryPath('pdf');
        $pdf->Output($path, Destination::FILE);

        return $path;
    }

    /**
     * mPDF settings: A4 like the Word form, TH Sarabun New for Thai (with OpenType shaping for vowels and tone marks)
     * and DejaVu Sans from mPDF for ☑ ☐ ✓.
     *
     * @return array<string, mixed>
     */
    public static function mpdfConfig(): array
    {
        $defaults = (new ConfigVariables)->getDefaults();
        $fonts = (new FontVariables)->getDefaults();
        // mPDF caches parsed font tables; keying the folder on the font files means a changed font never reuses stale data
        $fontDir = resource_path('fonts/th-sarabun-new');
        $fingerprint = substr(md5(implode('|', array_map(fn (string $file) => basename($file).filesize($file).filemtime($file), glob("{$fontDir}/*.ttf")))), 0, 12);
        $tempDir = storage_path("app/mpdf/{$fingerprint}");
        is_dir($tempDir) || mkdir($tempDir, 0755, true);

        return [
            'mode' => 'utf-8',
            'format' => 'A4',
            'margin_left' => 25,
            'margin_right' => 18,
            'margin_top' => 15,
            'margin_bottom' => 12,
            'tempDir' => $tempDir,
            'fontDir' => [...$defaults['fontDir'], $fontDir],
            'fontdata' => $fonts['fontdata'] + [
                'thsarabun' => [
                    'R' => 'THSarabunNew.ttf',
                    'B' => 'THSarabunNew-Bold.ttf',
                    'I' => 'THSarabunNew-Italic.ttf',
                    'BI' => 'THSarabunNew-BoldItalic.ttf',
                    'useOTL' => 0xFF,
                ],
            ],
            'default_font' => 'thsarabun',
            // Thai lines wrap at word boundaries: mPDF marks them with U+200B, which TH Sarabun New has no glyph for,
            // so missing characters are taken (invisibly) from DejaVu Sans instead of showing a box
            'useDictionaryLBR' => true,
            'useSubstitutions' => true,
            'backupSubsFont' => ['dejavusans'],
            'autoPageBreak' => true,
        ];
    }

    /**
     * Only a finalized result can be exported.
     */
    private function prepare(TeacherEvaluation $evaluation): void
    {
        abort_unless($evaluation->status === EvaluationStatus::Reviewed, 409, 'ยังไม่ได้ยืนยันผลการประเมิน');

        $evaluation->loadMissing(['componentScores', 'period.academicYear', 'teacher', 'result', 'evaluator.teacher']);
    }

    private static function temporaryPath(string $extension): string
    {
        $directory = storage_path('app/tmp');
        is_dir($directory) || mkdir($directory, 0755, true);

        return $directory.'/'.Str::uuid().'.'.$extension;
    }

    /**
     * Several evaluations in one ZIP (temporary file).
     *
     * @param  iterable<TeacherEvaluation>  $evaluations
     */
    public function toZip(iterable $evaluations, string $format = 'docx'): string
    {
        $path = storage_path('app/tmp/'.Str::uuid().'.zip');
        is_dir(dirname($path)) || mkdir(dirname($path), 0755, true);

        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $documents = [];

        foreach ($evaluations as $evaluation) {
            $documents[] = $file = $this->toFile($evaluation, $format);
            $zip->addFile($file, $this->fileName($evaluation, $format));
        }

        $zip->close();
        array_map('unlink', $documents);

        return $path;
    }

    /**
     * แบบประเมิน_{ชื่อ}_{นามสกุล}_ครั้งที่{n}_{ปี}.docx / .pdf
     */
    public function fileName(TeacherEvaluation $evaluation, string $format = 'docx'): string
    {
        $evaluation->loadMissing(['teacher', 'period.academicYear']);
        [$round, $fiscalYear] = self::round($evaluation->period);

        return sprintf(
            'แบบประเมิน_%s_%s_ครั้งที่%d_%d.%s',
            $evaluation->teacher->first_name,
            $evaluation->teacher->last_name,
            $round,
            $fiscalYear + 543,
            $format === 'pdf' ? 'pdf' : 'docx',
        );
    }

    /**
     * Every text placeholder of the template (images are handled in signatures()).
     *
     * @return array<string, string>
     */
    public function values(TeacherEvaluation $evaluation): array
    {
        $form = $evaluation->form();
        $teacher = $evaluation->teacher;
        $result = $evaluation->result;
        $c1 = $evaluation->component(1)?->details ?? [];
        $c2 = $evaluation->component(2)?->details ?? [];
        $c3 = $evaluation->component(3)?->details ?? [];
        $money = fn (float $n) => number_format($n, 2);
        $days = fn ($n) => self::number((float) ($n ?? 0));
        $v = [];

        // ---- ส่วนที่ 1 / header
        [$round] = self::round($evaluation->period);
        [$period1, $period2] = $this->roundRanges($evaluation->period);

        $v += [
            'academic_standing' => $teacher->academic_standing ? "ครู{$teacher->academic_standing}" : 'ครู',
            'period1_range' => $period1,
            'period2_range' => $period2,
            'cb_period1' => $round === 1 ? self::CHECKED : self::UNCHECKED,
            'cb_period2' => $round === 2 ? self::CHECKED : self::UNCHECKED,
            'teacher_name' => "{$teacher->prefix}{$teacher->first_name}  {$teacher->last_name}",
            'position' => $evaluation->position_at_eval ?? $teacher->position ?? '',
            'salary' => $evaluation->salary !== null ? number_format((float) $evaluation->salary, 0) : '',
            'school' => $evaluation->school_name ?? '',
            'affiliation' => config('awes.affiliation'),
            'grade_levels' => $evaluation->grade_levels_taught ?? '',
            'subjects' => self::subjects($evaluation->subjects_taught),
            'teaching_hours' => $evaluation->teaching_hours_per_week !== null ? self::number((float) $evaluation->teaching_hours_per_week) : '',
            'leave_total_days' => $days($evaluation->sick_leave_days + $evaluation->personal_leave_days + $evaluation->other_leave_days),
            'sick_times' => (int) $evaluation->sick_leave_times,
            'sick_days' => $days($evaluation->sick_leave_days),
            'personal_times' => (int) $evaluation->personal_leave_times,
            'personal_days' => $days($evaluation->personal_leave_days),
            'other_leave_type' => filled($evaluation->other_leave_type) ? $evaluation->other_leave_type : '-',
            'other_times' => (int) $evaluation->other_leave_times,
            'other_days' => $days($evaluation->other_leave_days),
        ];

        $totals = [];

        foreach (['self' => 'self', 'sup' => 'supervisor'] as $suffix => $side) {
            // ---- องค์ประกอบที่ 1 ตอนที่ 1 (15 indicators, levels 1–4)
            foreach (EvaluationScoringService::indicatorCodes($form) as $code) {
                $key = str_replace('.', '_', $code);
                $level = $c1['part1'][$code][$side] ?? null;
                $v += self::levelMarks("c1_{$key}_{$suffix}", $level, 4);
                $v["c1_{$key}_{$suffix}"] = $level ?? '';
            }

            $part1 = $this->scoring->part1($c1, $form, $side);
            $v["c1p1_{$suffix}_total"] = self::number($part1);

            // ---- ตอนที่ 2
            foreach ($form['part2'] as $item => $definition) {
                $level = $c1['part2']['items'][$item][$side] ?? null;
                $v += self::levelMarks("c1p2_{$item}_{$suffix}", $level, 4);
                $v["c1p2_{$item}_{$suffix}"] = $money($definition['full_score'] * (int) $level / 4);
            }

            $part2 = $this->scoring->part2($c1, $form, $side);
            $component1 = $this->scoring->component1($c1, $form, $side);
            $v += [
                "c1p2_{$suffix}_raw" => $money($this->scoring->part2Raw($c1, $form, $side)),
                "c1p2_{$suffix}_total" => $money($part2),
                "c1p1_{$suffix}_sum" => $money($part1),
                "c1p2_{$suffix}_sum" => $money($part2),
                "c1_{$suffix}_sum" => $money($component1),
            ];

            // ---- องค์ประกอบที่ 2 (level 1–5 × 2)
            $component2 = $this->scoring->component2($c2, $side);
            $v += self::levelMarks("c2_{$suffix}", $c2[$side] ?? null, 5);
            $v["c2_{$suffix}"] = $money($component2);
            $v["c2_{$suffix}_total"] = $money($component2);

            // ---- องค์ประกอบที่ 3 (10 items, levels 1–4)
            foreach (array_keys($form['c3']) as $no) {
                $v += self::levelMarks("c3_{$no}_{$suffix}", $c3['items'][$no][$side] ?? null, 4);
            }

            $component3 = $this->scoring->component3($c3, $form, $side);
            $v["c3_{$suffix}_raw"] = self::number($this->scoring->component3Raw($c3, $form, $side));
            $v["c3_{$suffix}_total"] = $money($component3);

            // ---- ส่วนที่ 2 สรุป
            $v["c1_{$suffix}"] = $money($component1);
            $v["c3_{$suffix}"] = $money($component3);
            $totals[$suffix] = round($component1 + $component2 + $component3, 2);
            $v["total_{$suffix}"] = $money($totals[$suffix]);
        }

        // ---- ส่วนที่ 3–4
        $level = self::RESULT_LEVELS[$result?->result_level ?? $this->scoring->resultLevel($totals['sup'])] ?? null;

        foreach (self::RESULT_LEVELS as $key) {
            $v["cb_level_{$key}"] = $key === $level ? self::CHECKED : self::UNCHECKED;
        }

        $evaluator = $evaluation->evaluator;
        $acknowledged = (bool) $result?->acknowledged;
        $refused = ! $acknowledged && filled($result?->witness_name);
        $ackDate = ThaiDate::long($result?->acknowledged_date);

        $v += [
            'self_sign_date' => ThaiDate::long($result?->self_signed_date),
            'supervisor_comment' => (string) $result?->supervisor_comment,
            'evaluator_name' => $evaluator?->teacher
                ? "{$evaluator->teacher->prefix}{$evaluator->teacher->first_name}   {$evaluator->teacher->last_name}"
                : (string) $evaluator?->name,
            'evaluator_position' => (string) ($evaluator?->teacher?->administrative_title ?? $evaluator?->teacher?->position),
            'supervisor_sign_date' => ThaiDate::long($result?->supervisor_signed_date),
            'cb_ack_teacher' => $acknowledged ? self::CHECKED : self::UNCHECKED,
            'ack_date' => $acknowledged ? $ackDate : '',
            'cb_ack_signed' => $acknowledged ? self::CHECKED : self::UNCHECKED,
            'cb_ack_refused' => $refused ? self::CHECKED : self::UNCHECKED,
            'notified_date' => $refused ? $ackDate : '',
            'ack_supervisor_date' => ($acknowledged || $refused) ? $ackDate : '',
            'witness_name' => (string) $result?->witness_name,
            'witness_position' => '',
            'witness_date' => $refused ? $ackDate : '',
        ];

        // The official form prints every number in Thai digits (scores, dates, salary, subject codes …).
        return array_map(fn ($value) => ThaiDate::thaiDigits((string) $value), $v);
    }

    /**
     * "ชื่อวิชา รหัส, …" — cut after the last subject that fits the space on page 1, so a long list cannot
     * push the rest of the form onto the next page.
     */
    private static function subjects(?string $stored): string
    {
        $subjects = collect(EvaluationFormState::parseSubjects($stored))
            ->map(fn (array $s) => trim($s['name'].' '.$s['code']))
            ->values();
        $text = '';

        foreach ($subjects as $i => $subject) {
            $next = $text === '' ? $subject : "{$text}, {$subject}";

            if (mb_strlen($next) > self::SUBJECTS_MAX_CHARS) {
                return $text === ''
                    ? mb_substr($subject, 0, self::SUBJECTS_MAX_CHARS - 1).'…'
                    : $text.' และอื่น ๆ อีก '.($subjects->count() - $i).' วิชา';
            }

            $text = $next;
        }

        return $text;
    }

    /**
     * ลายเซ็นผู้ประเมิน in ส่วนที่ 3.2 and ส่วนที่ 4 — only for a finalized result whose evaluator has a
     * signature; otherwise the space stays blank for signing by hand. The teacher's own signature is never filled.
     */
    /**
     * Image file of the evaluator's signature per placeholder, or null to leave the space for signing by hand.
     *
     * @return array{evaluator_signature: string|null, evaluator_signature_ack: string|null}
     */
    private function signaturePaths(TeacherEvaluation $evaluation): array
    {
        $result = $evaluation->result;
        $file = $evaluation->evaluator?->signature_path;
        $disk = Storage::disk('local');
        $usable = $result?->supervisor_signed_date !== null && $file !== null && $disk->exists($file);

        // ส่วนที่ 4 is signed only once the result was acknowledged, or announced without the teacher's signature
        $part4 = $result?->acknowledged || filled($result?->witness_name);

        if ($usable) {
            Log::info('Evaluation exported with signature', [
                'evaluation_id' => $evaluation->id,
                'signature_of' => $evaluation->evaluated_by,
                'exported_by' => auth()->id(),
            ]);
        }

        return [
            'evaluator_signature' => $usable ? $disk->path($file) : null,
            'evaluator_signature_ack' => $usable && $part4 ? $disk->path($file) : null,
        ];
    }

    /**
     * ครั้งที่ (1 = ต.ค.–มี.ค., 2 = เม.ย.–ก.ย.) and the fiscal year (ค.ศ.) of a period.
     *
     * @return array{int, int}
     */
    private static function round(EvaluationPeriod $period): array
    {
        $start = $period->start_date->copy()->setTimezone(config('app.timezone'));
        $round = $start->month >= 4 && $start->month <= 9 ? 2 : 1;

        return [$round, $round === 2 || $start->month <= 3 ? $start->year : $start->year + 1];
    }

    /**
     * Date ranges of ครั้งที่ 1 / 2 of the period's fiscal year, in Thai digits. The stored period is used when it exists.
     *
     * @return array{string, string}
     */
    private function roundRanges(EvaluationPeriod $period): array
    {
        [, $year] = self::round($period);
        $defaults = [
            1 => [CarbonImmutable::create($year - 1, 10, 1), CarbonImmutable::create($year, 3, 31)],
            2 => [CarbonImmutable::create($year, 4, 1), CarbonImmutable::create($year, 9, 30)],
        ];

        return array_map(function (int $round) use ($defaults) {
            [$start, $end] = $defaults[$round];
            $stored = EvaluationPeriod::whereDate('start_date', $start->toDateString())->first();

            return self::range($stored->start_date ?? $start, $stored->end_date ?? $end);
        }, [1, 2]);
    }

    private static function range(CarbonInterface $start, CarbonInterface $end): string
    {
        return ThaiDate::thaiDigits(ThaiDate::long($start).' - '.ThaiDate::long($end));
    }

    /**
     * {prefix}_l1 … _l{max}: ✓ in the chosen level's column, blank elsewhere.
     *
     * @return array<string, string>
     */
    private static function levelMarks(string $prefix, mixed $level, int $max): array
    {
        $marks = [];

        foreach (range(1, $max) as $n) {
            $marks["{$prefix}_l{$n}"] = (int) $level === $n ? self::MARK : '';
        }

        return $marks;
    }

    /**
     * 3 → "3", 2.5 → "2.5"
     */
    private static function number(float $n): string
    {
        return rtrim(rtrim(number_format($n, 2, '.', ''), '0'), '.');
    }

    /**
     * Escape for Word XML; a line break becomes <w:br/>.
     */
    private static function xml(string $value): string
    {
        return str_replace("\n", '</w:t><w:br/><w:t>', htmlspecialchars(str_replace("\r\n", "\n", $value), ENT_XML1));
    }
}
