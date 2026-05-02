<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SmartCardLoadedNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly float $amount,
        private readonly string $referenceNumber,
        private readonly string $cashierName
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $formattedAmount = number_format($this->amount, 2);

        return [
            'title' => 'Smart Card Loaded',
            'description' => "Your smart card was loaded with ₱{$formattedAmount} by {$this->cashierName}.",
            'reference_number' => $this->referenceNumber,
            'amount' => $this->amount,
            'cashier_name' => $this->cashierName,
            'event_type' => 'smart_card_loaded',
        ];
    }
}
