<?php

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\Role;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Services\EvaluationExportService;
use App\Services\EvaluationScoringService;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\TemplateProcessor;

beforeEach(function () {
    Storage::fake('local');
});

// Responses are never sent in tests, so deleteFileAfterSend() does not remove the generated files.
afterEach(function () {
    File::cleanDirectory(storage_path('app/tmp'));
});

/**
 * The director (supervisor) who evaluates, with a signature on the private disk unless $signature is false.
 */
function exportDirector(bool $signature = true): User
{
    $user = User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => 'supervisor'])->id]);
    Teacher::factory()->create([
        'user_id' => $user->id, 'prefix' => 'นาย', 'first_name' => 'ไกร', 'last_name' => 'ธรรมากาศ',
        'position' => 'ผู้อำนวยการ', 'administrative_title' => 'ผู้อำนวยการโรงเรียนพานพิทยาคม', 'department' => 'ฝ่ายบริหาร',
    ]);

    if ($signature) {
        Storage::disk('local')->put('signatures/mock-director.png', file_get_contents(database_path('seeders/data/signatures/mock-director.png')));
        $user->forceFill(['signature_path' => 'signatures/mock-director.png'])->save();
    }

    return $user->fresh();
}

/**
 * A finalized evaluation: teacher level 3 everywhere (c2 = 5), supervisor level 4 (c2 = 4) → supervisor total 98.
 */
function reviewedEvaluation(?User $evaluator = null, string $comment = 'ดีมาก'): TeacherEvaluation
{
    $evaluator ??= exportDirector();
    $period = EvaluationPeriod::factory()->open()->create([
        'period_name' => 'ครั้งที่ 2', 'start_date' => '2026-04-01', 'end_date' => '2026-09-30',
    ]);
    $evaluation = TeacherEvaluation::factory()->create([
        'period_id' => $period->id,
        'status' => EvaluationStatus::Reviewed,
        'evaluated_by' => $evaluator->id,
        'salary' => 39020,
        'subjects_taught' => "ไมโครคอนโทรลเลอร์ (ว32287)\nกระบวนการเทคโนโลยี 1 (ว31291)",
    ]);
    $form = $evaluation->form();
    $levels = fn (int $self, int $supervisor) => ['self' => $self, 'supervisor' => $supervisor];

    $evaluation->component(1)->update(['details' => [
        'part1' => collect(EvaluationScoringService::indicatorCodes($form))->mapWithKeys(fn ($code) => [$code => $levels(3, 4)])->all(),
        'part2' => ['items' => collect($form['part2'])->map(fn () => $levels(3, 4))->all()],
    ]]);
    $evaluation->component(2)->update(['details' => $levels(5, 4)]);
    $evaluation->component(3)->update(['details' => [
        'items' => collect(array_keys($form['c3']))->mapWithKeys(fn ($no) => [$no => $levels(3, 4)])->all(),
    ]]);

    $totals = app(EvaluationScoringService::class)->apply($evaluation->load('componentScores'));
    $evaluation->result()->create([
        'total_self_score' => $totals['self'],
        'total_supervisor_score' => $totals['supervisor'],
        'result_level' => app(EvaluationScoringService::class)->resultLevel($totals['supervisor']),
        'supervisor_comment' => $comment,
        'self_signed_date' => '2026-09-15',
        'supervisor_signed_date' => '2026-09-25',
        'acknowledged' => true,
        'acknowledged_date' => '2026-09-26',
    ]);

    return $evaluation->fresh();
}

/**
 * word/document.xml of a downloaded .docx response.
 */
function documentXml(string $path): string
{
    $zip = new ZipArchive;
    expect($zip->open($path))->toBeTrue();
    $xml = $zip->getFromName('word/document.xml');
    $zip->close();

    return $xml;
}

test('the template has the 338 placeholders the service fills', function () {
    $template = new TemplateProcessor(resource_path('templates/evaluation/kso3-2568.docx'));
    $evaluation = reviewedEvaluation();
    $filled = array_keys(app(EvaluationExportService::class)->values($evaluation));

    expect($template->getVariables())->toHaveCount(338)
        ->and(array_values(array_diff($template->getVariables(), $filled)))->toEqualCanonicalizing(['evaluator_signature', 'evaluator_signature_ack'])
        ->and(array_diff($filled, $template->getVariables()))->toBeEmpty();
});

test('a teacher downloads their finalized evaluation with names, totals and the ticked level', function () {
    $evaluation = reviewedEvaluation();

    $response = $this->actingAs($evaluation->teacher->user)->get(route('teacher.evaluations.export', $evaluation));

    // browsers use the UTF-8 name (filename*); filename= is only Symfony's ASCII fallback
    $name = "แบบประเมิน_{$evaluation->teacher->first_name}_{$evaluation->teacher->last_name}_ครั้งที่2_2569.docx";
    $response->assertOk();
    expect($response->headers->get('Content-Disposition'))->toContain("filename*=utf-8''".rawurlencode($name));
    $xml = documentXml($response->getFile()->getPathname());

    // 15×4 + 20 (ตอนที่ 2 at level 4 → 40 × 20 ÷ 40) + 8 (c2 level 4) + 10 (c3 40 ÷ 4) = 98
    expect($xml)->not->toContain('${')
        ->toContain($evaluation->teacher->first_name)
        ->toContain('๙๘.๐๐')
        ->toContain('ผู้อำนวยการโรงเรียนพานพิทยาคม')
        ->toContain('ไมโครคอนโทรลเลอร์ ว๓๒๒๘๗, กระบวนการเทคโนโลยี ๑ ว๓๑๒๙๑')
        ->toContain('๓๙,๐๒๐')
        ->toContain('๑ เมษายน ๒๕๖๙ - ๓๐ กันยายน ๒๕๖๙')
        ->and(substr_count($xml, 'r:id="rId'))->toBeGreaterThanOrEqual(2);
});

test('the export is refused before the result is finalized', function () {
    $evaluation = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Submitted]);

    $this->actingAs($evaluation->teacher->user)
        ->get(route('teacher.evaluations.export', $evaluation))
        ->assertStatus(409);
});

test('a teacher cannot download another teacher\'s evaluation', function () {
    $evaluation = reviewedEvaluation();
    $other = Teacher::factory()->create();

    $this->actingAs($other->user)
        ->get(route('teacher.evaluations.export', $evaluation))
        ->assertForbidden();
});

test('comments with & and < and line breaks keep the file valid', function () {
    $evaluation = reviewedEvaluation(comment: "ดีมาก & <เยี่ยม>\nบรรทัดที่สอง");

    $response = $this->actingAs(exportDirector(false))->get(route('supervisor.evaluations.export', $evaluation));

    $xml = documentXml($response->getFile()->getPathname());
    expect(simplexml_load_string($xml))->not->toBeFalse()
        ->and($xml)->toContain('ดีมาก &amp; &lt;เยี่ยม&gt;</w:t><w:br/><w:t>บรรทัดที่สอง');
});

test('an evaluator without a signature leaves the signature space blank', function () {
    $evaluation = reviewedEvaluation(exportDirector(false));

    $response = $this->actingAs($evaluation->evaluator)->get(route('supervisor.evaluations.export', $evaluation));

    $zip = new ZipArchive;
    $zip->open($response->getFile()->getPathname());
    $media = collect(range(0, $zip->numFiles - 1))->map(fn ($i) => $zip->getNameIndex($i))->filter(fn ($name) => str_starts_with($name, 'word/media/'));

    expect($media)->toBeEmpty()->and($zip->getFromName('word/document.xml'))->not->toContain('${');
});

test('a batch of 3 comes back as one ZIP with one Word file per teacher', function () {
    $director = exportDirector();
    $evaluations = collect(range(1, 3))->map(fn () => reviewedEvaluation($director));

    $response = $this->actingAs($director)->post(route('supervisor.evaluations.export-batch'), ['ids' => $evaluations->pluck('id')->all()]);

    $response->assertOk();
    $zip = new ZipArchive;
    $zip->open($response->getFile()->getPathname());
    $names = collect(range(0, $zip->numFiles - 1))->map(fn ($i) => $zip->getNameIndex($i))->sort()->values();

    expect($names)->toEqual($evaluations->map(fn ($e) => "แบบประเมิน_{$e->teacher->first_name}_{$e->teacher->last_name}_ครั้งที่2_2569.docx")->sort()->values());
});

test('teachers cannot use the batch download', function () {
    $evaluation = reviewedEvaluation();

    // the role middleware sends other roles back to their own dashboard
    $this->actingAs($evaluation->teacher->user)
        ->post(route('supervisor.evaluations.export-batch'), ['ids' => [$evaluation->id]])
        ->assertRedirect();
});

test('every number in the printed text is a Thai digit', function () {
    $evaluation = reviewedEvaluation();

    $xml = documentXml($this->actingAs($evaluation->teacher->user)
        ->get(route('teacher.evaluations.export', $evaluation))
        ->getFile()->getPathname());

    preg_match_all('/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/', $xml, $texts);
    expect(preg_match('/[0-9]/', implode('', $texts[1])))->toBe(0);
});

test('the template starts each of the 9 pages with its own page break', function () {
    $zip = new ZipArchive;
    $zip->open(resource_path('templates/evaluation/kso3-2568.docx'));

    expect(substr_count($zip->getFromName('word/document.xml'), '<w:pageBreakBefore/>'))->toBe(8);
});

test('a long subject list is cut so it cannot push page 2', function () {
    $evaluation = reviewedEvaluation();
    $evaluation->update(['subjects_taught' => collect(range(1, 30))->map(fn ($n) => "วิชาเลือกเพิ่มเติมเทคโนโลยีสารสนเทศ {$n} (ว3{$n})")->implode("\n")]);

    $subjects = app(EvaluationExportService::class)->values($evaluation->fresh())['subjects'];

    expect(mb_strlen($subjects))->toBeLessThan(480)
        ->and($subjects)->toMatch('/และอื่น ๆ อีก [๐-๙]+ วิชา$/u');
});

test('the supervisor comment is limited to what fits the form', function () {
    $evaluation = TeacherEvaluation::factory()->create(['status' => EvaluationStatus::Submitted]);
    $director = exportDirector(false);
    $director->teacher->update(['position' => config('evaluation.director_position')]);

    $this->actingAs($director->fresh())
        ->put(route('supervisor.evaluations.update', $evaluation), ['comment' => str_repeat('ก', 601)])
        ->assertSessionHasErrors('comment');

    $this->actingAs($director->fresh())
        ->put(route('supervisor.evaluations.update', $evaluation), ['comment' => implode("\n", range(1, 9))])
        ->assertSessionHasErrors('comment');
});

/**
 * Page count of a PDF file.
 */
function pdfPages(string $path): int
{
    return (new Mpdf\Mpdf(EvaluationExportService::mpdfConfig()))->setSourceFile($path);
}

test('a teacher downloads their finalized evaluation as a 9-page PDF', function () {
    $evaluation = reviewedEvaluation();

    $response = $this->actingAs($evaluation->teacher->user)
        ->get(route('teacher.evaluations.export', ['evaluation' => $evaluation, 'format' => 'pdf']));

    $response->assertOk();
    $name = "แบบประเมิน_{$evaluation->teacher->first_name}_{$evaluation->teacher->last_name}_ครั้งที่2_2569.pdf";
    expect($response->headers->get('Content-Disposition'))->toContain(rawurlencode($name))
        ->and(file_get_contents($response->getFile()->getPathname(), length: 5))->toBe('%PDF-')
        ->and(pdfPages($response->getFile()->getPathname()))->toBe(9);
});

test('the longest allowed comment and a long subject list still give 9 PDF pages', function () {
    $evaluation = reviewedEvaluation(comment: mb_substr(implode("\n", array_fill(0, 8, str_repeat('ปฏิบัติงานได้ดีเยี่ยม มีความรับผิดชอบสูง ', 2))), 0, 600));
    $evaluation->update(['subjects_taught' => collect(range(1, 30))->map(fn ($n) => "วิชาเลือกเพิ่มเติมเทคโนโลยีสารสนเทศ {$n} (ว3{$n})")->implode("\n")]);

    $path = app(EvaluationExportService::class)->toPdf($evaluation->fresh());

    expect(pdfPages($path))->toBe(9);
});

test('an unknown export format is not found', function () {
    $evaluation = reviewedEvaluation();

    $this->actingAs($evaluation->teacher->user)
        ->get("/teacher/evaluations/{$evaluation->id}/export/xlsx")
        ->assertNotFound();
});

test('the batch download can be PDF', function () {
    $director = exportDirector();
    $evaluations = collect(range(1, 2))->map(fn () => reviewedEvaluation($director));

    $response = $this->actingAs($director)->post(route('supervisor.evaluations.export-batch'), [
        'ids' => $evaluations->pluck('id')->all(),
        'format' => 'pdf',
    ]);

    $zip = new ZipArchive;
    $zip->open($response->getFile()->getPathname());
    $names = collect(range(0, $zip->numFiles - 1))->map(fn ($i) => $zip->getNameIndex($i));

    expect($names)->toHaveCount(2)->each->toEndWith('.pdf');
});
