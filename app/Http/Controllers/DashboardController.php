<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Fortify sends everyone here after login. Teachers go to their overview, supervisors to the MIS dashboard,
     * admins to the admin area; users without a role only see a notice.
     */
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $role = $request->user()->loadMissing('role')->role?->role_name;

        if ($role === 'teacher') {
            return to_route('teacher.dashboard');
        }

        if ($role === 'admin') {
            return to_route('admin.dashboard');
        }

        if ($role === 'supervisor') {
            return to_route('supervisor.dashboard');
        }

        return Inertia::render('teacher/no-profile', [
            'message' => __('บัญชีนี้ยังไม่มีสิทธิ์เข้าใช้งานระบบ กรุณาติดต่อผู้ดูแลระบบ'),
        ]);
    }
}
