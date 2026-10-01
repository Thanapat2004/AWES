<?php

use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EvaluationExportController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\ManualController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\Supervisor\DashboardController as SupervisorDashboardController;
use App\Http\Controllers\Supervisor\DirectoryController;
use App\Http\Controllers\Supervisor\EvaluationController as SupervisorEvaluationController;
use App\Http\Controllers\Supervisor\OrgChartController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Teacher\DepartmentController;
use App\Http\Controllers\Teacher\EvaluationController;
use App\Http\Controllers\Teacher\EvidenceController;
use App\Http\Controllers\Teacher\GuideController;
use Illuminate\Support\Facades\Route;

// No public landing page: guests go to login, signed-in users to their overview.
Route::get('/', fn () => auth()->check() ? to_route('dashboard') : to_route('login'))->name('home');

// Screen language (th / en / zh) — guests too, so the sign-in page can switch.
Route::post('locale', LocaleController::class)->middleware('throttle:30,1')->name('locale.update');

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify's "home" after login — sends each role to its own area.
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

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

    Route::middleware('role:supervisor,admin')->prefix('supervisor')->name('supervisor.')->group(function () {
        Route::get('dashboard', SupervisorDashboardController::class)->name('dashboard');
        Route::get('directory', DirectoryController::class)->name('directory');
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

        Route::get('evaluations', [EvaluationController::class, 'index'])->name('evaluations.index');
        Route::post('evaluations', [EvaluationController::class, 'store'])->name('evaluations.store');
        Route::get('evaluations/{evaluation}', [EvaluationController::class, 'show'])->name('evaluations.show');
        Route::get('evaluations/{evaluation}/edit', [EvaluationController::class, 'edit'])->name('evaluations.edit');
        Route::put('evaluations/{evaluation}', [EvaluationController::class, 'update'])->name('evaluations.update');
        Route::post('evaluations/{evaluation}/submit', [EvaluationController::class, 'submit'])->name('evaluations.submit');
        Route::get('evaluations/{evaluation}/export/{format?}', [EvaluationExportController::class, 'show'])->whereIn('format', ['docx', 'pdf'])->name('evaluations.export');
        Route::post('evaluations/{evaluation}/evidence', [EvidenceController::class, 'store'])->name('evaluations.evidence.store');
        Route::delete('evaluations/{evaluation}/evidence', [EvidenceController::class, 'destroy'])->name('evaluations.evidence.destroy');

        // Placeholder until the SAR screen is built.
        Route::inertia('sar', 'teacher/coming-soon', ['title' => 'ส่ง SAR'])->name('sar.index');
    });
});

require __DIR__.'/admin.php';
