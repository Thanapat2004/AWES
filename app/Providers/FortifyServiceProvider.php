<?php

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);

        // Sign in with email or username (docs/admin.md §2.3). The form field is still called "email".
        Fortify::authenticateUsing(function (Request $request) {
            $login = Str::lower(trim((string) $request->input(Fortify::username())));
            $user = User::query()->where(str_contains($login, '@') ? 'email' : 'username', $login)->first();

            if (! $user || ! Hash::check((string) $request->input('password'), $user->password)) {
                return null;
            }

            // Right password but a disabled account: say so (only after the password matched, so it does not
            // tell a guesser which usernames exist).
            if (! $user->is_active) {
                ActivityLogger::log('auth.failed', $user, 'เข้าสู่ระบบไม่สำเร็จ — บัญชีถูกปิดใช้งาน', extra: ['login' => $login, 'reason' => 'inactive'], userId: $user->id);

                throw ValidationException::withMessages([
                    Fortify::username() => __('บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ'),
                ]);
            }

            return $user;
        });
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            // Blocked attempts are logged as auth.lockout (docs/admin.md §10) and get a Thai message.
            return Limit::perMinute(5)->by($throttleKey)->response(function (Request $request, array $headers) {
                event(new Lockout($request));

                return back()->withErrors([
                    Fortify::username() => __('มีการพยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ :seconds วินาที แล้วลองใหม่อีกครั้ง', ['seconds' => $headers['Retry-After'] ?? 60]),
                ])->onlyInput(Fortify::username());
            });
        });
    }
}
