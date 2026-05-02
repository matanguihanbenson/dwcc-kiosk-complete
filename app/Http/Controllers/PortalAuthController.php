<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\KioskLoginRequest;
use App\Http\Requests\Auth\StudentLoginRequest;
use App\Http\Requests\Auth\SystemLoginRequest;
use App\Models\Student;
use App\Support\SystemAuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class PortalAuthController extends Controller
{
    public function showStudentLogin(): Response|RedirectResponse
    {
        if (Auth::guard('student')->check()) {
            return redirect()->route('student.home');
        }

        return Inertia::render('Portals/Student/Login', [
            'status' => session('status'),
        ]);
    }

    public function studentLogin(StudentLoginRequest $request): RedirectResponse
    {
        $request->authenticate();
        $request->session()->regenerate();

        return redirect()->intended(route('student.home', absolute: false));
    }

    public function showSystemLogin(): Response|RedirectResponse
    {
        if (Auth::guard('web')->check()) {
            return redirect()->route('system.home');
        }

        return Inertia::render('Portals/System/Login', [
            'status' => session('status'),
        ]);
    }

    public function systemLogin(SystemLoginRequest $request): RedirectResponse
    {
        $request->authenticate();
        $request->session()->regenerate();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'SYSTEM_LOGIN',
            'Logged in to the system portal.'
        );

        return redirect()->intended(route('system.home', absolute: false));
    }

    public function showKioskLogin(): Response|RedirectResponse
    {
        if (Auth::guard('student')->check()) {
            return redirect()->route('kiosk.home');
        }

        return Inertia::render('Portals/Kiosk/Login');
    }

    public function kioskLogin(KioskLoginRequest $request): RedirectResponse
    {
        $request->authenticate();
        $request->session()->regenerate();

        return redirect()->intended(route('kiosk.home', absolute: false));
    }

    public function checkKioskRfid(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'rfid_number' => ['required', 'string'],
        ]);

        $rfidNumber = trim((string) ($validated['rfid_number'] ?? ''));

        $student = Student::query()
            ->where('rfid_number', $rfidNumber)
            ->first();

        if (! $student) {
            return response()->json([
                'message' => 'Unrecognized RFID, please proceed to ISSO to register your ID.',
                'rfid_alert_code' => 'unrecognized',
            ], 422);
        }

        $smartCardStatus = strtolower(trim((string) ($student->smart_card_status ?: 'active')));

        if ($smartCardStatus === 'blocked') {
            return response()->json([
                'message' => 'Smart card is blocked. Please proceed to the cashier.',
                'rfid_alert_code' => 'blocked',
            ], 422);
        }

        if ($smartCardStatus === 'lost') {
            return response()->json([
                'message' => 'Smart card is marked as lost. Please proceed to the cashier.',
                'rfid_alert_code' => 'lost',
            ], 422);
        }

        if ($smartCardStatus === 'deactivated') {
            return response()->json([
                'message' => 'Smart card is deactivated. Please proceed to the cashier.',
                'rfid_alert_code' => 'deactivated',
            ], 422);
        }

        return response()->json([
            'message' => 'RFID verified successfully.',
            'student_name' => (string) $student->name,
        ]);
    }

    public function studentLogout(Request $request): RedirectResponse
    {
        return $this->logoutStudentPortal($request, 'student.login');
    }

    public function kioskLogout(Request $request): RedirectResponse
    {
        return $this->logoutStudentPortal($request, 'kiosk.login');
    }

    public function systemLogout(Request $request): RedirectResponse
    {
        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'SYSTEM_LOGOUT',
            'Logged out from the system portal.'
        );

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('system.login');
    }

    private function logoutStudentPortal(Request $request, string $redirectRoute): RedirectResponse
    {
        Auth::guard('student')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route($redirectRoute);
    }
}
