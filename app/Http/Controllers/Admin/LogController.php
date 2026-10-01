<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Log — กิจกรรมและการเข้าสู่ระบบ (docs/admin.md §10). Server log files are read in Plesk, not here.
 */
class LogController extends Controller
{
    private const GROUPS = ['user', 'period', 'announcement', 'db', 'system', 'evaluation', 'auth'];

    public function activity(Request $request): Response
    {
        $this->prune();
        $filters = $this->activityFilters($request);

        return Inertia::render('admin/logs/activity', [
            'daily' => $this->dailyLogins(),
            'logs' => $this->withLoginAccounts(
                $this->activityQuery($filters)
                    ->with(['user:id,name', 'impersonator:id,name'])
                    ->paginate(50)
                    ->withQueryString()
            ),
            'filters' => $filters,
            'groups' => self::GROUPS,
            'users' => User::whereIn('id', ActivityLog::query()->whereNotNull('user_id')->distinct()->select('user_id'))
                ->orderBy('name')->get(['id', 'name'])->map(fn ($u) => ['id' => $u->id, 'name' => $u->name])->all(),
            'subjectTypes' => ActivityLog::query()->whereNotNull('subject_type')->distinct()->pluck('subject_type')->map(fn ($t) => ['value' => $t, 'label' => class_basename($t)])->values()->all(),
        ]);
    }

    public function activityExport(Request $request): StreamedResponse
    {
        $filters = $this->activityFilters($request);

        return response()->streamDownload(function () use ($filters) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['id', 'created_at', 'user', 'impersonator', 'action', 'subject', 'description', 'ip', 'properties']);
            $this->activityQuery($filters)->with(['user:id,name', 'impersonator:id,name'])->chunk(1000, function ($logs) use ($out) {
                foreach ($logs as $log) {
                    fputcsv($out, [
                        $log->id, $log->created_at?->format('Y-m-d H:i:s'), $log->user?->name, $log->impersonator?->name, $log->action,
                        $log->subject_type ? class_basename($log->subject_type).'#'.$log->subject_id : '', $log->description, $log->ip,
                        $log->properties ? json_encode($log->properties, JSON_UNESCAPED_UNICODE) : '',
                    ]);
                }
            });
            fclose($out);
        }, 'activity_'.now()->format('Ymd_His').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Rows for the page. A failed sign-in has no user_id (Fortify does not pass the user), so the account is
     * found from the typed name — that is what the "ปลดล็อก" button needs.
     *
     * @param  LengthAwarePaginator<int, ActivityLog>  $page
     * @return LengthAwarePaginator<int, array<string, mixed>>
     */
    private function withLoginAccounts(LengthAwarePaginator $page): LengthAwarePaginator
    {
        $logins = collect($page->items())->map(fn (ActivityLog $log) => $log->properties['login'] ?? null)->filter()->unique()->values();
        $accounts = $logins->isEmpty() ? collect() : User::query()
            ->whereIn('username', $logins)->orWhereIn('email', $logins)
            ->get(['id', 'username', 'email'])
            ->flatMap(fn (User $u) => [$u->username => $u->id, $u->email => $u->id]);

        return $page->through(function (ActivityLog $log) use ($accounts) {
            $row = $this->row($log);
            $accountId = $log->user_id ?? $accounts->get($row['login'] ?? '');
            $row['accountId'] = $accountId;
            $row['unlockable'] = $accountId !== null && in_array($log->action, ['auth.failed', 'auth.lockout'], true);

            return $row;
        });
    }

    /**
     * The sign-in history is part of the activity log (group "auth"); the old URL keeps working.
     */
    public function auth(): RedirectResponse
    {
        return to_route('admin.logs.activity', ['group' => 'auth']);
    }

    /**
     * Successful vs failed sign-ins per day, last 14 days (chart on the activity log).
     *
     * @return list<array{date: string, success: int, failed: int}>
     */
    private function dailyLogins(): array
    {
        $start = today()->subDays(13);
        $daily = ActivityLog::query()
            ->whereIn('action', ['auth.login', 'auth.failed'])
            ->where('created_at', '>=', $start)
            ->get(['action', 'created_at'])
            ->groupBy(fn ($log) => $log->created_at->toDateString());

        return collect(range(0, 13))->map(function (int $i) use ($start, $daily) {
            $date = $start->copy()->addDays($i)->toDateString();
            $rows = $daily->get($date, collect());

            return [
                'date' => $date,
                'success' => $rows->where('action', 'auth.login')->count(),
                'failed' => $rows->where('action', 'auth.failed')->count(),
            ];
        })->all();
    }

    /**
     * @return array{user: ?int, group: ?string, action: ?string, subject: ?string, from: ?string, to: ?string, search: ?string}
     */
    private function activityFilters(Request $request): array
    {
        $data = $request->validate([
            'user' => ['nullable', 'integer'],
            'group' => ['nullable', 'in:'.implode(',', self::GROUPS)],
            'subject' => ['nullable', 'string', 'max:150'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        return [
            'user' => isset($data['user']) ? (int) $data['user'] : null,
            'group' => $data['group'] ?? null,
            'subject' => $data['subject'] ?? null,
            'from' => $data['from'] ?? null,
            'to' => $data['to'] ?? null,
            'search' => $data['search'] ?? null,
        ];
    }

    /**
     * @param  array<string, mixed>  $f
     * @return Builder<ActivityLog>
     */
    private function activityQuery(array $f): Builder
    {
        return ActivityLog::query()
            ->when($f['user'], fn ($q, $id) => $q->where('user_id', $id))
            ->when($f['group'], fn ($q, $g) => $q->where('action', 'like', "{$g}.%"))
            ->when($f['subject'], fn ($q, $s) => $q->where('subject_type', $s))
            ->when($f['from'], fn ($q, $d) => $q->where('created_at', '>=', Carbon::parse($d)->startOfDay()))
            ->when($f['to'], fn ($q, $d) => $q->where('created_at', '<=', Carbon::parse($d)->endOfDay()))
            ->when($f['search'], fn ($q, $s) => $q->where(fn ($q) => $q
                ->where('description', 'like', '%'.addcslashes($s, '%_\\').'%')
                ->orWhere('action', 'like', '%'.addcslashes($s, '%_\\').'%')))
            ->latest('id');
    }

    /**
     * @return array<string, mixed>
     */
    private function row(ActivityLog $log): array
    {
        $old = $log->properties['old'] ?? [];
        $new = $log->properties['new'] ?? [];
        $keys = array_values(array_unique([...array_keys((array) $old), ...array_keys((array) $new)]));

        return [
            'id' => $log->id,
            'at' => $log->created_at?->toIso8601String(),
            'user' => $log->user?->name,
            'userId' => $log->user_id,
            // sign-in rows: the name that was typed, the device, and whether the account can be unlocked
            'login' => $log->properties['login'] ?? null,
            'device' => str_starts_with($log->action, 'auth.') ? $this->device((string) $log->user_agent) : null,
            'impersonator' => $log->impersonator?->name,
            'action' => $log->action,
            'subject' => $log->subject_type ? class_basename($log->subject_type).' #'.$log->subject_id : null,
            'description' => $log->description,
            'ip' => $log->ip,
            'diff' => array_map(fn ($k) => [
                'key' => (string) $k,
                'old' => $this->scalar($old[$k] ?? null),
                'new' => $this->scalar($new[$k] ?? null),
            ], $keys),
            'extra' => collect((array) $log->properties)->except(['old', 'new'])->map(fn ($v) => $this->scalar($v))->all(),
        ];
    }

    private function scalar(mixed $value): ?string
    {
        return match (true) {
            $value === null => null,
            is_bool($value) => $value ? 'true' : 'false',
            is_scalar($value) => (string) $value,
            default => (string) json_encode($value, JSON_UNESCAPED_UNICODE),
        };
    }

    private function device(string $agent): string
    {
        $os = match (true) {
            str_contains($agent, 'iPhone') || str_contains($agent, 'iPad') => 'iOS',
            str_contains($agent, 'Android') => 'Android',
            str_contains($agent, 'Windows') => 'Windows',
            str_contains($agent, 'Mac OS') => 'macOS',
            str_contains($agent, 'Linux') => 'Linux',
            default => '',
        };
        $browser = match (true) {
            str_contains($agent, 'Edg/') => 'Edge',
            str_contains($agent, 'Chrome/') => 'Chrome',
            str_contains($agent, 'Firefox/') => 'Firefox',
            str_contains($agent, 'Safari/') => 'Safari',
            default => '',
        };

        return trim("{$browser} · {$os}", ' ·') ?: ($agent !== '' ? __('อื่น ๆ') : '—');
    }

    /** No cron on Plesk: old rows are pruned (≤ 1,000 at a time) when an admin opens a log page. */
    private function prune(): void
    {
        ActivityLog::query()
            ->where('created_at', '<', now()->subDays((int) config('admin.log_retention_days', 365)))
            ->limit(1000)
            ->pluck('id')
            ->whenNotEmpty(fn ($ids) => ActivityLog::whereIn('id', $ids)->delete());
    }
}
