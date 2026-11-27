<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class SecurityController extends Controller
{
    /**
     * Update the user's password (form on the teacher "เปลี่ยนรหัสผ่าน" page).
     */
    public function update(PasswordUpdateRequest $request): RedirectResponse
    {
        $request->user()->update([
            'password' => $request->password,
            'must_change_password' => false,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว')]);

        return back();
    }
}
