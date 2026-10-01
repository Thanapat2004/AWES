<?php

namespace App\Support;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Writes one append-only row to activity_logs (docs/admin.md §3.5). Secrets are always stripped from the
 * old / new values — see config('admin.redact').
 */
class ActivityLogger
{
    /**
     * @param  array<string, mixed>|null  $old
     * @param  array<string, mixed>|null  $new
     * @param  array<string, mixed>  $extra  more properties (e.g. the login name of a failed sign-in)
     */
    public static function log(
        string $action,
        ?Model $subject = null,
        string $description = '',
        ?array $old = null,
        ?array $new = null,
        array $extra = [],
        ?int $userId = null,
    ): ActivityLog {
        $request = app()->runningInConsole() && ! app()->runningUnitTests() ? null : request();

        $properties = array_filter([
            'old' => $old !== null ? self::redact($old) : null,
            'new' => $new !== null ? self::redact($new) : null,
            ...self::redact($extra),
        ], fn ($value) => $value !== null);

        return ActivityLog::create([
            'user_id' => $userId ?? auth()->id(),
            'impersonator_id' => $request?->hasSession() ? $request->session()->get('impersonator_id') : null,
            'action' => Str::limit($action, 60, ''),
            'subject_type' => $subject?->getMorphClass(),
            'subject_id' => $subject?->getKey(),
            'description' => Str::limit($description, 255, ''),
            'properties' => $properties ?: null,
            'ip' => $request?->ip(),
            'user_agent' => $request ? Str::limit((string) $request->userAgent(), 255, '') : null,
            'created_at' => now(),
        ]);
    }

    /**
     * Drop every key that looks like a secret, at any depth.
     *
     * @param  array<array-key, mixed>  $values
     * @return array<array-key, mixed>
     */
    public static function redact(array $values): array
    {
        $secrets = config('admin.redact', []);
        $clean = [];

        foreach ($values as $key => $value) {
            if (is_string($key) && Str::contains(Str::lower($key), $secrets)) {
                continue;
            }

            $clean[$key] = is_array($value) ? self::redact($value) : $value;
        }

        return $clean;
    }
}
