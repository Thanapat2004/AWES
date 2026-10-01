<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * An admin still on the seeded password must change it before anything else (docs/admin.md §2.3).
 * Teachers and supervisors only see the reminder banner — they are not blocked.
 */
class EnsurePasswordChanged
{
    /** Routes that stay reachable while the password must be changed */
    private const ALLOWED = ['teacher.password.edit', 'user-password.update', 'logout', 'password.confirm', 'password.confirmation', 'password.confirm.store'];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->must_change_password
            && $user->isAdmin()
            && ! $request->routeIs(...self::ALLOWED)) {
            return redirect()->route('teacher.password.edit');
        }

        return $next($request);
    }
}
