<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PortalNotificationController extends Controller
{
    public function markStudentAsRead(Request $request, string $notification): RedirectResponse
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $target = $student->notifications()
            ->where('id', $notification)
            ->first();

        if ($target && $target->read_at === null) {
            $target->markAsRead();
        }

        return back();
    }

    public function markAllStudentAsRead(Request $request): RedirectResponse
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $student->unreadNotifications()->update([
            'read_at' => now(),
        ]);

        return back();
    }
}
