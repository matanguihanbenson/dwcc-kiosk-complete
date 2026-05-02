<?php

namespace App\Http\Requests\Auth;

use App\Models\Student;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class KioskLoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'rfid_number' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): void
    {
        $rfidNumber = trim((string) $this->input('rfid_number', ''));

        $student = Student::query()
            ->where('rfid_number', $rfidNumber)
            ->first();

        if (! $student) {
            throw ValidationException::withMessages([
                'rfid_number' => 'Unrecognized RFID, please proceed to ISSO to register your ID.',
                'rfid_alert_code' => 'unrecognized',
            ]);
        }

        $smartCardStatus = strtolower(trim((string) ($student->smart_card_status ?: 'active')));

        if ($smartCardStatus === 'blocked') {
            throw ValidationException::withMessages([
                'rfid_number' => 'Smart card is blocked. Please proceed to the cashier.',
                'rfid_alert_code' => 'blocked',
            ]);
        }

        if ($smartCardStatus === 'lost') {
            throw ValidationException::withMessages([
                'rfid_number' => 'Smart card is marked as lost. Please proceed to the cashier.',
                'rfid_alert_code' => 'lost',
            ]);
        }

        if ($smartCardStatus === 'deactivated') {
            throw ValidationException::withMessages([
                'rfid_number' => 'Smart card is deactivated. Please proceed to the cashier.',
                'rfid_alert_code' => 'deactivated',
            ]);
        }

        if (! Auth::guard('student')->attempt([
            'id_number' => (string) $student->id_number,
            'password' => (string) $this->input('password', ''),
        ])) {
            throw ValidationException::withMessages([
                'password' => 'Incorrect password. Please try again.',
            ]);
        }
    }
}
