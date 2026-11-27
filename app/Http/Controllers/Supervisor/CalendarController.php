<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Services\SupervisorCalendarService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ปฏิทินผู้บริหาร — rounds, deadlines, extensions and daily progress on a month grid (docs/supervisor.md §7).
 */
class CalendarController extends Controller
{
    public function __invoke(Request $request, SupervisorCalendarService $calendar): Response
    {
        $value = (string) $request->query('month', '');
        $month = preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $value) === 1
            ? CarbonImmutable::createFromFormat('!Y-m', $value)
            : CarbonImmutable::today();

        return Inertia::render('supervisor/calendar', [
            ...$calendar->month($month, $request->user()),
            'today' => CarbonImmutable::today()->toDateString(),
            'types' => SupervisorCalendarService::TYPES,
        ]);
    }
}
