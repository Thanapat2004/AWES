<?php

namespace App\Http\Middleware;

use App\Models\AcademicYear;
use App\Models\ContactMessage;
use App\Models\User;
use App\Services\SupervisorDashboardService;
use App\Services\TeacherDashboardService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => __(config('app.name')),
            // screen language (docs/i18n.md) — React's i18next follows this
            'locale' => app()->getLocale(),
            'locales' => config('awes.locales'),
            'brand' => [
                ...config('awes.brand'),
                'full' => __(config('awes.brand.full')),
                'line1' => __(config('awes.brand.line1')),
                'line2' => __(config('awes.brand.line2')),
            ],
            'school' => [
                ...config('awes.school'),
                'name' => __(config('awes.school.name')),
                'initials' => __(config('awes.school.initials')),
                'address' => __(config('awes.school.address')),
                'support_name' => __(config('awes.school.support_name')),
            ],
            // "ภาคเรียนที่ 1/2569" chip on the sign-in pages
            'currentTerm' => fn () => ($year = AcademicYear::where('is_current', true)->first())
                ? __('ภาคเรียนที่ :semester/:year', ['semester' => $year->semester, 'year' => $year->year_name])
                : null,
            'auth' => [
                'user' => $request->user(),
                'role' => fn () => $request->user()?->loadMissing('role')->role?->role_name,
                // sidebar badge on "แบบประเมินครู"
                'pendingReviews' => fn () => in_array($request->user()?->loadMissing('role')->role?->role_name, ['supervisor', 'admin'], true)
                    ? SupervisorDashboardService::pendingCount()
                    : null,
                // sidebar badges for ติดต่อผู้ดูแลระบบ: unread replies (sender) / new messages (admin)
                'contactUnread' => fn () => in_array($request->user()?->roleName(), ['teacher', 'supervisor'], true)
                    ? ContactMessage::where('user_id', $request->user()->id)->whereNotNull('replied_at')->whereNull('reply_read_at')->count()
                    : null,
                'newMessages' => fn () => $request->user()?->roleName() === 'admin'
                    ? ContactMessage::where('status', 'new')->count()
                    : null,
                'teacher' => fn () => ($teacher = $request->user()?->teacher)
                    ? TeacherDashboardService::teacherSummary($teacher)
                    : null,
                // admin signed in as this user (docs/admin.md §5) — shows the yellow bar
                'impersonator' => fn () => $request->hasSession() && ($id = $request->session()->get('impersonator_id'))
                    ? User::whereKey($id)->value('name')
                    : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
