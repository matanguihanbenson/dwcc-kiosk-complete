<?php

namespace App\Http\Controllers;

use App\Notifications\KioskPaymentReceiptNotification;
use App\Models\SmartCardTransaction;
use App\Models\Student;
use App\Models\StudentAssessment;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PortalPageController extends Controller
{
    public function studentHome(Request $request): Response
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);
        $totalFees = (float) ($financeSnapshot['totalFees'] ?? 0.0);
        $amountPaid = (float) ($financeSnapshot['amountPaid'] ?? 0.0);
        $outstandingBalance = (float) ($financeSnapshot['outstandingBalance'] ?? 0.0);
        $smartCardBalance = (float) ($financeSnapshot['smartCardBalance'] ?? 0.0);
        $transactionHistory = $financeSnapshot['transactionHistory'] ?? collect();
        $financialLedger = $financeSnapshot['financialLedger'] ?? collect();

        return Inertia::render('Portals/Student/Home', [
            'summary' => [
                'totalFees' => round($totalFees, 2),
                'amountPaid' => round($amountPaid, 2),
                'outstandingBalance' => round($outstandingBalance, 2),
                'smartCardBalance' => round($smartCardBalance, 2),
            ],
            'recentTransactions' => $transactionHistory->take(5)->values(),
            'transactionHistory' => $transactionHistory,
            'financialLedger' => $financialLedger,
        ]);
    }

    public function kioskHome(Request $request): Response
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);

        return Inertia::render('Portals/Kiosk/Home', [
            'kioskData' => [
                'student_name' => $student->name,
                'student_id_number' => $student->id_number,
                'student_email' => $student->email,
                'summary' => [
                    'totalFees' => round((float) ($financeSnapshot['totalFees'] ?? 0), 2),
                    'amountPaid' => round((float) ($financeSnapshot['amountPaid'] ?? 0), 2),
                    'outstandingBalance' => round((float) ($financeSnapshot['outstandingBalance'] ?? 0), 2),
                    'smartCardBalance' => round((float) ($financeSnapshot['smartCardBalance'] ?? 0), 2),
                ],
            ],
        ]);
    }

    public function payViaSmartCard(Request $request): RedirectResponse
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $amount = round((float) $validated['amount'], 2);
        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);
        $smartCardBalance = (float) ($financeSnapshot['smartCardBalance'] ?? 0);
        $outstandingBalance = (float) ($financeSnapshot['outstandingBalance'] ?? 0);

        if ($outstandingBalance <= 0) {
            return redirect()
                ->route('kiosk.home')
                ->with('error', 'No outstanding balance to pay.');
        }

        if ($amount > $outstandingBalance) {
            return back()
                ->withInput()
                ->withErrors([
                    'amount' => 'Payment amount cannot exceed your outstanding balance.',
                ]);
        }

        if ($amount > $smartCardBalance) {
            return back()
                ->withInput()
                ->withErrors([
                    'amount' => 'Payment amount cannot exceed your smart card balance.',
                ]);
        }

        $processor = $this->resolveKioskProcessorUser();

        if (! $processor) {
            return redirect()
                ->route('kiosk.home')
                ->with('error', 'No system account is available to process kiosk payments.');
        }

        $referenceNumber = sprintf(
            'SCP-%s-%s',
            now('Asia/Manila')->format('YmdHis'),
            Str::upper(Str::random(6))
        );

        SmartCardTransaction::query()->create([
            'student_id' => $student->id,
            'cashier_user_id' => $processor->id,
            'reference_number' => $referenceNumber,
            'amount' => $amount,
            'category' => 'payment',
            'student_id_number' => $student->id_number,
            'student_name' => $student->name,
            'cashier_id_number' => (string) ($processor->id_number ?? '-'),
            'cashier_name' => $processor->name ?: 'System',
        ]);

        $this->sendKioskReceiptEmail(
            student: $student,
            referenceNumber: $referenceNumber,
            paymentMethod: 'Smart Card',
            amountPaid: $amount,
            balanceLeft: max(0, $outstandingBalance - $amount)
        );

        $receiptPayload = [
            'type' => 'smart_card_payment',
            'reference_number' => $referenceNumber,
            'student_name' => $student->name,
            'student_id_number' => $student->id_number,
            'payment_method' => 'Smart Card',
            'amount_paid' => round($amount, 2),
            'balance_left' => round(max(0, $outstandingBalance - $amount), 2),
            'processed_at' => now('Asia/Manila')->toIso8601String(),
        ];

        return redirect()
            ->route('kiosk.home')
            ->with('success', 'Smart card payment posted successfully.')
            ->with('kiosk_receipt', $receiptPayload);
    }

    public function payOnline(Request $request): JsonResponse
    {
        $student = $request->user('student');

        abort_unless($student, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $amount = round((float) $validated['amount'], 2);
        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);
        $outstandingBalance = (float) ($financeSnapshot['outstandingBalance'] ?? 0);

        if ($outstandingBalance <= 0) {
            return response()->json([
                'message' => 'No outstanding balance to pay.',
            ], 422);
        }

        if ($amount > $outstandingBalance) {
            return response()->json([
                'message' => 'Payment amount cannot exceed your outstanding balance.',
            ], 422);
        }

        $processor = $this->resolveKioskProcessorUser();

        if (! $processor) {
            return response()->json([
                'message' => 'No system account is available to process kiosk payments.',
            ], 422);
        }

        $referenceNumber = sprintf(
            'ONL-%s-%s',
            now('Asia/Manila')->format('YmdHis'),
            Str::upper(Str::random(6))
        );

        $transaction = Transaction::query()->create([
            'user_id' => $processor->id,
            'type' => 'kiosk_online_payment',
            'amount' => $amount,
            'direction' => 'debit',
            'status' => 'pending',
            'reference_id' => $referenceNumber,
            'metadata' => [
                'student_id' => $student->id,
                'student_name' => $student->name,
                'student_id_number' => $student->id_number,
                'student_email' => $student->email,
                'transaction_type' => 'tuition payment',
                'payment_method' => 'Online Payment (QRPh)',
                'payment_channel' => 'kiosk_online_checkout',
                'requested_amount' => number_format($amount, 2, '.', ''),
                'outstanding_before' => number_format($outstandingBalance, 2, '.', ''),
            ],
        ]);

        try {
            $checkoutSession = $this->createPaymongoCheckoutSession($student, $transaction);
        } catch (\Throwable $exception) {
            $metadata = (array) ($transaction->metadata ?? []);
            $metadata['checkout_error'] = $exception->getMessage();
            $metadata['checkout_failed_at'] = now('Asia/Manila')->toIso8601String();

            $transaction->forceFill([
                'status' => 'failed',
                'metadata' => $metadata,
            ])->save();

            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        }

        $checkoutUrl = (string) data_get($checkoutSession, 'attributes.checkout_url');
        $checkoutSessionId = (string) data_get($checkoutSession, 'id');
        $paymentIntentId = (string) data_get($checkoutSession, 'attributes.payment_intent.id');

        if ($checkoutUrl === '' || $checkoutSessionId === '') {
            $metadata = (array) ($transaction->metadata ?? []);
            $metadata['checkout_error'] = 'PayMongo checkout URL is missing from response.';
            $metadata['checkout_failed_at'] = now('Asia/Manila')->toIso8601String();

            $transaction->forceFill([
                'status' => 'failed',
                'metadata' => $metadata,
            ])->save();

            return response()->json([
                'message' => 'Unable to initialize PayMongo checkout session.',
            ], 422);
        }

        $metadata = (array) ($transaction->metadata ?? []);
        $metadata['checkout_url'] = $checkoutUrl;
        $metadata['checkout_status'] = (string) data_get($checkoutSession, 'attributes.status', 'active');
        $metadata['checkout_created_at'] = now('Asia/Manila')->toIso8601String();

        $transaction->forceFill([
            'paymongo_checkout_session_id' => $checkoutSessionId,
            'paymongo_payment_intent_id' => $paymentIntentId !== '' ? $paymentIntentId : null,
            'metadata' => $metadata,
        ])->save();

        return response()->json([
            'checkout_url' => $checkoutUrl,
            'checkout_session_id' => $checkoutSessionId,
            'transaction_id' => $transaction->id,
        ]);
    }

    public function payOnlineStatus(Request $request, Transaction $transaction): Response
    {
        $student = $request->user('student');

        abort_unless($student, 403);
        abort_unless($transaction->type === 'kiosk_online_payment', 404);
        abort_unless($this->transactionBelongsToStudent($transaction, $student), 403);

        $result = strtolower(trim((string) $request->string('result')));
        $syncError = null;

        if ($transaction->paymongo_checkout_session_id) {
            try {
                $checkoutSession = $this->retrievePaymongoCheckoutSession((string) $transaction->paymongo_checkout_session_id);
                $this->syncOnlineTransactionFromCheckout($transaction, $checkoutSession);
                $transaction->refresh();
            } catch (\Throwable $exception) {
                $syncError = $exception->getMessage();
            }
        }

        if ($result === 'cancelled' && ! in_array(strtolower((string) $transaction->status), ['success', 'paid'], true)) {
            $metadata = (array) ($transaction->metadata ?? []);
            $metadata['cancelled_at'] = now('Asia/Manila')->toIso8601String();

            $transaction->forceFill([
                'status' => 'cancelled',
                'metadata' => $metadata,
            ])->save();

            $transaction->refresh();
        }

        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);
        $metadata = (array) ($transaction->metadata ?? []);
        $status = strtolower((string) $transaction->status);
        $isSuccess = in_array($status, ['success', 'paid'], true);

        $paidAmount = (float) ($metadata['paid_amount'] ?? 0);

        if ($paidAmount <= 0 && $isSuccess) {
            $paidAmount = abs((float) $transaction->amount);
        }

        if ($isSuccess) {
            $this->sendOnlineReceiptEmailIfNeeded(
                transaction: $transaction,
                student: $student,
                amountPaid: $paidAmount,
                balanceLeft: (float) ($financeSnapshot['outstandingBalance'] ?? 0)
            );
        }

        return Inertia::render('Portals/Kiosk/PaymentStatus', [
            'student' => [
                'name' => $student->name,
                'id_number' => $student->id_number,
                'email' => $student->email,
            ],
            'payment' => [
                'status' => $status,
                'status_label' => Str::headline($status ?: 'pending'),
                'is_success' => $isSuccess,
                'reference_number' => (string) ($transaction->reference_id ?: "ONL-{$transaction->id}"),
                'checkout_session_id' => (string) ($transaction->paymongo_checkout_session_id ?? ''),
                'checkout_status' => Str::headline((string) ($metadata['checkout_status'] ?? 'pending')),
                'payment_method' => 'QRPh via PayMongo Checkout',
                'requested_amount' => round(abs((float) $transaction->amount), 2),
                'paid_amount' => round($paidAmount, 2),
                'balance_left' => round((float) ($financeSnapshot['outstandingBalance'] ?? 0), 2),
                'created_at' => optional($transaction->created_at)?->toIso8601String(),
                'paid_at' => (string) ($metadata['paid_at'] ?? ''),
                'sync_error' => $syncError,
            ],
        ]);
    }

    private function buildStudentFinanceSnapshot(Student $student): array
    {
        $assessments = StudentAssessment::query()
            ->where('student_id', $student->id)
            ->orderBy('created_at')
            ->get();

        $assessmentRows = $assessments
            ->map(function (StudentAssessment $assessment) {
                $feeTypeLabel = Str::headline(str_replace('_', ' ', (string) $assessment->fee_type));

                return [
                    'id' => "assessment-{$assessment->id}",
                    'source' => 'assessment',
                    'created_at' => optional($assessment->created_at)?->toIso8601String(),
                    'reference' => "ASS-{$assessment->id}",
                    'transaction_type' => strtolower($feeTypeLabel).' assessment',
                    'payment_method' => 'Assessment',
                    'amount' => abs((float) $assessment->amount),
                    'status' => 'Posted',
                    'fee_type_label' => $feeTypeLabel,
                    'school_year' => $assessment->school_year,
                    'term' => $assessment->term,
                    'year_level' => (string) ($assessment->year_level_snapshot ?? ''),
                ];
            })
            ->values();

        $smartCardTransactions = SmartCardTransaction::query()
            ->where(function ($query) use ($student) {
                $query
                    ->where('student_id', $student->id)
                    ->orWhere('student_id_number', $student->id_number);
            })
            ->latest('created_at')
            ->get();

        $smartCardBalance = $smartCardTransactions->reduce(function (float $carry, SmartCardTransaction $transaction): float {
            $amount = abs((float) $transaction->amount);

            if ($transaction->category === 'payment') {
                return $carry - $amount;
            }

            return $carry + $amount;
        }, 0.0);

        $smartCardRows = $smartCardTransactions
            ->map(function (SmartCardTransaction $transaction) {
                $isPayment = $transaction->category === 'payment';

                return [
                    'id' => "smart-card-{$transaction->id}",
                    'source' => $isPayment ? 'smart_card_payment' : 'smart_card_top_up',
                    'created_at' => optional($transaction->created_at)?->toIso8601String(),
                    'reference' => $transaction->reference_number ?: "SCT-{$transaction->id}",
                    'transaction_type' => $isPayment ? 'tuition payment' : 'smart card top-up',
                    'payment_method' => $isPayment ? 'Smart Card' : 'Cashier Loading',
                    'amount' => $isPayment
                        ? -abs((float) $transaction->amount)
                        : abs((float) $transaction->amount),
                    'status' => 'Success',
                ];
            });

        $latestTotalFees = null;
        $latestOutstanding = null;

        $onlineRows = Transaction::query()
            ->whereIn('type', ['transaction', 'kiosk_online_payment'])
            ->latest('created_at')
            ->limit(500)
            ->get()
            ->filter(fn (Transaction $transaction) => $this->transactionBelongsToStudent($transaction, $student))
            ->map(function (Transaction $transaction) use (&$latestTotalFees, &$latestOutstanding) {
                $metadata = (array) ($transaction->metadata ?? []);

                if ($latestTotalFees === null) {
                    $latestTotalFees = $this->extractFirstNumeric($metadata, [
                        'total_fees',
                        'total_fee',
                        'total_assessment',
                        'assessment_total',
                    ]);
                }

                if ($latestOutstanding === null) {
                    $latestOutstanding = $this->extractFirstNumeric($metadata, [
                        'outstanding_balance',
                        'remaining_balance',
                        'balance_due',
                    ]);
                }

                $direction = strtolower((string) $transaction->direction);
                $baseAmount = abs((float) $transaction->amount);

                $signedAmount = $direction === 'credit'
                    ? $baseAmount
                    : -$baseAmount;

                return [
                    'id' => "transaction-{$transaction->id}",
                    'source' => 'online_payment',
                    'created_at' => optional($transaction->created_at)?->toIso8601String(),
                    'reference' => (string) ($transaction->reference_id ?: data_get($metadata, 'reference_number') ?: "TXN-{$transaction->id}"),
                    'transaction_type' => (string) (data_get($metadata, 'transaction_type') ?: 'tuition payment'),
                    'payment_method' => (string) (data_get($metadata, 'payment_method') ?: 'Online Payment'),
                    'amount' => $signedAmount,
                    'status' => Str::headline((string) ($transaction->status ?: 'success')),
                ];
            });

        $transactionHistory = $assessmentRows
            ->concat($smartCardRows)
            ->concat($onlineRows)
            ->sortByDesc('created_at')
            ->values();

        $postedPayments = $transactionHistory
            ->filter(function (array $row) {
                if (($row['amount'] ?? 0) >= 0) {
                    return false;
                }

                $status = strtolower((string) ($row['status'] ?? ''));

                return in_array($status, ['success', 'succeeded', 'paid', 'completed'], true);
            })
            ->sortBy('created_at')
            ->values();

        $amountPaid = (float) $postedPayments
            ->sum(fn (array $row) => abs((float) ($row['amount'] ?? 0)));

        $assessmentTotal = (float) $assessments
            ->sum(fn (StudentAssessment $assessment) => abs((float) $assessment->amount));

        $totalFees = $assessmentTotal;

        if ($totalFees <= 0) {
            $totalFees = $amountPaid;

            if ($latestTotalFees !== null) {
                $totalFees = max($amountPaid, $latestTotalFees);
            } elseif ($latestOutstanding !== null) {
                $totalFees = max($amountPaid, $amountPaid + max(0, $latestOutstanding));
            }
        }

        $outstandingBalance = max(0, $totalFees - $amountPaid);

        $assessmentLedgerEvents = $assessmentRows
            ->map(function (array $row) {
                return [
                    'id' => "ledger-{$row['id']}",
                    'type' => 'assessment',
                    'created_at' => $row['created_at'] ?? null,
                    'or_no' => 'TOTAL AMOUNT DUE',
                    'description_title' => 'Assessment',
                    'description_line_one' => (string) ($row['fee_type_label'] ?? 'Assessment'),
                    'description_line_two' => $this->buildAssessmentLedgerSubtitle($row),
                    'school_year' => (string) ($row['school_year'] ?? ''),
                    'semester' => (string) ($row['term'] ?? ''),
                    'year_level' => (string) ($row['year_level'] ?? ''),
                    'assessment_amount' => abs((float) ($row['amount'] ?? 0)),
                    'payment_amount' => 0.0,
                ];
            });

        $paymentLedgerEvents = $postedPayments
            ->map(function (array $row) {
                $paymentAmount = abs((float) ($row['amount'] ?? 0));
                $orNumber = $this->normalizeOrNumber((string) ($row['reference'] ?? ''));

                $paymentMethod = strtolower((string) ($row['payment_method'] ?? ''));
                $isSmartCardPayment = str_contains($paymentMethod, 'smart card');

                $descriptionLineOne = $isSmartCardPayment
                    ? "Smart Card - TUITION FEE ({$orNumber})"
                    : "Online Payment - TUITION FEE ({$orNumber})";

                $descriptionLineTwo = $isSmartCardPayment
                    ? 'Payment via kiosk smart card'
                    : 'Payment via kiosk online checkout';

                $orNoLabel = $isSmartCardPayment
                    ? "Smart Card - TUITION FEE ({$orNumber})"
                    : "Online Payment - TUITION FEE ({$orNumber})";

                return [
                    'id' => "ledger-{$row['id']}",
                    'type' => 'payment',
                    'created_at' => $row['created_at'] ?? null,
                    'or_no' => $orNoLabel,
                    'description_title' => 'Payment',
                    'description_line_one' => $descriptionLineOne,
                    'description_line_two' => $descriptionLineTwo,
                    'school_year' => '',
                    'semester' => '',
                    'year_level' => '',
                    'assessment_amount' => 0.0,
                    'payment_amount' => $paymentAmount,
                ];
            });

        $ledgerEvents = $assessmentLedgerEvents
            ->concat($paymentLedgerEvents)
            ->sortBy(function (array $event) {
                $timestamp = (string) ($event['created_at'] ?? '');
                $order = ($event['type'] ?? '') === 'assessment' ? '0' : '1';

                return "{$timestamp}|{$order}|".($event['id'] ?? '');
            })
            ->values();

        $runningBalance = 0.0;

        $financialLedger = $ledgerEvents
            ->map(function (array $event) use (&$runningBalance) {
                $assessmentAmount = abs((float) ($event['assessment_amount'] ?? 0));
                $paymentAmount = abs((float) ($event['payment_amount'] ?? 0));

                if (($event['type'] ?? '') === 'assessment') {
                    $runningBalance += $assessmentAmount;
                } else {
                    $runningBalance = max(0, $runningBalance - $paymentAmount);
                }

                return [
                    'id' => $event['id'] ?? Str::uuid()->toString(),
                    'created_at' => $event['created_at'] ?? null,
                    'school_year' => (string) ($event['school_year'] ?? ''),
                    'semester' => (string) ($event['semester'] ?? ''),
                    'year_level' => (string) ($event['year_level'] ?? ''),
                    'or_date' => $event['created_at'] ?? null,
                    'or_no' => $event['or_no'] ?? '-',
                    'description_title' => $event['description_title'] ?? '-',
                    'description_line_one' => $event['description_line_one'] ?? '-',
                    'description_line_two' => $event['description_line_two'] ?? '-',
                    'assessment' => round($assessmentAmount, 2),
                    'payment' => round($paymentAmount, 2),
                    'balance' => round($runningBalance, 2),
                ];
            })
            ->values();

        return [
            'totalFees' => round($totalFees, 2),
            'amountPaid' => round($amountPaid, 2),
            'outstandingBalance' => round($outstandingBalance, 2),
            'smartCardBalance' => round($smartCardBalance, 2),
            'transactionHistory' => $transactionHistory,
            'postedPayments' => $postedPayments,
            'financialLedger' => $financialLedger,
        ];
    }

    private function resolveKioskProcessorUser(): ?User
    {
        return User::query()
            ->where('role', 'cashier')
            ->where('is_active', true)
            ->orderBy('id')
            ->first()
            ?? User::query()
                ->where('role', 'admin')
                ->where('is_active', true)
                ->orderBy('id')
                ->first()
            ?? User::query()
                ->orderBy('id')
                ->first();
    }

    private function buildAssessmentLedgerSubtitle(array $row): string
    {
        $parts = array_values(array_filter([
            ! empty($row['school_year']) ? 'SY '.$row['school_year'] : null,
            ! empty($row['term']) ? (string) $row['term'] : null,
        ]));

        if ($parts === []) {
            return 'Assessment posted by cashier';
        }

        return implode(' • ', $parts);
    }

    private function resolveStudentYearLevelLabel(Student $student): string
    {
        $yearLevel = trim((string) optional($student->yearLevelOption)->name);

        if ($yearLevel !== '') {
            return $yearLevel;
        }

        $gradeLevel = trim((string) optional($student->gradeLevelOption)->name);

        if ($gradeLevel !== '') {
            return $gradeLevel;
        }

        return '';
    }

    private function normalizeOrNumber(string $reference): string
    {
        $trimmed = trim($reference);

        if ($trimmed === '') {
            return '-';
        }

        if (str_contains($trimmed, '-')) {
            $parts = explode('-', $trimmed);
            $candidate = trim((string) end($parts));

            return $candidate !== '' ? $candidate : $trimmed;
        }

        return $trimmed;
    }

    private function createPaymongoCheckoutSession(Student $student, Transaction $transaction): array
    {
        $secretKey = $this->paymongoSecretKey();

        if ($secretKey === '') {
            throw new \RuntimeException('PayMongo secret key is not configured.');
        }

        $amountInCentavos = (int) round(abs((float) $transaction->amount) * 100);

        if ($amountInCentavos <= 0) {
            throw new \RuntimeException('Invalid payment amount for checkout session.');
        }

        $studentName = trim((string) $student->name);

        $attributes = [
            'send_email_receipt' => (bool) $student->email,
            'show_description' => true,
            'show_line_items' => true,
            'description' => 'DWCC Kiosk Tuition Payment',
            'line_items' => [
                [
                    'currency' => 'PHP',
                    'amount' => $amountInCentavos,
                    'name' => 'Tuition Fee Payment',
                    'quantity' => 1,
                    'description' => 'Kiosk online payment via QRPh',
                ],
            ],
            'payment_method_types' => ['qrph'],
            'reference_number' => (string) $transaction->reference_id,
            'success_url' => route('kiosk.payment.online.status', [
                'transaction' => $transaction->id,
                'result' => 'success',
            ]),
            'cancel_url' => route('kiosk.payment.online.status', [
                'transaction' => $transaction->id,
                'result' => 'cancelled',
            ]),
            'metadata' => [
                'transaction_id' => (string) $transaction->id,
                'student_id' => (string) $student->id,
                'student_id_number' => (string) $student->id_number,
            ],
        ];

        if ($student->email) {
            $attributes['billing'] = [
                'name' => $studentName !== '' ? $studentName : (string) $student->id_number,
                'email' => (string) $student->email,
            ];
        }

        $response = Http::withBasicAuth($secretKey, '')
            ->acceptJson()
            ->asJson()
            ->post($this->paymongoBaseUrl().'/checkout_sessions', [
                'data' => [
                    'attributes' => $attributes,
                ],
            ]);

        $payload = (array) $response->json();

        if (! $response->successful()) {
            throw new \RuntimeException($this->extractPaymongoErrorMessage($payload));
        }

        return (array) data_get($payload, 'data', []);
    }

    private function retrievePaymongoCheckoutSession(string $checkoutSessionId): array
    {
        $secretKey = $this->paymongoSecretKey();

        if ($secretKey === '') {
            throw new \RuntimeException('PayMongo secret key is not configured.');
        }

        $response = Http::withBasicAuth($secretKey, '')
            ->acceptJson()
            ->get($this->paymongoBaseUrl().'/checkout_sessions/'.$checkoutSessionId);

        $payload = (array) $response->json();

        if (! $response->successful()) {
            throw new \RuntimeException($this->extractPaymongoErrorMessage($payload));
        }

        return (array) data_get($payload, 'data', []);
    }

    private function syncOnlineTransactionFromCheckout(Transaction $transaction, array $checkoutSession): void
    {
        $attributes = (array) data_get($checkoutSession, 'attributes', []);
        $checkoutStatus = strtolower((string) data_get($attributes, 'status', 'pending'));
        $paymentIntentId = (string) data_get($attributes, 'payment_intent.id', '');

        $payments = collect((array) data_get($attributes, 'payments', []));

        $paidPayment = $payments->first(function ($payment) {
            return strtolower((string) data_get($payment, 'attributes.status', '')) === 'paid';
        });

        $metadata = (array) ($transaction->metadata ?? []);
        $metadata['checkout_status'] = $checkoutStatus;
        $metadata['checkout_synced_at'] = now('Asia/Manila')->toIso8601String();

        if ($paidPayment !== null) {
            $paymentId = (string) data_get($paidPayment, 'id', '');
            $paymentIntentFromPayment = (string) data_get($paidPayment, 'attributes.payment_intent_id', '');
            $paidAmountRaw = (float) data_get($paidPayment, 'attributes.amount', 0);
            $paidAmount = $paidAmountRaw > 0
                ? round($paidAmountRaw / 100, 2)
                : round(abs((float) $transaction->amount), 2);

            $paidAtIso = $this->unixTimestampToIsoString(data_get($paidPayment, 'attributes.paid_at'));

            if ($paidAtIso) {
                $metadata['paid_at'] = $paidAtIso;
            }

            $metadata['paid_amount'] = number_format($paidAmount, 2, '.', '');
            $metadata['receipt_reference'] = (string) ($transaction->reference_id ?: "ONL-{$transaction->id}");

            $transaction->forceFill([
                'status' => 'success',
                'paymongo_payment_id' => $paymentId !== '' ? $paymentId : $transaction->paymongo_payment_id,
                'paymongo_payment_intent_id' => $paymentIntentFromPayment !== ''
                    ? $paymentIntentFromPayment
                    : ($paymentIntentId !== '' ? $paymentIntentId : $transaction->paymongo_payment_intent_id),
                'metadata' => $metadata,
            ])->save();

            return;
        }

        if ($checkoutStatus === 'expired' && ! in_array(strtolower((string) $transaction->status), ['success', 'paid'], true)) {
            $transaction->forceFill([
                'status' => 'expired',
                'paymongo_payment_intent_id' => $paymentIntentId !== ''
                    ? $paymentIntentId
                    : $transaction->paymongo_payment_intent_id,
                'metadata' => $metadata,
            ])->save();

            return;
        }

        $transaction->forceFill([
            'paymongo_payment_intent_id' => $paymentIntentId !== ''
                ? $paymentIntentId
                : $transaction->paymongo_payment_intent_id,
            'metadata' => $metadata,
        ])->save();
    }

    private function paymongoSecretKey(): string
    {
        return trim((string) config('services.paymongo.secret_key', ''));
    }

    private function paymongoBaseUrl(): string
    {
        return rtrim((string) config('services.paymongo.base_url', 'https://api.paymongo.com/v1'), '/');
    }

    private function extractPaymongoErrorMessage(array $payload): string
    {
        $detail = data_get($payload, 'errors.0.detail');

        if (is_string($detail) && trim($detail) !== '') {
            return trim($detail);
        }

        $code = data_get($payload, 'errors.0.code');

        if (is_string($code) && trim($code) !== '') {
            return 'PayMongo error: '.trim($code);
        }

        return 'Unable to process request with PayMongo.';
    }

    private function unixTimestampToIsoString(mixed $value): ?string
    {
        if (is_numeric($value)) {
            return now('Asia/Manila')
                ->setTimestamp((int) $value)
                ->toIso8601String();
        }

        return null;
    }

    private function transactionBelongsToStudent(Transaction $transaction, Student $student): bool
    {
        $metadata = (array) ($transaction->metadata ?? []);

        $studentId = data_get($metadata, 'student_id');

        if (is_numeric($studentId) && (int) $studentId === (int) $student->id) {
            return true;
        }

        $candidates = array_filter([
            data_get($metadata, 'student_id_number'),
            data_get($metadata, 'id_number'),
            data_get($metadata, 'student.id_number'),
            data_get($metadata, 'student_number'),
            data_get($metadata, 'email'),
            data_get($metadata, 'student_email'),
            data_get($metadata, 'student.email'),
        ], fn ($value) => $value !== null && $value !== '');

        foreach ($candidates as $candidate) {
            $value = strtolower(trim((string) $candidate));

            if ($value === strtolower(trim((string) $student->id_number))) {
                return true;
            }

            if ($student->email && $value === strtolower(trim((string) $student->email))) {
                return true;
            }
        }

        return false;
    }

    private function sendOnlineReceiptEmailIfNeeded(
        Transaction $transaction,
        Student $student,
        float $amountPaid,
        float $balanceLeft
    ): void {
        $metadata = (array) ($transaction->metadata ?? []);

        if (($metadata['receipt_email_sent_at'] ?? null) || ! $student->email) {
            return;
        }

        $paidAt = is_string($metadata['paid_at'] ?? null)
            ? (string) $metadata['paid_at']
            : null;

        if ($this->sendKioskReceiptEmail(
            student: $student,
            referenceNumber: (string) ($metadata['receipt_reference'] ?? $transaction->reference_id ?? "ONL-{$transaction->id}"),
            paymentMethod: 'Online Payment (QRPh)',
            amountPaid: $amountPaid,
            balanceLeft: $balanceLeft,
            paidAt: $paidAt,
            source: 'online'
        )) {
            $metadata['receipt_email_sent_at'] = now('Asia/Manila')->toIso8601String();

            $transaction->forceFill([
                'metadata' => $metadata,
            ])->save();
        }
    }

    private function sendKioskReceiptEmail(
        Student $student,
        string $referenceNumber,
        string $paymentMethod,
        float $amountPaid,
        float $balanceLeft,
        ?string $paidAt = null,
        string $source = 'smart_card'
    ): bool {
        if (! $student->email) {
            return false;
        }

        try {
            $student->notify(new KioskPaymentReceiptNotification(
                referenceNumber: $referenceNumber,
                paymentMethod: $paymentMethod,
                amountPaid: $amountPaid,
                balanceLeft: $balanceLeft,
                paidAt: $paidAt
            ));

            return true;
        } catch (\Throwable $exception) {
            Log::warning('Failed to send kiosk payment receipt email.', [
                'source' => $source,
                'student_id' => $student->id,
                'student_id_number' => $student->id_number,
                'student_email' => $student->email,
                'reference_number' => $referenceNumber,
                'message' => $exception->getMessage(),
            ]);

            return false;
        }
    }

    private function resolvePostedPayments(Collection $rows): Collection
    {
        return $rows
            ->filter(function (array $row) {
                if (($row['amount'] ?? 0) >= 0) {
                    return false;
                }

                $status = strtolower((string) ($row['status'] ?? ''));

                return in_array($status, ['success', 'succeeded', 'paid', 'completed'], true);
            })
            ->sortBy('created_at')
            ->values();
    }

    private function extractFirstNumeric(array $payload, array $keys): ?float
    {
        foreach ($keys as $key) {
            $value = data_get($payload, $key);

            $parsed = $this->parseNumericValue($value);
            if ($parsed !== null) {
                return $parsed;
            }
        }

        return null;
    }

    private function parseNumericValue(mixed $value): ?float
    {
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }

        if (!is_string($value)) {
            return null;
        }

        $normalized = preg_replace('/[^0-9.-]/', '', $value);

        if ($normalized === null || $normalized === '' || !is_numeric($normalized)) {
            return null;
        }

        return (float) $normalized;
    }
}
