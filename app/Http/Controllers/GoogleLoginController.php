<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirectResponse;

class GoogleLoginController extends Controller
{
    /**
     * Redirect the user to the Google authentication page.
     */
    public function redirectToProvider(): SymfonyRedirectResponse
    {
        return Socialite::driver('google')
            ->with(['prompt' => 'select_account'])
            ->redirect();
    }

    /**
     * Obtain the user information from Google.
     */
    public function handleProviderCallback(Request $request): RedirectResponse
    {
        $googleUser = null;

        try {
            $googleUser = Socialite::driver('google')->user();
            $email = $googleUser->getEmail();

            // ตรวจสอบว่าผู้ใช้มีอยู่ในระบบหรือไม่
            $user = $email ? User::where('email', $email)->first() : null;

            if (! $user) {
                $schoolDomain = Str::lower((string) config('awes.school.email_domain', 'phanphit.ac.th'));

                if ($email && Str::endsWith(Str::lower($email), '@'.$schoolDomain)) {
                    return to_route('oauth.google.not-registered')->with([
                        'google_auth_email' => $email,
                    ]);
                }

                return to_route('oauth.google.unauthorized')->with([
                    'google_auth_email' => $email,
                    'google_auth_reason' => __('ระบบไม่สามารถตรวจสอบสิทธิ์การเข้าใช้งานของบัญชี Google ที่ท่านเลือกได้ เนื่องจากไม่พบอีเมลนี้ในฐานข้อมูลผู้มีสิทธิ์เข้าใช้งานระบบ'),
                ]);
            }

            // ตรวจสอบว่าบัญชีเปิดใช้งานหรือไม่
            if (! $user->is_active) {
                return to_route('oauth.google.unauthorized')->with([
                    'google_auth_email' => $email,
                    'google_auth_reason' => __('ไม่สามารถเข้าสู่ระบบได้: บัญชีนี้ถูกปิดใช้งาน'),
                ]);
            }

            // ตรวจสอบ role ของผู้ใช้
            if (! $user->role_id) {
                return to_route('oauth.google.unauthorized')->with([
                    'google_auth_email' => $email,
                    'google_auth_reason' => __('ไม่สามารถเข้าสู่ระบบได้: ไม่พบข้อมูลบทบาทในระบบ'),
                ]);
            }

            // Google ยืนยันอีเมลให้แล้ว — ปรับสถานะยืนยันอีเมลให้อัตโนมัติ
            if (! $user->hasVerifiedEmail()) {
                $user->markEmailAsVerified();
            }

            // Login ผู้ใช้และสร้าง session ใหม่
            Auth::login($user, true);
            $request->session()->regenerate();

            // Redirect ไป dashboard ตาม role
            return redirect()->intended(route('dashboard'));
        } catch (\Throwable $e) {
            Log::error('Google OAuth Error', [
                'message' => $e->getMessage(),
                'email' => $googleUser?->getEmail(),
            ]);

            return to_route('login')->withErrors([
                'email' => __('เกิดข้อผิดพลาดในการเข้าสู่ระบบด้วย Google กรุณาลองอีกครั้ง'),
            ]);
        }
    }

    /**
     * แสดงหน้าแจ้งเตือนเมื่อบัญชี Google ไม่มีสิทธิ์เข้าใช้งาน
     */
    public function unauthorized(Request $request): Response
    {
        return Inertia::render('auth/google-unauthorized', [
            'email' => $request->session()->get('google_auth_email'),
            'reason' => $request->session()->get('google_auth_reason'),
        ]);
    }

    /**
     * แสดงหน้าแจ้งเตือนเมื่อใช้อีเมลโรงเรียน (@phanphit.ac.th) แต่ยังไม่มีข้อมูลในระบบ
     */
    public function notRegistered(Request $request): Response
    {
        return Inertia::render('auth/google-not-registered', [
            'email' => $request->session()->get('google_auth_email'),
        ]);
    }
}
