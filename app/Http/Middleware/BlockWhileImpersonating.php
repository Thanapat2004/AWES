<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * While an admin is signed in as someone else, that person's password and submissions stay theirs
 * (docs/admin.md §5): changing the password, submitting or finalizing an evaluation is refused.
 */
class BlockWhileImpersonating
{
    private const BLOCKED = [
        'user-password.update',
        'teacher.evaluations.submit',
        'supervisor.evaluations.finalize',
        'supervisor.evaluations.return',
        'supervisor.evaluations.notify',
        // a message to the admins must come from the person themselves
        'contact.store',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->hasSession() && $request->session()->has('impersonator_id') && $request->routeIs(...self::BLOCKED)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('กำลังใช้งานในนามผู้ใช้อื่น — ไม่สามารถทำรายการนี้ได้')]);

            return $request->expectsJson() && ! $request->header('X-Inertia')
                ? response()->json(['message' => __('กำลังใช้งานในนามผู้ใช้อื่น — ไม่สามารถทำรายการนี้ได้')], 403)
                : back();
        }

        return $next($request);
    }
}
