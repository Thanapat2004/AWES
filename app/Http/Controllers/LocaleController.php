<?php

namespace App\Http\Controllers;

use App\Http\Middleware\SetLocale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    /**
     * Switches the screen language (also for guests on the sign-in page); kept for a year in a cookie.
     */
    public function __invoke(Request $request): RedirectResponse
    {
        $data = $request->validate(['locale' => ['required', Rule::in(array_keys(config('awes.locales')))]]);

        return back()->withCookie(cookie()->forever(SetLocale::COOKIE, $data['locale']));
    }
}
