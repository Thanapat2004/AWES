<?php

namespace App\Services\Admin;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Numbers and previews for the "เครื่องมือผู้ดูแลระบบ" panel on the admin overview. Real values only.
 * Server health and log files are checked in Plesk, not here.
 */
class AdminToolsSummary
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'database' => $this->database(),
            'backup' => $this->backup(),
            'activity' => $this->activity(),
            'auth' => [
                'success14' => ActivityLog::where('action', 'auth.login')->where('created_at', '>=', today()->subDays(13))->count(),
                'failed14' => ActivityLog::where('action', 'auth.failed')->where('created_at', '>=', today()->subDays(13))->count(),
                'failed24' => ActivityLog::where('action', 'auth.failed')->where('created_at', '>=', now()->subDay())->count(),
                'lockouts24' => ActivityLog::where('action', 'auth.lockout')->where('created_at', '>=', now()->subDay())->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function database(): array
    {
        $tables = collect(DatabaseBrowser::tables())->filter(fn ($cfg, $table) => Schema::hasTable($table));
        $rows = $tables->keys()->sum(fn (string $table) => DB::table($table)->count());
        $size = null;

        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            $size = $this->human((int) DB::table('information_schema.TABLES')
                ->where('TABLE_SCHEMA', DB::getDatabaseName())
                ->sum(DB::raw('DATA_LENGTH + INDEX_LENGTH')));
        }

        return [
            'tables' => $tables->count(),
            'editable' => $tables->where('mode', 'crud')->count(),
            'rows' => $rows,
            'size' => $size,
        ];
    }

    /**
     * @return array{lastAt: ?string, lastBy: ?string, total: int}
     */
    private function backup(): array
    {
        $last = ActivityLog::with('user:id,name')->where('action', 'db.backup')->latest('id')->first();

        return [
            'lastAt' => $last?->created_at?->toIso8601String(),
            'lastBy' => $last?->user?->name,
            'total' => ActivityLog::where('action', 'db.backup')->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function activity(): array
    {
        $recent = ActivityLog::with('user:id,name')
            ->where('action', 'not like', 'auth.%')
            ->latest('id')
            ->limit(6)
            ->get();

        return [
            'today' => ActivityLog::where('created_at', '>=', today())->count(),
            'recent' => $recent->map(fn (ActivityLog $log) => [
                'id' => $log->id,
                'description' => $log->description,
                'action' => $log->action,
                'by' => $log->user?->name,
                'at' => $log->created_at?->toIso8601String(),
            ])->all(),
            'lastBy' => $recent->first()?->user?->name,
            'lastIp' => $recent->first()?->ip,
        ];
    }

    private function human(int $bytes): string
    {
        return match (true) {
            $bytes >= 1024 ** 3 => round($bytes / 1024 ** 3, 1).' GB',
            $bytes >= 1024 ** 2 => round($bytes / 1024 ** 2, 1).' MB',
            $bytes >= 1024 => round($bytes / 1024).' KB',
            default => $bytes.' B',
        };
    }
}
