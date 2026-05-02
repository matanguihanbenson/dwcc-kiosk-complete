<?php

use App\Http\Controllers\PortalAuthController;
use App\Http\Controllers\MailTestController;
use App\Http\Controllers\PortalNotificationController;
use App\Http\Controllers\PortalPageController;
use App\Http\Controllers\PortalSessionController;
use App\Http\Controllers\SystemDashboardController;
use App\Http\Controllers\SystemManagementController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public portal entry routes
|--------------------------------------------------------------------------
*/
Route::get('/', [PortalAuthController::class, 'showStudentLogin'])->name('student.login');
Route::post('/student/login', [PortalAuthController::class, 'studentLogin'])->name('student.login.store');

Route::get('/kiosk', [PortalAuthController::class, 'showKioskLogin'])->name('kiosk.login');
Route::post('/kiosk/rfid/check', [PortalAuthController::class, 'checkKioskRfid'])->name('kiosk.rfid.check');
Route::post('/kiosk/login', [PortalAuthController::class, 'kioskLogin'])->name('kiosk.login.store');

Route::get('/system', [PortalAuthController::class, 'showSystemLogin'])->name('system.login');
Route::post('/system/login', [PortalAuthController::class, 'systemLogin'])->name('system.login.store');

/*
|--------------------------------------------------------------------------
| Student-authenticated routes
|--------------------------------------------------------------------------
*/
Route::middleware('auth:student')->group(function () {
    Route::get('/student/home', [PortalPageController::class, 'studentHome'])->name('student.home');
    Route::get('/kiosk/home', [PortalPageController::class, 'kioskHome'])->name('kiosk.home');
    Route::post('/kiosk/payment/smart-card', [PortalPageController::class, 'payViaSmartCard'])->name('kiosk.payment.smart-card');
    Route::post('/kiosk/payment/online', [PortalPageController::class, 'payOnline'])->name('kiosk.payment.online');
    Route::get('/kiosk/payment/online/status/{transaction}', [PortalPageController::class, 'payOnlineStatus'])->name('kiosk.payment.online.status');
    Route::post('/student/notifications/{notification}/read', [PortalNotificationController::class, 'markStudentAsRead'])->name('student.notifications.read');
    Route::post('/student/logout', [PortalAuthController::class, 'studentLogout'])->name('student.logout');
    Route::post('/kiosk/logout', [PortalAuthController::class, 'kioskLogout'])->name('kiosk.logout');
});

/*
|--------------------------------------------------------------------------
| System-authenticated routes
|--------------------------------------------------------------------------
*/
Route::middleware('auth:web')->group(function () {
    Route::redirect('/system/auditlogs', '/system/audit-logs');
    Route::get('/system/home', [SystemDashboardController::class, 'index'])->name('system.home');
    Route::get('/system/smart-card/management', [SystemManagementController::class, 'smartCardManagement'])->name('system.smart-card.management');
    Route::post('/system/smart-card/management/{student}/status', [SystemManagementController::class, 'updateSmartCardStatus'])->name('system.smart-card.management.status.update');
    Route::get('/system/smart-card/loading', [SystemManagementController::class, 'smartCardLoading'])->name('system.smart-card.loading');
    Route::get('/system/smart-card/transactions', [SystemManagementController::class, 'smartCardTransactions'])->name('system.smart-card.transactions');
    Route::get('/system/assessment', [SystemManagementController::class, 'assessment'])->name('system.assessment');
    Route::post('/system/assessment', [SystemManagementController::class, 'storeAssessment'])->name('system.assessment.store');
    Route::get('/system/student-ledgers', [SystemManagementController::class, 'studentLedgers'])->name('system.student-ledgers');
    Route::get('/system/student-ledgers/{student}', [SystemManagementController::class, 'showStudentLedger'])->name('system.student-ledgers.show');
    Route::get('/system/smart-card/loading/student-lookup', [SystemManagementController::class, 'lookupSmartCardStudent'])->name('system.smart-card.loading.student-lookup');
    Route::post('/system/smart-card/loading', [SystemManagementController::class, 'storeSmartCardLoading'])->name('system.smart-card.loading.store');
    Route::put('/system/profile', [SystemManagementController::class, 'updateOwnProfile'])->name('system.profile.update');
    Route::get('/system/audit-logs', [SystemManagementController::class, 'auditLogs'])->name('system.audit-logs');
    Route::get('/system/management/students', [SystemManagementController::class, 'students'])->name('system.management.students');
    Route::get('/system/management/students/create', [SystemManagementController::class, 'createStudent'])->name('system.management.students.create');
    Route::post('/system/management/students', [SystemManagementController::class, 'storeStudent'])->name('system.management.students.store');
    Route::get('/system/management/students/{student}', [SystemManagementController::class, 'showStudent'])->name('system.management.students.show');
    Route::get('/system/management/students/{student}/edit', [SystemManagementController::class, 'editStudent'])->name('system.management.students.edit');
    Route::put('/system/management/students/{student}', [SystemManagementController::class, 'updateStudent'])->name('system.management.students.update');
    Route::post('/system/management/students/{student}/activate', [SystemManagementController::class, 'activateStudent'])->name('system.management.students.activate');
    Route::post('/system/management/students/{student}/bind-rfid', [SystemManagementController::class, 'bindStudentRfid'])->name('system.management.students.bind-rfid');
    Route::post('/system/management/students/{student}/deactivate', [SystemManagementController::class, 'deactivateStudent'])->name('system.management.students.deactivate');
    Route::post('/system/management/students/{student}/archive', [SystemManagementController::class, 'archiveStudent'])->name('system.management.students.archive');
    Route::post('/system/management/students/{student}/restore', [SystemManagementController::class, 'restoreStudent'])->name('system.management.students.restore');
    Route::get('/system/management/system-users', [SystemManagementController::class, 'systemUsers'])->name('system.management.system-users');
    Route::get('/system/management/system-users/create', [SystemManagementController::class, 'createSystemUser'])->name('system.management.system-users.create');
    Route::post('/system/management/system-users', [SystemManagementController::class, 'storeSystemUser'])->name('system.management.system-users.store');
    Route::get('/system/management/system-users/{user}', [SystemManagementController::class, 'showSystemUser'])->name('system.management.system-users.show');
    Route::get('/system/management/system-users/{user}/edit', [SystemManagementController::class, 'editSystemUser'])->name('system.management.system-users.edit');
    Route::put('/system/management/system-users/{user}', [SystemManagementController::class, 'updateSystemUser'])->name('system.management.system-users.update');
    Route::post('/system/management/system-users/{user}/activate', [SystemManagementController::class, 'activate'])->name('system.management.system-users.activate');
    Route::post('/system/management/system-users/{user}/deactivate', [SystemManagementController::class, 'deactivate'])->name('system.management.system-users.deactivate');
    Route::post('/system/management/system-users/{user}/archive', [SystemManagementController::class, 'archive'])->name('system.management.system-users.archive');
    Route::post('/system/management/system-users/{user}/restore', [SystemManagementController::class, 'restore'])->name('system.management.system-users.restore');
    Route::get('/system/management/college', [SystemManagementController::class, 'collegeManagement'])->name('system.management.college');
    Route::put('/system/management/college/schools/{college}', [SystemManagementController::class, 'updateCollege'])->name('system.management.college.schools.update');
    Route::post('/system/management/college/schools/{college}/activate', [SystemManagementController::class, 'activateCollege'])->name('system.management.college.schools.activate');
    Route::post('/system/management/college/schools/{college}/deactivate', [SystemManagementController::class, 'deactivateCollege'])->name('system.management.college.schools.deactivate');
    Route::post('/system/management/college/schools', [SystemManagementController::class, 'storeCollege'])->name('system.management.college.schools.store');
    Route::put('/system/management/college/programs/{program}', [SystemManagementController::class, 'updateProgram'])->name('system.management.college.programs.update');
    Route::post('/system/management/college/programs/{program}/activate', [SystemManagementController::class, 'activateProgram'])->name('system.management.college.programs.activate');
    Route::post('/system/management/college/programs/{program}/deactivate', [SystemManagementController::class, 'deactivateProgram'])->name('system.management.college.programs.deactivate');
    Route::post('/system/management/college/programs', [SystemManagementController::class, 'storeProgram'])->name('system.management.college.programs.store');
    Route::post('/system/management/college/year-levels', [SystemManagementController::class, 'storeCollegeYearLevel'])->name('system.management.college.year-levels.store');
    Route::put('/system/management/college/year-levels/{option}', [SystemManagementController::class, 'updateCollegeYearLevel'])->name('system.management.college.year-levels.update');
    Route::post('/system/management/college/year-levels/{option}/activate', [SystemManagementController::class, 'activateCollegeYearLevel'])->name('system.management.college.year-levels.activate');
    Route::post('/system/management/college/year-levels/{option}/deactivate', [SystemManagementController::class, 'deactivateCollegeYearLevel'])->name('system.management.college.year-levels.deactivate');
    Route::get('/system/management/basic-education', [SystemManagementController::class, 'basicEducationManagement'])->name('system.management.basic-education');
    Route::post('/system/management/basic-education/options', [SystemManagementController::class, 'storeBasicEducationOption'])->name('system.management.basic-education.options.store');
    Route::put('/system/management/basic-education/options/{option}', [SystemManagementController::class, 'updateBasicEducationOption'])->name('system.management.basic-education.options.update');
    Route::post('/system/management/basic-education/options/{option}/activate', [SystemManagementController::class, 'activateBasicEducationOption'])->name('system.management.basic-education.options.activate');
    Route::post('/system/management/basic-education/options/{option}/deactivate', [SystemManagementController::class, 'deactivateBasicEducationOption'])->name('system.management.basic-education.options.deactivate');

    Route::post('/system/logout', [PortalAuthController::class, 'systemLogout'])->name('system.logout');
});

/*
|--------------------------------------------------------------------------
| Shared utility routes
|--------------------------------------------------------------------------
*/
Route::get('/portal/session', PortalSessionController::class)->name('portal.session');
Route::get('/test-email', MailTestController::class)
    ->middleware('throttle:3,1')
    ->name('test.email');

require __DIR__.'/auth.php';
