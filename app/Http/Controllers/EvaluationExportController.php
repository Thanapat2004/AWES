<?php

namespace App\Http\Controllers;

use App\Enums\EvaluationStatus;
use App\Http\Requests\Supervisor\ExportEvaluationsRequest;
use App\Models\TeacherEvaluation;
use App\Services\EvaluationExportService;
use App\Support\ActivityLogger;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * แบบประเมินผลการปฏิบัติงาน as the official Word form — docs/evaluation-export.md §4.
 * Used by both the teacher and the supervisor routes; the policy decides who may download.
 */
class EvaluationExportController extends Controller
{
    public function __construct(private EvaluationExportService $export) {}

    /**
     * One evaluation as .docx (default) or .pdf.
     */
    public function show(TeacherEvaluation $evaluation, string $format = 'docx'): BinaryFileResponse
    {
        Gate::authorize('export', $evaluation);
        $file = $this->export->toFile($evaluation, $format);
        ActivityLogger::log('evaluation.exported', $evaluation, "ดาวน์โหลดแบบประเมิน ({$format})");

        return response()
            ->download($file, $this->export->fileName($evaluation, $format))
            ->deleteFileAfterSend();
    }

    /**
     * Selected evaluations (finalized only) in one ZIP.
     */
    public function batch(ExportEvaluationsRequest $request): BinaryFileResponse
    {
        $evaluations = TeacherEvaluation::with(['componentScores', 'period.academicYear', 'teacher', 'result', 'evaluator.teacher'])
            ->whereIn('id', $request->validated('ids'))
            ->where('status', EvaluationStatus::Reviewed)
            ->get();

        abort_if($evaluations->isEmpty(), 409, __('ไม่มีแบบประเมินที่ยืนยันผลแล้วในรายการที่เลือก'));

        $evaluations->each(fn (TeacherEvaluation $evaluation) => Gate::authorize('export', $evaluation));
        $zip = $this->export->toZip($evaluations, $request->validated('format', 'docx'));
        ActivityLogger::log('evaluation.exported', null, "ดาวน์โหลดแบบประเมิน {$evaluations->count()} รายการ (ZIP)", new: ['ids' => $evaluations->modelKeys()]);

        return response()
            ->download($zip, 'แบบประเมิน_'.now()->format('Ymd_His').'.zip')
            ->deleteFileAfterSend();
    }
}
