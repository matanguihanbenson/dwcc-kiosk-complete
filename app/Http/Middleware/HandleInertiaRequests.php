<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $student = $request->user('student');
        $system = $request->user('web');
        $actor = $student ?? $system;

        return [
            ...parent::share($request),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'kiosk_receipt' => fn () => $request->session()->get('kiosk_receipt'),
            ],
            'auth' => [
                'user' => $student ?? $system,
                'student' => $student,
                'system' => $system,
            ],
            'notifications' => [
                'items' => fn () => $actor
                    ? $actor->notifications()
                        ->latest('created_at')
                        ->limit(50)
                        ->get()
                        ->map(fn ($notification) => [
                            'id' => $notification->id,
                            'title' => (string) data_get($notification->data, 'title', 'Notification'),
                            'description' => (string) data_get($notification->data, 'description', '-'),
                            'event_type' => (string) data_get($notification->data, 'event_type', ''),
                            'reference_number' => (string) data_get($notification->data, 'reference_number', ''),
                            'amount' => data_get($notification->data, 'amount'),
                            'cashier_name' => (string) data_get($notification->data, 'cashier_name', ''),
                            'is_read' => $notification->read_at !== null,
                            'read_at' => optional($notification->read_at)?->toIso8601String(),
                            'created_at' => optional($notification->created_at)?->toIso8601String(),
                        ])
                        ->values()
                    : [],
                'unread_count' => fn () => $actor
                    ? (int) $actor->unreadNotifications()->count()
                    : 0,
            ],
        ];
    }
}
