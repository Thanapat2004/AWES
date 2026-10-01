<?php

namespace App\Providers;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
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
        $this->configureDefaults();
        $this->configureGates();
    }

    /**
     * docs/supervisor.md §2 — ผู้อำนวยการ evaluates; รองผู้อำนวยการ / admin can only view.
     */
    protected function configureGates(): void
    {
        // docs/admin.md §1 — no Gate::before for admin: admin must never score or sign for the director.
        Gate::define('admin', fn (User $user) => $user->isAdmin() && $user->is_active);

        Gate::define('view-mis', fn (User $user) => in_array($user->loadMissing('role')->role?->role_name, ['supervisor', 'admin'], true));

        Gate::define('evaluate-teachers', function (User $user) {
            if ($user->loadMissing('role', 'teacher')->role?->role_name !== 'supervisor') {
                return false;
            }

            return config('evaluation.deputies_can_evaluate')
                || $user->teacher?->position === config('evaluation.director_position');
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
