<?php

namespace App\Services;

use App\Models\Announcement;
use App\Models\EvaluationPeriod;
use App\Models\EvaluationPeriodExtension;
use App\Models\EvaluationResult;
use App\Models\SarForm;
use App\Models\TeacherEvaluation;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * ปฏิทินผู้บริหาร — every date the system already knows, as calendar events for one month view
 * (the 6-week grid around the month). Nothing is invented: rounds, extensions, submissions, finalized
 * results, acknowledgements, announcements and SAR deadlines.
 */
class SupervisorCalendarService
{
    /** event types, in the order of the legend */
    public const TYPES = ['round', 'deadline', 'extension', 'submitted', 'reviewed', 'acknowledged', 'announcement', 'sar'];

    /**
     * @return array<string, mixed>
     */
    public function month(CarbonImmutable $month, User $viewer): array
    {
        $first = $month->startOfMonth();
        // Sunday-first grid (Thai calendars start on อาทิตย์), always 6 weeks
        $from = $first->subDays($first->dayOfWeek)->startOfDay();
        $to = $from->addDays(41)->endOfDay();

        $events = collect()
            ->concat($this->rounds($from, $to))
            ->concat($this->extensions($from, $to))
            ->concat($this->dailyCounts($from, $to))
            ->concat($this->announcements($from, $to, $viewer))
            ->concat($this->sar($from, $to))
            ->sortBy([['date', 'asc'], ['order', 'asc']])
            ->values();

        return [
            'month' => $first->format('Y-m'),
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'events' => $events->map(fn (array $e) => collect($e)->except('order')->all())->all(),
            'ranges' => $this->ranges($from, $to),
            'upcoming' => $this->upcoming($viewer),
            'summary' => $this->summary($first),
        ];
    }

    /** Where a round's events link to. */
    protected function periodUrl(EvaluationPeriod $p): string
    {
        return route('supervisor.evaluations.index', ['period' => $p->id, 'status' => 'all'], false);
    }

    /**
     * @return Builder<EvaluationPeriodExtension>
     */
    protected function extensionQuery(): Builder
    {
        return EvaluationPeriodExtension::with('teacher', 'period');
    }

    /**
     * Opening, closing and review deadlines of every round touching the grid.
     *
     * @return Collection<int, array<string, mixed>>
     */
    protected function rounds(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        return $this->periodsBetween($from, $to)->flatMap(function (EvaluationPeriod $p) use ($from, $to) {
            $name = $p->period_name;
            $out = [];
            $add = function ($at, string $type, string $title, int $order) use (&$out, $from, $to, $p) {
                if ($at && $at->between($from, $to)) {
                    $out[] = ['date' => $at->toDateString(), 'time' => $at->format('H:i'), 'type' => $type,
                        'title' => $title, 'detail' => $p->academicYear ? __('ปีการศึกษา :year', ['year' => "{$p->academicYear->year_name}/{$p->academicYear->semester}"]) : null,
                        'url' => $this->periodUrl($p), 'order' => $order];
                }
            };
            $add($p->opens_at, 'round', __('เปิดรับแบบประเมิน :name', ['name' => $name]), 1);
            $add($p->closes_at, 'deadline', __('ปิดรับแบบประเมิน :name', ['name' => $name]), 0);
            $add($p->review_closes_at, 'deadline', __('กำหนดผู้บริหารประเมินเสร็จ :name', ['name' => $name]), 0);

            return $out;
        });
    }

    /**
     * Shaded spans: the submission window and the review window of each round.
     *
     * @return array<int, array<string, string>>
     */
    protected function ranges(CarbonImmutable $from, CarbonImmutable $to): array
    {
        return $this->periodsBetween($from, $to)->flatMap(fn (EvaluationPeriod $p) => array_filter([
            $p->opens_at && $p->closes_at ? ['type' => 'window', 'start' => $p->opens_at->toDateString(), 'end' => $p->closes_at->toDateString(),
                'label' => __('ช่วงเปิดรับแบบประเมิน :name', ['name' => $p->period_name])] : null,
            $p->closes_at && $p->review_closes_at && $p->review_closes_at->greaterThan($p->closes_at) ? ['type' => 'review',
                'start' => $p->closes_at->addDay()->toDateString(), 'end' => $p->review_closes_at->toDateString(),
                'label' => __('ช่วงผู้บริหารประเมิน :name', ['name' => $p->period_name])] : null,
        ]))->values()->all();
    }

    /**
     * Per-teacher extensions, grouped per day.
     *
     * @return Collection<int, array<string, mixed>>
     */
    protected function extensions(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        return $this->extensionQuery()
            ->whereBetween('until', [$from, $to])
            ->get()
            ->groupBy(fn ($e) => $e->until->toDateString())
            ->map(fn (Collection $day, string $date) => [
                'date' => $date,
                'time' => null,
                'type' => 'extension',
                'title' => __('ขยายเวลาส่ง :n คน', ['n' => $day->count()]),
                'detail' => $day->map(fn ($e) => $e->teacher?->fullName())->filter()->implode(', '),
                'url' => $day->first()->period ? $this->periodUrl($day->first()->period) : null,
                'order' => 2,
            ])->values();
    }

    /**
     * How many teachers submitted, were finalized and acknowledged on each day.
     *
     * @return Collection<int, array<string, mixed>>
     */
    protected function dailyCounts(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        $count = fn ($query, string $column) => $query
            ->whereBetween($column, [$from, $to])
            ->select(DB::raw("DATE({$column}) as d"), DB::raw('COUNT(*) as n'))
            ->groupBy('d')
            ->pluck('n', 'd');

        $list = route('supervisor.evaluations.index', [], false);
        $rows = collect();
        foreach ([
            ['submitted', $count(TeacherEvaluation::query(), 'submitted_at'), 'ครูส่งแบบประเมิน :n คน', 3, route('supervisor.evaluations.index', ['status' => 'submitted'], false)],
            ['reviewed', $count(TeacherEvaluation::query(), 'reviewed_at'), 'ยืนยันผลการประเมิน :n คน', 4, route('supervisor.evaluations.index', ['status' => 'reviewed'], false)],
            ['acknowledged', $count(EvaluationResult::query(), 'acknowledged_date'), 'ครูรับทราบผล :n คน', 5, $list],
        ] as [$type, $days, $title, $order, $url]) {
            foreach ($days as $date => $n) {
                $rows->push(['date' => (string) $date, 'time' => null, 'type' => $type, 'title' => __($title, ['n' => $n]),
                    'detail' => null, 'url' => $url, 'order' => $order]);
            }
        }

        return $rows;
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    protected function announcements(CarbonImmutable $from, CarbonImmutable $to, User $viewer): Collection
    {
        return Announcement::query()
            ->where('status', 'published')
            ->whereBetween('published_at', [$from, $to])
            ->whereIn('audience', array_filter(['all', $viewer->roleName() === 'admin' ? 'supervisor' : $viewer->roleName()]))
            ->orderBy('published_at')
            ->get()
            ->map(fn (Announcement $a) => [
                'date' => $a->published_at->toDateString(),
                'time' => $a->published_at->format('H:i'),
                'type' => 'announcement',
                'title' => $a->title,
                'detail' => $a->category->label(),
                'url' => route('announcements.show', $a, false),
                'order' => 6,
            ]);
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    protected function sar(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        return SarForm::query()
            ->whereBetween('submission_deadline', [$from, $to])
            ->get()
            ->map(fn (SarForm $f) => [
                'date' => $f->submission_deadline->toDateString(),
                'time' => $f->submission_deadline->format('H:i'),
                'type' => 'sar',
                'title' => __('กำหนดส่ง SAR: :title', ['title' => $f->form_title]),
                'detail' => null,
                'url' => null,
                'order' => 1,
            ]);
    }

    /**
     * Deadlines from today on — what the director has to watch next.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function upcoming(User $viewer): array
    {
        $today = CarbonImmutable::today();
        $until = $today->addDays(60)->endOfDay();

        return collect()
            ->concat($this->rounds($today, $until))
            ->concat($this->extensions($today, $until))
            ->concat($this->sar($today, $until))
            ->sortBy([['date', 'asc'], ['order', 'asc']])
            ->take(8)
            ->map(fn (array $e) => [
                ...collect($e)->except('order')->all(),
                'daysLeft' => (int) $today->diffInDays(CarbonImmutable::parse($e['date']), false),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    protected function summary(CarbonImmutable $month): array
    {
        // the open round, else the latest round of the current academic year
        $period = EvaluationPeriod::current() ?? EvaluationPeriod::whereRelation('academicYear', 'is_current', true)
            ->orderByDesc('closes_at')->orderByDesc('id')->first();
        $start = $month->startOfMonth();
        $end = $month->endOfMonth();

        return [
            'period' => $period ? [
                'name' => $period->period_name,
                'closesAt' => $period->closes_at?->toIso8601String(),
                'reviewClosesAt' => $period->review_closes_at?->toIso8601String(),
                'accepting' => $period->acceptsSubmissions(),
            ] : null,
            'pending' => SupervisorDashboardService::pendingCount(),
            'submittedThisMonth' => TeacherEvaluation::whereBetween('submitted_at', [$start, $end])->count(),
            'reviewedThisMonth' => TeacherEvaluation::whereBetween('reviewed_at', [$start, $end])->count(),
        ];
    }

    /**
     * @return Collection<int, EvaluationPeriod>
     */
    protected function periodsBetween(CarbonImmutable $from, CarbonImmutable $to): Collection
    {
        return EvaluationPeriod::with('academicYear')
            ->where(fn ($q) => $q
                ->whereBetween('opens_at', [$from, $to])
                ->orWhereBetween('closes_at', [$from, $to])
                ->orWhereBetween('review_closes_at', [$from, $to])
                ->orWhere(fn ($q) => $q->where('opens_at', '<', $from)->where('review_closes_at', '>', $to))
                ->orWhere(fn ($q) => $q->where('opens_at', '<', $from)->where('closes_at', '>', $to)))
            ->get();
    }
}
