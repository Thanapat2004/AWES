<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Requests\Teacher\StoreEvidenceRequest;
use App\Models\TeacherEvaluation;
use App\Services\EvaluationFormState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

/**
 * Evidence files. Upload returns the stored file; the page adds it to its state and autosaves.
 */
class EvidenceController extends Controller
{
    public function store(StoreEvidenceRequest $request, TeacherEvaluation $evaluation): JsonResponse
    {
        $file = $request->file('file');
        $disk = config('evaluation_forms.evidence.disk');
        $path = $file->store(EvaluationFormState::evidenceFolder($evaluation), $disk);

        return response()->json([
            'path' => $path,
            'name' => $file->getClientOriginalName(),
            'size' => $file->getSize(),
        ], 201);
    }

    public function destroy(Request $request, TeacherEvaluation $evaluation): Response
    {
        Gate::authorize('update', $evaluation);

        $path = (string) $request->input('path');
        $folder = EvaluationFormState::evidenceFolder($evaluation).'/';

        abort_unless(str_starts_with($path, $folder) && ! str_contains($path, '..'), 422, __('ไฟล์ไม่ถูกต้อง'));

        Storage::disk(config('evaluation_forms.evidence.disk'))->delete($path);

        return response()->noContent();
    }
}
