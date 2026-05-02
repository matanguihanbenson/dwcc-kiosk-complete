<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class MailTestController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $token = (string) config('services.mail_test_token', '');
        $providedToken = (string) $request->query('token', '');

        if ($token === '' || ! hash_equals($token, $providedToken)) {
            return response()->json([
                'message' => 'Invalid or missing mail test token.',
            ], 403);
        }

        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $recipient = $validated['email'];

        Mail::raw('Test email from DWCC Kiosk mailer.', function ($message) use ($recipient) {
            $message->to($recipient)
                ->subject('Test Email - DWCC Kiosk');
        });

        return response()->json([
            'message' => 'Test email sent.',
            'to' => $recipient,
        ]);
    }
}
