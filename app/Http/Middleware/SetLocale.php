<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\Response;

/**
 * Applies the screen language chosen in the `locale` cookie (th / en / zh — config awes.locales).
 */
class SetLocale
{
    public const COOKIE = 'locale';

    public function handle(Request $request, Closure $next): Response
    {
        $locale = self::resolve($request->cookie(self::COOKIE));

        app()->setLocale($locale);
        Carbon::setLocale($locale);

        return $next($request);
    }

    public static function resolve(mixed $value): string
    {
        return is_string($value) && array_key_exists($value, config('awes.locales'))
            ? $value
            : config('awes.default_locale');
    }
}
