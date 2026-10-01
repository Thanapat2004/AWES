<?php

namespace App\Http\Controllers\Admin;

use App\Enums\EvaluationStatus;
use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\EvaluationPeriod;
use App\Models\Teacher;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Services\Admin\AdminToolsSummary;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Admin overview (docs/admin.md §11).
     */
    public function __invoke(AdminToolsSummary $tools): Response
    {
        $period = EvaluationPeriod::current();
        $evaluatees = Teacher::whereHas('user', fn ($q) => $q->where('is_active', true)->whereRelation('role', 'role_name', 'teacher'))->count();

        return Inertia::render('admin/dashboard', [
            'users' => [
                'total' => User::query()->count(),
                'active' => User::query()->where('is_active', true)->count(),
                'mustChangePassword' => User::query()->where('must_change_password', true)->count(),
            ],
            'period' => $period ? [
                'id' => $period->id,
                'name' => $period->period_name,
                ...$period->windowFor(null),
                'evaluatees' => $evaluatees,
                'submitted' => TeacherEvaluation::where('period_id', $period->id)->whereIn('status', [EvaluationStatus::Submitted, EvaluationStatus::Reviewed])->count(),
                'reviewed' => TeacherEvaluation::where('period_id', $period->id)->where('status', EvaluationStatus::Reviewed)->count(),
            ] : null,
            'announcements' => Announcement::where('status', 'published')
                ->where('published_at', '<=', now())
                ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
                ->count(),
            // เครื่องมือผู้ดูแลระบบ panel (status · database · backup · logs)
            'tools' => $tools->toArray(),
        ]);
    }
}
