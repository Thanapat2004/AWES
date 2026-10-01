<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * `role:teacher` / `role:supervisor,admin` — anyone else goes back to /dashboard,
 * which sends each role to its own area (or shows the no-access notice).
 */
class EnsureRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (! in_array($request->user()?->loadMissing('role')->role?->role_name, $roles, true)) {
            return redirect()->route('dashboard');
        }

        return $next($request);
    }
}
