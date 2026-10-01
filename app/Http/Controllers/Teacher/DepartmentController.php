<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Services\DepartmentChartService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * กลุ่มสาระของฉัน — where the signed-in teacher sits in their กลุ่มสาระการเรียนรู้.
 */
class DepartmentController extends Controller
{
    public function __invoke(Request $request, DepartmentChartService $chart): Response
    {
        $teacher = $request->user()->teacher ?? abort(403, __('ไม่พบข้อมูลครูของบัญชีนี้'));

        return Inertia::render('teacher/department', $chart->for($teacher));
    }
}
