<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Services\SupervisorCalendarService;
use App\Services\TeacherCalendarService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ปฏิทินของครู — rounds, the teacher's own deadlines and milestones on a month grid.
 */
class CalendarController extends Controller
{
    public function __invoke(Request $request, TeacherCalendarService $calendar): Response
    {
        $teacher = $request->user()->teacher;
        abort_if($teacher === null, 404);

        $value = (string) $request->query('month', '');
        $month = preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $value) === 1
            ? CarbonImmutable::createFromFormat('!Y-m', $value)
            : CarbonImmutable::today();

        return Inertia::render('teacher/calendar', [
            ...$calendar->forTeacher($month, $teacher),
            'today' => CarbonImmutable::today()->toDateString(),
            'types' => SupervisorCalendarService::TYPES,
        ]);
    }
}
