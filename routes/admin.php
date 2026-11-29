<?php

use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\ContactMessageController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\DatabaseController;
use App\Http\Controllers\Admin\ImpersonateController;
use App\Http\Controllers\Admin\LogController;
use App\Http\Controllers\Admin\PeriodController;
use App\Http\Controllers\Admin\SarTemplateController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\UserImportController;
use App\Services\Admin\DatabaseBrowser;
use Illuminate\Support\Facades\Route;

// docs/admin.md §4 — every admin page needs the admin role *and* an active account.
// 🔒 = password.confirm (re-enter the password, valid for auth.password_timeout) · writes are throttled 60/min.
Route::middleware(['auth', 'verified', 'role:admin', 'can:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard');

    // ผู้ใช้
    Route::get('users/export', [UserController::class, 'export'])->name('users.export');
    Route::get('users/import', [UserImportController::class, 'show'])->name('users.import.show');
    Route::get('users/{user}/signature', [UserController::class, 'signature'])->name('users.signature');

    Route::middleware('throttle:60,1')->group(function () {
        Route::post('users/import/preview', [UserImportController::class, 'preview'])->name('users.import.preview');
        Route::post('users/import', [UserImportController::class, 'store'])->name('users.import.store');
        Route::delete('users/import', [UserImportController::class, 'cancel'])->name('users.import.cancel');
        Route::post('users/{user}/toggle-active', [UserController::class, 'toggleActive'])->name('users.toggle-active');
        Route::post('users/{user}/unlock', [UserController::class, 'unlock'])->name('users.unlock');

        Route::middleware('password.confirm')->group(function () {
            Route::post('users/bulk', [UserController::class, 'bulk'])->name('users.bulk');
            Route::post('users/{user}/reset-password', [UserController::class, 'resetPassword'])->name('users.reset-password');
            Route::post('users/{user}/impersonate', [ImpersonateController::class, 'start'])->name('users.impersonate');
        });

        Route::resource('users', UserController::class)->except(['index', 'create', 'show', 'edit']);

        // รอบการประเมิน
        Route::post('periods/{period}/open', [PeriodController::class, 'open'])->name('periods.open');
        Route::post('periods/{period}/close', [PeriodController::class, 'close'])->name('periods.close');
        Route::post('periods/{period}/extensions', [PeriodController::class, 'storeExtension'])->name('periods.extensions.store');
        Route::delete('periods/{period}/extensions/{extension}', [PeriodController::class, 'destroyExtension'])->name('periods.extensions.destroy');
        Route::post('evaluations/{evaluation}/reopen', [PeriodController::class, 'reopen'])->middleware('password.confirm')->name('evaluations.reopen');
        Route::resource('periods', PeriodController::class)->only(['store', 'update']);
        Route::delete('periods/{period}', [PeriodController::class, 'destroy'])->middleware('password.confirm')->name('periods.destroy');

        // ป้ายประกาศ
        Route::post('announcements', [AnnouncementController::class, 'store'])->name('announcements.store');
        Route::put('announcements/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
        Route::delete('announcements/{announcement}', [AnnouncementController::class, 'destroy'])->name('announcements.destroy');
        Route::post('announcements/{announcement}/restore', [AnnouncementController::class, 'restore'])->whereNumber('announcement')->name('announcements.restore');
        Route::post('announcements/{announcement}/attachments', [AnnouncementController::class, 'storeAttachment'])->name('announcements.attachments.store');
        Route::patch('announcements/{announcement}/attachments/order', [AnnouncementController::class, 'orderAttachments'])->name('announcements.attachments.order');
        Route::delete('announcements/{announcement}/attachments/{attachment}', [AnnouncementController::class, 'destroyAttachment'])->name('announcements.attachments.destroy');

        // ข้อความจากผู้ใช้
        Route::put('messages/{message}', [ContactMessageController::class, 'update'])->name('messages.update');
        Route::delete('messages/{message}', [ContactMessageController::class, 'destroy'])->name('messages.destroy');

        // เทมเพลต SAR Infographic
        Route::post('sar-templates', [SarTemplateController::class, 'store'])->name('sar-templates.store');
        Route::put('sar-templates/{sarForm}', [SarTemplateController::class, 'update'])->name('sar-templates.update');
        Route::post('sar-templates/{sarForm}/toggle', [SarTemplateController::class, 'toggle'])->name('sar-templates.toggle');
        Route::post('sar-templates/{sarForm}/default', [SarTemplateController::class, 'setDefault'])->name('sar-templates.default');
        Route::delete('sar-templates/{sarForm}', [SarTemplateController::class, 'destroy'])->name('sar-templates.destroy');

        // ฐานข้อมูล — every write needs a fresh password confirmation
        Route::middleware('password.confirm')->prefix('database/{table}/rows')->name('database.rows.')->whereIn('table', array_keys(DatabaseBrowser::tables()))->group(function () {
            Route::post('/', [DatabaseController::class, 'store'])->name('store');
            Route::put('{id}', [DatabaseController::class, 'update'])->whereNumber('id')->name('update');
            Route::delete('{id}', [DatabaseController::class, 'destroy'])->whereNumber('id')->name('destroy');
        });
    });

    Route::resource('users', UserController::class)->only(['index', 'create', 'show', 'edit']);
    Route::resource('periods', PeriodController::class)->only(['index', 'create', 'show', 'edit']);
    Route::get('announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
    Route::get('messages', [ContactMessageController::class, 'index'])->name('messages.index');
    Route::get('messages/{message}', [ContactMessageController::class, 'show'])->name('messages.show');
    Route::get('announcements/{announcement}/edit', [AnnouncementController::class, 'edit'])->name('announcements.edit');
    Route::get('sar-templates', [SarTemplateController::class, 'index'])->name('sar-templates.index');

    Route::get('logs/activity', [LogController::class, 'activity'])->name('logs.activity');
    Route::get('logs/activity/export', [LogController::class, 'activityExport'])->name('logs.activity.export');
    Route::get('logs/auth', [LogController::class, 'auth'])->name('logs.auth');
    Route::get('database', [DatabaseController::class, 'index'])->name('database.index');
    Route::get('backup', [DatabaseController::class, 'backup'])->middleware('password.confirm')->name('backup.download');
    Route::prefix('database/{table}')->name('database.')->whereIn('table', array_keys(DatabaseBrowser::tables()))->group(function () {
        Route::get('/', [DatabaseController::class, 'table'])->name('table');
        Route::get('export', [DatabaseController::class, 'export'])->name('export');
        Route::get('rows/create', [DatabaseController::class, 'create'])->name('rows.create');
        Route::get('rows/{id}/edit', [DatabaseController::class, 'edit'])->whereNumber('id')->name('rows.edit');
    });
});

// Outside role:admin — at this point the session belongs to the impersonated teacher / supervisor.
Route::post('admin/impersonate/leave', [ImpersonateController::class, 'leave'])
    ->middleware(['auth', 'throttle:60,1'])
    ->name('admin.impersonate.leave');
