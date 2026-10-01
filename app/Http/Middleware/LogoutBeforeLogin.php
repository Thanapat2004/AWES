<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Submitting the login form while already signed in (e.g. an old tab of the admin session) must not
 * "succeed" with whatever was typed: Fortify's `guest` middleware would just redirect to the dashboard of
 * the account that is still signed in. Sign that account out first, so the new credentials are checked.
 */
class LogoutBeforeLogin
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethod('post') && $request->routeIs('login.store') && Auth::guard('web')->check()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return $next($request);
    }
}
