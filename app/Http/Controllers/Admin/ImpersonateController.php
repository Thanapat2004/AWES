<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * เข้าสู่ระบบในนามผู้ใช้ — to see exactly what a teacher / supervisor sees (docs/admin.md §5). The admin's id is
 * kept in the session; while impersonating the password cannot be changed and nothing can be submitted.
 */
class ImpersonateController extends Controller
{
    public function start(Request $request, User $user): RedirectResponse
    {
        if ($user->isAdmin() || $user->is($request->user())) {
            throw ValidationException::withMessages(['user' => __('ไม่สามารถใช้งานในนามบัญชีผู้ดูแลระบบได้')]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages(['user' => __('บัญชีนี้ถูกปิดใช้งาน')]);
        }

        $admin = $request->user();
        ActivityLogger::log('user.impersonate_started', $user, "เริ่มใช้งานในนาม {$user->name}");

        // set first, so the auth.login row of this sign-in already carries impersonator_id
        $request->session()->put('impersonator_id', $admin->id);
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return to_route('dashboard');
    }

    public function leave(Request $request): RedirectResponse
    {
        $adminId = $request->session()->get('impersonator_id');
        $admin = $adminId ? User::find($adminId) : null;

        abort_unless($admin?->isAdmin() && $admin->is_active, 403);

        $user = $request->user();
        ActivityLogger::log('user.impersonate_ended', $user, "เลิกใช้งานในนาม {$user->name}");

        $request->session()->forget('impersonator_id');
        Auth::guard('web')->login($admin);
        $request->session()->regenerate();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('กลับสู่บัญชีผู้ดูแลระบบเรียบร้อยแล้ว')]);

        return $user ? to_route('admin.users.show', $user) : to_route('admin.dashboard');
    }
}
