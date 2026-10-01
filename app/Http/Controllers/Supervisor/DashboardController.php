<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Resources\AnnouncementPresenter;
use App\Models\EvaluationPeriod;
use App\Services\SupervisorDashboardService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * MIS dashboard — whole-school evaluation status by department.
     */
    public function __invoke(Request $request, SupervisorDashboardService $service): Response
    {
        $filters = $request->validate([
            'period' => ['nullable', 'integer'],
            'department' => ['nullable', Rule::in(array_keys($service->departmentNames()))],
        ]);

        return Inertia::render('supervisor/dashboard', [
            ...$service->props(
                isset($filters['period']) ? (int) $filters['period'] : null,
                $filters['department'] ?? null,
            ),
            'canEvaluate' => Gate::allows('evaluate-teachers'),
            'announcements' => AnnouncementPresenter::forDashboard($request->user()),
            'window' => ($current = EvaluationPeriod::current()) ? ['name' => $current->period_name, ...$current->windowFor(null)] : null,
        ]);
    }
}
