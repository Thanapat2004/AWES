<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Services\TeacherDashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, TeacherDashboardService $service): Response
    {
        $user = $request->user()->loadMissing('teacher');

        if ($user->teacher === null) {
            return Inertia::render('teacher/no-profile');
        }

        return Inertia::render('teacher/dashboard', $service->props($user->teacher));
    }
}
