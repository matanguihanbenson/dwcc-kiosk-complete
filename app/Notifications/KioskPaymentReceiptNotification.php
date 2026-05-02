<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Carbon\Carbon;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class KioskPaymentReceiptNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $referenceNumber,
        private readonly string $paymentMethod,
        private readonly float $amountPaid,
        private readonly float $balanceLeft,
        private readonly ?string $paidAt = null,
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $formattedAmount = number_format($this->amountPaid, 2);
        $formattedBalance = number_format(max(0, $this->balanceLeft), 2);
        $paidAt = $this->formatPaidAt();

        return (new MailMessage)
            ->subject('DWCC Kiosk Payment Receipt - '.$this->referenceNumber)
            ->view('emails.kiosk-payment-receipt', [
                'appName' => (string) config('app.name', 'DWCC Payment Kiosk'),
                'studentName' => trim((string) data_get($notifiable, 'name', 'Student')),
                'studentIdNumber' => (string) data_get($notifiable, 'id_number', '-'),
                'studentEmail' => (string) data_get($notifiable, 'email', '-'),
                'referenceNumber' => $this->referenceNumber,
                'paymentMethod' => $this->paymentMethod,
                'amountPaid' => $formattedAmount,
                'balanceLeft' => $formattedBalance,
                'paidAt' => $paidAt,
                'portalLabel' => 'Kiosk Portal',
                ]);
    }

    private function formatPaidAt(): string
    {
        $value = is_string($this->paidAt) ? trim($this->paidAt) : '';

        if ($value !== '') {
            try {
                return Carbon::parse($value)->timezone('Asia/Manila')->format('M j, Y g:i A');
            } catch (\Throwable) {
                return $value;
            }
        }

        return now('Asia/Manila')->format('M j, Y g:i A');
    }
}
