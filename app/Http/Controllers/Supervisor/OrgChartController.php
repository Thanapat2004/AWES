<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Services\OrgChartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * แผนผังโครงสร้างการบริหาร (docs/org-chart.md).
 */
class OrgChartController extends Controller
{
    public function __construct(private OrgChartService $orgChart) {}

    public function __invoke(Request $request): Response
    {
        $year = $this->year($request);

        return Inertia::render('supervisor/org-chart', [
            ...$this->orgChart->build($year),
            'years' => $this->orgChart->years(),
        ]);
    }

    /**
     * Side panel: one person's duties of the year, loaded when the name is clicked.
     */
    public function person(Request $request, Teacher $teacher): JsonResponse
    {
        $evaluation = ($period = EvaluationPeriod::current())
            ? $teacher->evaluations()->where('period_id', $period->id)->first(['id'])
            : null;

        return response()->json([
            'duties' => $this->orgChart->duties($teacher, $this->year($request)),
            'evaluationUrl' => $evaluation ? route('supervisor.evaluations.show', $evaluation) : null,
        ]);
    }

    /**
     * ?year=2569 — must be a year that has a duty order; defaults to the current academic year.
     */
    private function year(Request $request): string
    {
        $years = $this->orgChart->years();
        $request->validate(['year' => ['nullable', 'in:'.implode(',', $years ?: ['-'])]], ['year.in' => __('ไม่มีข้อมูลคำสั่งแต่งตั้งของปีการศึกษานี้')]);

        return $request->query('year') ?? $this->orgChart->defaultYear() ?? '';
    }
}
