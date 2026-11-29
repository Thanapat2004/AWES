<?php

use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EvaluationExportController;
use App\Http\Controllers\GoogleLoginController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\ManualController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\Supervisor\CalendarController;
use App\Http\Controllers\Supervisor\DashboardController as SupervisorDashboardController;
use App\Http\Controllers\Supervisor\DirectoryController;
use App\Http\Controllers\Supervisor\EvaluationController as SupervisorEvaluationController;
use App\Http\Controllers\Supervisor\OrgChartController;
use App\Http\Controllers\Teacher\CalendarController as TeacherCalendarController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Teacher\DepartmentController;
use App\Http\Controllers\Teacher\EvaluationController;
use App\Http\Controllers\Teacher\EvidenceController;
use App\Http\Controllers\Teacher\GuideController;
use App\Http\Controllers\Teacher\SarController;
use Illuminate\Support\Facades\Route;

// No public landing page: guests go to login, signed-in users to their overview.
Route::get('/', fn () => auth()->check() ? to_route('dashboard') : to_route('login'))->name('home');

// Google OAuth routes (guests can use it)
Route::middleware('guest')->group(function () {
    Route::get('oauth/google', [GoogleLoginController::class, 'redirectToProvider'])->name('oauth.google');
    Route::get('oauth/google/callback', [GoogleLoginController::class, 'handleProviderCallback'])->name('oauth.google.callback');
    Route::get('oauth/google/unauthorized', [GoogleLoginController::class, 'unauthorized'])->name('oauth.google.unauthorized');
    Route::get('oauth/google/not-registered', [GoogleLoginController::class, 'notRegistered'])->name('oauth.google.not-registered');
});

// ป้องกันการเข้าถึงหน้าลืมรหัสผ่าน / รีเซ็ตรหัสผ่านโดยบังเอิญ
Route::any('forgot-password', fn () => to_route('login'));
Route::any('reset-password/{any?}', fn () => to_route('login'))->where('any', '.*');

// Screen language (th / en / zh) — guests too, so the sign-in page can switch.
Route::post('locale', LocaleController::class)->middleware('throttle:30,1')->name('locale.update');

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify's "home" after login — sends each role to its own area.
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::get('evaluations/{evaluation}/evidence/{file}', [EvidenceController::class, 'show'])
        ->middleware('role:teacher,supervisor,admin')
        ->where('file', '[A-Za-z0-9][A-Za-z0-9._-]{0,254}')
        ->name('evaluations.evidence.show');

    // Shared by every signed-in role (URLs kept from the teacher area).
    Route::inertia('teacher/password', 'teacher/password')->name('teacher.password.edit');
    Route::get('teacher/guide', GuideController::class)->name('teacher.guide');
    Route::get('manual', ManualController::class)->name('manual');

    // ป้ายประกาศ — every role (docs/admin.md §4)
    Route::get('announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
    Route::get('announcements/{announcement}', [AnnouncementController::class, 'show'])->name('announcements.show');
    Route::get('announcements/{announcement}/files/{attachment}/{mode}', [AnnouncementController::class, 'file'])
        ->whereIn('mode', ['inline', 'download', 'thumb'])
        ->name('announcements.file');

    // ติดต่อผู้ดูแลระบบ — teachers and supervisors (docs/admin.md §12)
    Route::middleware('role:teacher,supervisor')->group(function () {
        Route::get('contact', [ContactController::class, 'index'])->name('contact.index');
        Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:5,10')->name('contact.store');
    });

    Route::middleware('role:supervisor,admin')->prefix('supervisor')->name('supervisor.')->group(function () {
        Route::get('dashboard', SupervisorDashboardController::class)->name('dashboard');
        Route::get('directory', DirectoryController::class)->name('directory');
        Route::get('calendar', CalendarController::class)->name('calendar');
        Route::get('org-chart', OrgChartController::class)->name('org-chart');
        Route::get('org-chart/people/{teacher}', [OrgChartController::class, 'person'])->name('org-chart.person');

        Route::get('evaluations', [SupervisorEvaluationController::class, 'index'])->name('evaluations.index');
        Route::get('evaluations/export-csv', [SupervisorEvaluationController::class, 'exportCsv'])->name('evaluations.export-csv');
        Route::post('evaluations/export-batch', [EvaluationExportController::class, 'batch'])->name('evaluations.export-batch');
        Route::get('evaluations/{evaluation}/export/{format?}', [EvaluationExportController::class, 'show'])->whereIn('format', ['docx', 'pdf'])->name('evaluations.export');
        Route::get('evaluations/{evaluation}', [SupervisorEvaluationController::class, 'show'])->name('evaluations.show');
        Route::put('evaluations/{evaluation}', [SupervisorEvaluationController::class, 'update'])->can('review', 'evaluation')->name('evaluations.update');
        Route::post('evaluations/{evaluation}/return', [SupervisorEvaluationController::class, 'return'])->can('review', 'evaluation')->name('evaluations.return');
        Route::post('evaluations/{evaluation}/finalize', [SupervisorEvaluationController::class, 'finalize'])->can('review', 'evaluation')->name('evaluations.finalize');
        Route::post('evaluations/{evaluation}/notify', [SupervisorEvaluationController::class, 'notify'])->can('notify', 'evaluation')->name('evaluations.notify');
    });

    Route::middleware('role:teacher')->prefix('teacher')->name('teacher.')->group(function () {
        Route::get('dashboard', TeacherDashboardController::class)->name('dashboard');
        Route::get('department', DepartmentController::class)->name('department');
        Route::get('calendar', TeacherCalendarController::class)->name('calendar');

        Route::get('evaluations', [EvaluationController::class, 'index'])->name('evaluations.index');
        Route::post('evaluations', [EvaluationController::class, 'store'])->name('evaluations.store');
        Route::get('evaluations/{evaluation}', [EvaluationController::class, 'show'])->name('evaluations.show');
        Route::get('evaluations/{evaluation}/edit', [EvaluationController::class, 'edit'])->name('evaluations.edit');
        Route::put('evaluations/{evaluation}', [EvaluationController::class, 'update'])->name('evaluations.update');
        Route::post('evaluations/{evaluation}/submit', [EvaluationController::class, 'submit'])->name('evaluations.submit');
        Route::get('evaluations/{evaluation}/export/{format?}', [EvaluationExportController::class, 'show'])->whereIn('format', ['docx', 'pdf'])->name('evaluations.export');
        Route::post('evaluations/{evaluation}/evidence', [EvidenceController::class, 'store'])->name('evaluations.evidence.store');
        Route::delete('evaluations/{evaluation}/evidence', [EvidenceController::class, 'destroy'])->name('evaluations.evidence.destroy');

        // รายงานผลการปฏิบัติงาน (SAR Infographic — พิมพ์ออกเป็น Infographic ได้ทันที)
        Route::get('sar', [SarController::class, 'index'])->name('sar.index');
        Route::put('sar', [SarController::class, 'update'])->name('sar.update');
        Route::post('sar/photos', [SarController::class, 'uploadPhoto'])->name('sar.photos.store');
        Route::put('sar-drafts/{sarForm}', [SarController::class, 'storeDraft'])->name('sar.drafts.store');
        Route::delete('sar-drafts/{sarForm}', [SarController::class, 'destroyDraft'])->name('sar.drafts.destroy');
    });
});

require __DIR__.'/admin.php';
