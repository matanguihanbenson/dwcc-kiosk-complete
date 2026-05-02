<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\College;
use App\Models\EducationLevel;
use App\Models\EducationLevelOption;
use App\Models\Program;
use App\Models\SmartCardTransaction;
use App\Models\Student;
use App\Models\StudentAssessment;
use App\Models\Transaction;
use App\Models\User;
use App\Notifications\SmartCardLoadedNotification;
use App\Support\SystemAuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SystemManagementController extends Controller
{
    public function smartCardManagement(Request $request): Response
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $filters = [
            'search' => (string) $request->string('search'),
            'status' => (string) $request->string('status'),
        ];

        $smartCardsQuery = Student::query()
            ->whereNotNull('rfid_number')
            ->where('rfid_number', '!=', '')
            ->latest('id');

        if ($filters['search'] !== '') {
            $search = $filters['search'];
            $smartCardsQuery->where(function ($query) use ($search) {
                $query
                    ->where('id_number', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('rfid_number', 'like', "%{$search}%")
                    ->orWhere('firstname', 'like', "%{$search}%")
                    ->orWhere('middlename', 'like', "%{$search}%")
                    ->orWhere('lastname', 'like', "%{$search}%")
                    ->orWhere('suffix', 'like', "%{$search}%");
            });
        }

        if ($filters['status'] === 'active') {
            $smartCardsQuery->where(function ($query) {
                $query
                    ->whereNull('smart_card_status')
                    ->orWhere('smart_card_status', '')
                    ->orWhere('smart_card_status', 'active');
            });
        }

        if (in_array($filters['status'], ['blocked', 'lost', 'deactivated'], true)) {
            $smartCardsQuery->where('smart_card_status', $filters['status']);
        }

        $students = $smartCardsQuery->get();

        $transactionsByStudent = SmartCardTransaction::query()
            ->whereIn('student_id', $students->pluck('id'))
            ->orderByDesc('created_at')
            ->get()
            ->groupBy('student_id');

        $smartCards = $students
            ->map(function (Student $student) use ($transactionsByStudent) {
                $studentTransactions = $transactionsByStudent->get($student->id, collect());

                $balance = $studentTransactions->reduce(function (float $carry, SmartCardTransaction $transaction): float {
                    $amount = (float) $transaction->amount;

                    if ($transaction->category === 'payment') {
                        return $carry - $amount;
                    }

                    return $carry + $amount;
                }, 0.0);

                $latestTransactions = $studentTransactions
                    ->take(3)
                    ->map(function (SmartCardTransaction $transaction) {
                        return [
                            'id' => $transaction->id,
                            'reference_number' => $transaction->reference_number,
                            'category' => (string) $transaction->category,
                            'amount' => (float) $transaction->amount,
                            'created_at' => optional($transaction->created_at)?->toIso8601String(),
                        ];
                    })
                    ->values();

                return [
                    'id' => $student->id,
                    'name' => $student->name,
                    'id_number' => $student->id_number,
                    'email' => $student->email,
                    'rfid_number' => $student->rfid_number,
                    'smart_card_status' => $student->smart_card_status ?: 'active',
                    'balance' => round($balance, 2),
                    'latest_transactions' => $latestTransactions,
                    'updated_at' => optional($student->updated_at)?->toIso8601String(),
                ];
            });

        return Inertia::render('Portals/System/Smart Card/Management', [
            'filters' => $filters,
            'smartCards' => $smartCards,
        ]);
    }

    public function updateSmartCardStatus(Request $request, Student $student): RedirectResponse
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        if (! $student->rfid_number) {
            return back()->with('error', 'This student does not have a registered smart card.');
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['active', 'blocked', 'lost', 'deactivated'])],
        ]);

        $beforeStatus = (string) ($student->smart_card_status ?: 'active');
        $nextStatus = $validated['status'];

        if ($beforeStatus === $nextStatus) {
            return back()->with('success', 'Smart card status is already up to date.');
        }

        $student->forceFill([
            'smart_card_status' => $nextStatus,
        ])->save();

        SystemAuditLogger::record(
            $request,
            $cashier,
            'SMART_CARD_STATUS_UPDATED',
            'Updated a smart card status.',
            'Student',
            $student->id,
            [
                'student_id_number' => $student->id_number,
                'rfid_number' => $student->rfid_number,
                'before_status' => $beforeStatus,
                'after_status' => $nextStatus,
            ]
        );

        return back()->with('success', 'Smart card status updated successfully.');
    }

    public function smartCardLoading(Request $request): Response
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $recentTransactions = SmartCardTransaction::query()
            ->where('cashier_user_id', $cashier->id)
            ->with('cashier')
            ->latest('created_at')
            ->limit(6)
            ->get()
            ->map(function (SmartCardTransaction $transaction) {
                $storedCashierName = trim((string) ($transaction->cashier_name ?? ''));

                $cashierName = ($storedCashierName !== '' && $storedCashierName !== '-')
                    ? $storedCashierName
                    : (optional($transaction->cashier)->name ?: '-');

                $cashierRole = optional($transaction->cashier)->role ?: 'cashier';

                return [
                    'id' => $transaction->id,
                    'reference_number' => $transaction->reference_number,
                    'student_id_number' => $transaction->student_id_number,
                    'student_name' => $transaction->student_name,
                    'cashier_user_id' => $transaction->cashier_user_id,
                    'cashier_name' => $cashierName,
                    'cashier_role' => $cashierRole,
                    'amount' => (float) $transaction->amount,
                    'category' => (string) $transaction->category,
                    'created_at' => optional($transaction->created_at)?->toIso8601String(),
                ];
            });

        $initialStudentIdNumber = (string) $request->string('id_number');

        return Inertia::render('Portals/System/Smart Card/Loading', [
            'initialStudentIdNumber' => $initialStudentIdNumber,
            'recentTransactions' => $recentTransactions,
        ]);
    }

    public function smartCardTransactions(Request $request): Response
    {
        $currentUser = $request->user('web');
        $role = Str::lower(trim((string) ($currentUser?->role ?? '')));

        abort_unless($currentUser && in_array($role, ['cashier', 'finance'], true), 403);

        $isFinance = $role === 'finance';

        $search = trim((string) $request->string('search'));
        $legacyIdNumber = trim((string) $request->string('id_number'));

        if ($search === '' && $legacyIdNumber !== '') {
            $search = $legacyIdNumber;
        }

        $filters = [
            'search' => $search,
            'category' => (string) $request->string('category'),
            'date_from' => (string) $request->string('date_from'),
            'date_to' => (string) $request->string('date_to'),
        ];

        $smartCardTransactionsQuery = SmartCardTransaction::query()
            ->when(! $isFinance, fn ($query) => $query->where('cashier_user_id', $currentUser->id))
            ->with(['cashier', 'student'])
            ->latest('created_at');

        if (in_array($filters['category'], ['top_up', 'payment'], true)) {
            $smartCardTransactionsQuery->where('category', $filters['category']);
        }

        if ($filters['search'] !== '') {
            $search = $filters['search'];

            $smartCardTransactionsQuery->where(function ($query) use ($search) {
                $query
                    ->where('reference_number', 'like', "%{$search}%")
                    ->orWhere('student_id_number', 'like', "%{$search}%")
                    ->orWhere('student_name', 'like', "%{$search}%")
                    ->orWhere('cashier_name', 'like', "%{$search}%");
            });
        }

        if ($filters['date_from'] !== '') {
            $smartCardTransactionsQuery->whereDate('created_at', '>=', $filters['date_from']);
        }

        if ($filters['date_to'] !== '') {
            $smartCardTransactionsQuery->whereDate('created_at', '<=', $filters['date_to']);
        }

        $smartCardTransactions = $smartCardTransactionsQuery
            ->limit(300)
            ->get()
            ->map(function (SmartCardTransaction $transaction) {
                $storedCashierName = trim((string) ($transaction->cashier_name ?? ''));

                $cashierName = ($storedCashierName !== '' && $storedCashierName !== '-')
                    ? $storedCashierName
                    : (optional($transaction->cashier)->name ?: '-');

                $cashierIdNumber = trim((string) ($transaction->cashier_id_number ?? ''));
                $resolvedCashierIdNumber = $cashierIdNumber !== ''
                    ? $cashierIdNumber
                    : (string) (optional($transaction->cashier)->id_number ?? '-');

                $isPayment = $transaction->category === 'payment';
                $amount = (float) $transaction->amount;

                return [
                    'id' => "smart-card-{$transaction->id}",
                    'source' => 'smart_card',
                    'source_label' => $isPayment
                        ? 'Kiosk Smart Card Payment'
                        : 'Cashier Smart Card Loading',
                    'reference_number' => $transaction->reference_number,
                    'student_id_number' => $transaction->student_id_number,
                    'student_name' => $transaction->student_name,
                    'student_email' => (string) (optional($transaction->student)->email ?? ''),
                    'cashier_user_id' => $transaction->cashier_user_id,
                    'cashier_name' => $cashierName,
                    'cashier_role' => (string) (optional($transaction->cashier)->role ?? 'cashier'),
                    'cashier_id_number' => $resolvedCashierIdNumber,
                    'amount' => $amount,
                    'paid_amount' => $isPayment ? $amount : null,
                    'outstanding_before' => null,
                    'outstanding_after' => null,
                    'category' => (string) $transaction->category,
                    'transaction_label' => $isPayment ? 'Payment' : 'Top-up',
                    'payment_method' => $isPayment ? 'Smart Card' : 'Cashier Loading',
                    'status' => 'Success',
                    'checkout_status' => null,
                    'paymongo_checkout_session_id' => '',
                    'paymongo_payment_intent_id' => '',
                    'paymongo_payment_id' => '',
                    'created_at' => optional($transaction->created_at)?->toIso8601String(),
                    'paid_at' => null,
                ];
            });

        $onlineTransactions = collect();

        if ($filters['category'] !== 'top_up') {
            $onlineTransactionsQuery = Transaction::query()
                ->where('type', 'kiosk_online_payment')
                ->when(! $isFinance, fn ($query) => $query->where('user_id', $currentUser->id))
                ->with('user')
                ->latest('created_at');

            if ($filters['date_from'] !== '') {
                $onlineTransactionsQuery->whereDate('created_at', '>=', $filters['date_from']);
            }

            if ($filters['date_to'] !== '') {
                $onlineTransactionsQuery->whereDate('created_at', '<=', $filters['date_to']);
            }

            $onlineTransactions = $onlineTransactionsQuery
                ->limit(300)
                ->get()
                ->map(function (Transaction $transaction) {
                    $metadata = (array) ($transaction->metadata ?? []);
                    $transactionStatus = strtolower((string) ($transaction->status ?? 'pending'));

                    $requestedAmount = (float) $transaction->amount;

                    $paidAmountRaw = data_get($metadata, 'paid_amount');
                    $paidAmount = is_numeric($paidAmountRaw)
                        ? (float) $paidAmountRaw
                        : null;

                    if ($paidAmount === null && in_array($transactionStatus, ['success', 'paid', 'completed'], true)) {
                        $paidAmount = $requestedAmount;
                    }

                    $outstandingBeforeRaw = data_get($metadata, 'outstanding_before');
                    $outstandingBefore = is_numeric($outstandingBeforeRaw)
                        ? (float) $outstandingBeforeRaw
                        : null;

                    $outstandingAfter = null;

                    if ($outstandingBefore !== null && $paidAmount !== null) {
                        $outstandingAfter = max(0, round($outstandingBefore - $paidAmount, 2));
                    }

                    $processedBy = $transaction->user;

                    return [
                        'id' => "online-{$transaction->id}",
                        'source' => 'online',
                        'source_label' => 'PayMongo Checkout (QRPh)',
                        'reference_number' => (string) ($transaction->reference_id ?: "ONL-{$transaction->id}"),
                        'student_id_number' => (string) data_get($metadata, 'student_id_number', '-'),
                        'student_name' => (string) data_get($metadata, 'student_name', '-'),
                        'student_email' => (string) data_get($metadata, 'student_email', ''),
                        'cashier_user_id' => $transaction->user_id,
                        'cashier_name' => (string) ($processedBy?->name ?: '-'),
                        'cashier_role' => (string) ($processedBy?->role ?: 'cashier'),
                        'cashier_id_number' => (string) ($processedBy?->id_number ?? '-'),
                        'amount' => $requestedAmount,
                        'paid_amount' => $paidAmount,
                        'outstanding_before' => $outstandingBefore,
                        'outstanding_after' => $outstandingAfter,
                        'category' => 'payment',
                        'transaction_label' => 'Payment',
                        'payment_method' => (string) data_get($metadata, 'payment_method', 'Online Payment (QRPh)'),
                        'status' => Str::headline($transactionStatus),
                        'checkout_status' => Str::headline((string) data_get($metadata, 'checkout_status', 'pending')),
                        'paymongo_checkout_session_id' => (string) ($transaction->paymongo_checkout_session_id ?? ''),
                        'paymongo_payment_intent_id' => (string) ($transaction->paymongo_payment_intent_id ?? ''),
                        'paymongo_payment_id' => (string) ($transaction->paymongo_payment_id ?? ''),
                        'created_at' => optional($transaction->created_at)?->toIso8601String(),
                        'paid_at' => (string) data_get($metadata, 'paid_at', ''),
                    ];
                })
                ->values();

            if ($filters['search'] !== '') {
                $needle = Str::lower($filters['search']);

                $onlineTransactions = $onlineTransactions
                    ->filter(function (array $transaction) use ($needle) {
                        $haystack = Str::lower(implode(' ', array_filter([
                            $transaction['reference_number'] ?? null,
                            $transaction['student_id_number'] ?? null,
                            $transaction['student_name'] ?? null,
                            $transaction['student_email'] ?? null,
                            $transaction['cashier_name'] ?? null,
                            $transaction['payment_method'] ?? null,
                            $transaction['status'] ?? null,
                            $transaction['paymongo_checkout_session_id'] ?? null,
                            $transaction['paymongo_payment_intent_id'] ?? null,
                            $transaction['paymongo_payment_id'] ?? null,
                        ])));

                        return str_contains($haystack, $needle);
                    })
                    ->values();
            }
        }

        $transactions = $smartCardTransactions
            ->concat($onlineTransactions)
            ->sortByDesc('created_at')
            ->take(100)
            ->values();

        return Inertia::render('Portals/System/Smart Card/Transactions', [
            'filters' => $filters,
            'transactions' => $transactions,
        ]);
    }

    public function assessment(Request $request): Response
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $feeTypeOptions = $this->assessmentFeeTypeOptions();

        $filters = [
            'search' => trim((string) $request->string('search')),
            'fee_type' => (string) $request->string('fee_type'),
        ];

        $assessmentsQuery = StudentAssessment::query()
            ->with(['student', 'cashier'])
            ->latest('created_at');

        if ($filters['fee_type'] !== '' && array_key_exists($filters['fee_type'], $feeTypeOptions)) {
            $assessmentsQuery->where('fee_type', $filters['fee_type']);
        }

        if ($filters['search'] !== '') {
            $search = $filters['search'];

            $assessmentsQuery->where(function ($query) use ($search) {
                $query
                    ->where('fee_type', 'like', "%{$search}%")
                    ->orWhere('school_year', 'like', "%{$search}%")
                    ->orWhere('term', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('student', function ($studentQuery) use ($search) {
                        $studentQuery
                            ->where('id_number', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('firstname', 'like', "%{$search}%")
                            ->orWhere('middlename', 'like', "%{$search}%")
                            ->orWhere('lastname', 'like', "%{$search}%")
                            ->orWhere('suffix', 'like', "%{$search}%")
                            ->orWhereRaw("TRIM(CONCAT(firstname, ' ', IFNULL(middlename, ''), ' ', lastname, ' ', IFNULL(suffix, ''))) LIKE ?", ["%{$search}%"]);
                    });
            });
        }

        $assessments = $assessmentsQuery
            ->limit(300)
            ->get()
            ->map(function (StudentAssessment $assessment) use ($feeTypeOptions) {
                return [
                    'id' => $assessment->id,
                    'student_name' => optional($assessment->student)->name ?: '-',
                    'student_id_number' => optional($assessment->student)->id_number ?: '-',
                    'fee_type' => $assessment->fee_type,
                    'fee_type_label' => $feeTypeOptions[$assessment->fee_type] ?? Str::headline(str_replace('_', ' ', $assessment->fee_type)),
                    'amount' => (float) $assessment->amount,
                    'school_year' => $assessment->school_year,
                    'term' => $assessment->term,
                    'description' => $assessment->description,
                    'cashier_name' => optional($assessment->cashier)->name ?: '-',
                    'created_at' => optional($assessment->created_at)?->toIso8601String(),
                ];
            })
            ->values();

        return Inertia::render('Portals/System/Assessment', [
            'filters' => $filters,
            'feeTypeOptions' => collect($feeTypeOptions)
                ->map(fn (string $label, string $value) => [
                    'value' => $value,
                    'label' => $label,
                ])
                ->values(),
            'assessments' => $assessments,
        ]);
    }

    public function storeAssessment(Request $request): RedirectResponse
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $feeTypeOptions = $this->assessmentFeeTypeOptions();

        $validated = $request->validate([
            'student_id_number' => ['required', 'string', 'max:255'],
            'fee_type' => ['required', Rule::in(array_keys($feeTypeOptions))],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'school_year' => ['nullable', 'string', 'max:100'],
            'term' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $student = Student::query()
            ->where('id_number', $validated['student_id_number'])
            ->first();

        if (! $student) {
            return back()
                ->withInput()
                ->withErrors([
                    'student_id_number' => 'Student ID number not found.',
                ]);
        }

        $assessment = StudentAssessment::query()->create([
            'student_id' => $student->id,
            'cashier_user_id' => $cashier->id,
            'fee_type' => $validated['fee_type'],
            'amount' => $validated['amount'],
            'school_year' => $validated['school_year'] ?? null,
            'term' => $validated['term'] ?? null,
            'year_level_snapshot' => $this->resolveStudentYearLevelLabel($student),
            'description' => $validated['description'] ?? null,
        ]);

        SystemAuditLogger::record(
            $request,
            $cashier,
            'STUDENT_ASSESSMENT_CREATED',
            'Created a student assessment fee entry.',
            'StudentAssessment',
            $assessment->id,
            [
                'student_id' => $student->id,
                'student_id_number' => $student->id_number,
                'student_name' => $student->name,
                'fee_type' => $assessment->fee_type,
                'fee_type_label' => $feeTypeOptions[$assessment->fee_type] ?? $assessment->fee_type,
                'amount' => (float) $assessment->amount,
                'school_year' => $assessment->school_year,
                'term' => $assessment->term,
                'year_level_snapshot' => $assessment->year_level_snapshot,
                'description' => $assessment->description,
            ]
        );

        return redirect()
            ->route('system.assessment')
            ->with('success', 'Assessment fee added successfully.');
    }

    public function studentLedgers(Request $request): Response
    {
        $currentUser = $request->user('web');

        abort_unless($currentUser && in_array($currentUser->role, ['cashier', 'finance'], true), 403);

        $filters = [
            'search' => trim((string) $request->string('search')),
            'status' => (string) $request->string('status'),
        ];

        $studentsQuery = Student::query()
            ->whereNull('archived_at')
            ->latest('id');

        if ($filters['search'] !== '') {
            $search = $filters['search'];

            $studentsQuery->where(function ($query) use ($search) {
                $query
                    ->where('id_number', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('rfid_number', 'like', "%{$search}%")
                    ->orWhere('firstname', 'like', "%{$search}%")
                    ->orWhere('middlename', 'like', "%{$search}%")
                    ->orWhere('lastname', 'like', "%{$search}%")
                    ->orWhere('suffix', 'like', "%{$search}%");
            });
        }

        if ($filters['status'] === 'active') {
            $studentsQuery->where('is_active', true);
        }

        if ($filters['status'] === 'inactive') {
            $studentsQuery->where('is_active', false);
        }

        $students = $studentsQuery
            ->limit(500)
            ->get()
            ->map(function (Student $student) {
                return [
                    'id' => $student->id,
                    'id_number' => $student->id_number,
                    'name' => $student->name,
                    'email' => $student->email,
                    'rfid_number' => $student->rfid_number,
                    'is_active' => (bool) $student->is_active,
                ];
            })
            ->values();

        return Inertia::render('Portals/System/Ledgers/Index', [
            'filters' => $filters,
            'students' => $students,
        ]);
    }

    public function showStudentLedger(Request $request, Student $student): Response
    {
        $currentUser = $request->user('web');

        abort_unless($currentUser && in_array($currentUser->role, ['cashier', 'finance'], true), 403);

        $student->loadMissing([
            'educationLevel:id,code,name',
            'college:id,name,code_name',
            'program:id,college_id,name,code_name',
            'yearLevelOption:id,name',
            'gradeLevelOption:id,name',
        ]);

        $financeSnapshot = $this->buildStudentFinanceSnapshot($student);

        return Inertia::render('Portals/System/Ledgers/View', [
            'student' => [
                'id' => $student->id,
                'name' => $student->name,
                'id_number' => $student->id_number,
                'email' => $student->email,
                'rfid_number' => $student->rfid_number,
                'education_level_name' => $student->educationLevel?->name,
                'college_name' => $student->college?->name,
                'program_name' => $student->program?->name,
                'year_level' => $this->resolveStudentYearLevelLabel($student),
                'is_active' => (bool) $student->is_active,
            ],
            'summary' => [
                'totalFees' => round((float) ($financeSnapshot['totalFees'] ?? 0), 2),
                'amountPaid' => round((float) ($financeSnapshot['amountPaid'] ?? 0), 2),
                'outstandingBalance' => round((float) ($financeSnapshot['outstandingBalance'] ?? 0), 2),
                'smartCardBalance' => round((float) ($financeSnapshot['smartCardBalance'] ?? 0), 2),
            ],
            'financialLedger' => $financeSnapshot['financialLedger'] ?? collect(),
        ]);
    }

    private function assessmentFeeTypeOptions(): array
    {
        return [
            'tuition_fee' => 'Tuition Fee',
            'miscellaneous_fee' => 'Miscellaneous Fee',
            'laboratory_fee' => 'Laboratory Fee',
            'other_fee' => 'Other Fee',
        ];
    }

    public function storeSmartCardLoading(Request $request): RedirectResponse
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $validated = $request->validate([
            'student_id_number' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:1'],
        ]);

        $student = Student::query()
            ->where('id_number', $validated['student_id_number'])
            ->first();

        if (! $student) {
            return back()
                ->withInput()
                ->withErrors([
                    'student_id_number' => 'Student ID number not found.',
                ]);
        }

        $referenceNumber = sprintf(
            'SCL-%s-%s',
            now('Asia/Manila')->format('YmdHis'),
            Str::upper(Str::random(6))
        );

        $smartCardTransaction = SmartCardTransaction::query()->create([
            'student_id' => $student->id,
            'cashier_user_id' => $cashier->id,
            'reference_number' => $referenceNumber,
            'amount' => $validated['amount'],
            'category' => 'top_up',
            'student_id_number' => $student->id_number,
            'student_name' => $student->name,
            'cashier_id_number' => (string) $cashier->id_number,
            'cashier_name' => $cashier->name,
        ]);

        $student->notify(new SmartCardLoadedNotification(
            (float) $smartCardTransaction->amount,
            (string) $smartCardTransaction->reference_number,
            (string) $cashier->name
        ));

        SystemAuditLogger::record(
            $request,
            $cashier,
            'SMART_CARD_LOADED',
            'Loaded a student smart card balance.',
            'SmartCardTransaction',
            $smartCardTransaction->id,
            [
                'reference_number' => $smartCardTransaction->reference_number,
                'student_id' => $student->id,
                'student_id_number' => $student->id_number,
                'student_name' => $student->name,
                'amount' => (float) $smartCardTransaction->amount,
                'category' => $smartCardTransaction->category,
            ]
        );

        return redirect()
            ->route('system.smart-card.loading')
            ->with('success', 'Smart card loaded successfully.');
    }

    public function lookupSmartCardStudent(Request $request): JsonResponse
    {
        $cashier = $request->user('web');

        abort_unless($cashier?->role === 'cashier', 403);

        $validated = $request->validate([
            'id_number' => ['required', 'string', 'max:255'],
        ]);

        $student = Student::query()
            ->where('id_number', $validated['id_number'])
            ->first();

        if (! $student) {
            return response()->json([
                'exists' => false,
            ]);
        }

        return response()->json([
            'exists' => true,
            'student' => [
                'id' => $student->id,
                'id_number' => $student->id_number,
                'name' => $student->name,
                'email' => $student->email,
                'rfid_number' => $student->rfid_number,
            ],
        ]);
    }

    public function updateOwnProfile(Request $request): RedirectResponse
    {
        $currentUser = $request->user('web');

        abort_unless($currentUser, 403);

        $validated = $request->validate([
            'firstname' => ['required', 'string', 'max:255'],
            'middlename' => ['nullable', 'string', 'max:255'],
            'lastname' => ['required', 'string', 'max:255'],
            'suffix' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($currentUser->id)],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $beforeData = [
            'firstname' => $currentUser->firstname,
            'middlename' => $currentUser->middlename,
            'lastname' => $currentUser->lastname,
            'suffix' => $currentUser->suffix,
            'email' => $currentUser->email,
        ];

        $payload = [
            'firstname' => $validated['firstname'],
            'middlename' => $validated['middlename'] ?? null,
            'lastname' => $validated['lastname'],
            'suffix' => $validated['suffix'] ?? null,
            'email' => $validated['email'],
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $currentUser->forceFill($payload)->save();

        $afterData = [
            'firstname' => $currentUser->firstname,
            'middlename' => $currentUser->middlename,
            'lastname' => $currentUser->lastname,
            'suffix' => $currentUser->suffix,
            'email' => $currentUser->email,
        ];

        SystemAuditLogger::record(
            $request,
            $currentUser,
            'SYSTEM_PROFILE_UPDATED',
            'Updated own profile information.',
            'User',
            $currentUser->id,
            [
                'before' => $beforeData,
                'after' => $afterData,
                'password_updated' => ! empty($validated['password']),
            ]
        );

        return back()->with('success', 'Profile updated successfully.');
    }

    public function auditLogs(Request $request): Response
    {
        $admin = $request->user('web');

        abort_unless($admin && in_array($admin->role, ['admin', 'cashier'], true), 403);

        $isCashier = $admin->role === 'cashier';

        $filters = [
            'search' => (string) $request->string('search'),
            'action' => (string) $request->string('action'),
            'per_page' => (int) $request->integer('per_page', 10),
            'date_from' => (string) $request->string('date_from'),
            'date_to' => (string) $request->string('date_to'),
        ];

        if (! in_array($filters['per_page'], [10, 25, 50, 100], true)) {
            $filters['per_page'] = 10;
        }

        $logsQuery = AuditLog::query()->latest('created_at');

        if ($isCashier) {
            $logsQuery->where('admin_user_id', $admin->id);
        }

        if ($filters['search'] !== '') {
            $search = $filters['search'];

            $targetUserIds = User::query()
                ->where('id_number', 'like', "%{$search}%")
                ->orWhere('firstname', 'like', "%{$search}%")
                ->orWhere('middlename', 'like', "%{$search}%")
                ->orWhere('lastname', 'like', "%{$search}%")
                ->orWhere('suffix', 'like', "%{$search}%")
                ->orWhereRaw("TRIM(CONCAT(firstname, ' ', IFNULL(middlename, ''), ' ', lastname, ' ', IFNULL(suffix, ''))) LIKE ?", ["%{$search}%"])
                ->pluck('id');

            $targetStudentIds = Student::query()
                ->where('id_number', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('firstname', 'like', "%{$search}%")
                ->orWhere('middlename', 'like', "%{$search}%")
                ->orWhere('lastname', 'like', "%{$search}%")
                ->orWhere('suffix', 'like', "%{$search}%")
                ->orWhereRaw("TRIM(CONCAT(firstname, ' ', IFNULL(middlename, ''), ' ', lastname, ' ', IFNULL(suffix, ''))) LIKE ?", ["%{$search}%"])
                ->pluck('id');

            $logsQuery->where(function ($query) use ($search, $targetUserIds, $targetStudentIds) {
                $query
                    ->where('action', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%")
                    ->orWhere('admin_name', 'like', "%{$search}%")
                    ->orWhere('admin_role', 'like', "%{$search}%");

                if ($targetUserIds->isNotEmpty()) {
                    $query->orWhereIn('admin_user_id', $targetUserIds);
                }

                if ($targetUserIds->isNotEmpty()) {
                    $query->orWhere(function ($subQuery) use ($targetUserIds) {
                        $subQuery
                            ->where('target_type', 'User')
                            ->whereIn('target_id', $targetUserIds);
                    });
                }

                if ($targetStudentIds->isNotEmpty()) {
                    $query->orWhere(function ($subQuery) use ($targetStudentIds) {
                        $subQuery
                            ->where('target_type', 'Student')
                            ->whereIn('target_id', $targetStudentIds);
                    });
                }
            });
        }

        if ($filters['action'] !== '') {
            $logsQuery->where('action', $filters['action']);
        }

        if ($filters['date_from'] !== '') {
            $logsQuery->whereDate('created_at', '>=', $filters['date_from']);
        }

        if ($filters['date_to'] !== '') {
            $logsQuery->whereDate('created_at', '<=', $filters['date_to']);
        }

        $logsPaginator = $logsQuery
            ->paginate($filters['per_page'])
            ->withQueryString();

        $logsCollection = collect($logsPaginator->items());

        $targetUserIds = $logsCollection
            ->where('target_type', 'User')
            ->pluck('target_id')
            ->filter()
            ->unique()
            ->values();

        $targetUsers = User::query()
            ->whereIn('id', $targetUserIds)
            ->get()
            ->keyBy('id');

        $targetStudentIds = $logsCollection
            ->where('target_type', 'Student')
            ->pluck('target_id')
            ->filter()
            ->unique()
            ->values();

        $targetStudents = Student::query()
            ->whereIn('id', $targetStudentIds)
            ->get()
            ->keyBy('id');

        $targetSmartCardTransactionIds = $logsCollection
            ->where('target_type', 'SmartCardTransaction')
            ->pluck('target_id')
            ->filter()
            ->unique()
            ->values();

        $targetSmartCardTransactions = SmartCardTransaction::query()
            ->whereIn('id', $targetSmartCardTransactionIds)
            ->get()
            ->keyBy('id');

        $logs = $logsCollection
            ->map(function (AuditLog $log) use ($targetUsers, $targetStudents, $targetSmartCardTransactions) {
                $targetDisplay = '-';
                $targetName = '-';
                $targetSubtext = null;

                if ($log->target_type === 'User' && $log->target_id) {
                    $targetUser = $targetUsers->get($log->target_id);

                    if ($targetUser) {
                        $targetName = $targetUser->name;
                        $targetSubtext = $targetUser->id_number;
                        $targetDisplay = $targetSubtext
                            ? "{$targetName} ({$targetSubtext})"
                            : $targetName;
                    } else {
                        $targetName = "User #{$log->target_id}";
                        $targetDisplay = $targetName;
                    }
                } elseif ($log->target_type === 'Student' && $log->target_id) {
                    $targetStudent = $targetStudents->get($log->target_id);

                    if ($targetStudent) {
                        $targetName = $targetStudent->name;
                        $targetSubtext = $targetStudent->id_number;
                        $targetDisplay = $targetSubtext
                            ? "{$targetName} ({$targetSubtext})"
                            : $targetName;
                    } else {
                        $targetName = "Student #{$log->target_id}";
                        $targetDisplay = $targetName;
                    }
                } elseif ($log->target_type === 'SmartCardTransaction' && $log->target_id) {
                    $targetTransaction = $targetSmartCardTransactions->get($log->target_id);
                    $referenceNumber = $targetTransaction?->reference_number
                        ?: data_get($log->metadata, 'reference_number');

                    if ($referenceNumber) {
                        $targetName = $referenceNumber;
                        $targetSubtext = data_get($log->metadata, 'student_id_number');
                        $targetDisplay = $targetSubtext
                            ? "{$targetName} ({$targetSubtext})"
                            : $targetName;
                    } else {
                        $targetName = "SmartCardTransaction #{$log->target_id}";
                        $targetDisplay = $targetName;
                    }
                } elseif ($log->target_type) {
                    $targetName = "{$log->target_type} #".($log->target_id ?? '-');
                    $targetDisplay = $targetName;
                }

                return [
                'id' => $log->id,
                'admin_name' => $log->admin_name,
                'admin_role' => $log->admin_role,
                'action' => $log->action,
                'description' => $log->description,
                'target_type' => $log->target_type,
                'target_id' => $log->target_id,
                'target_display' => $targetDisplay,
                'target_name' => $targetName,
                'target_subtext' => $targetSubtext,
                'metadata' => $log->metadata,
                'ip_address' => $log->ip_address,
                'created_at' => optional($log->created_at)?->timezone('Asia/Manila')->toIso8601String(),
                ];
            });

        $logsPaginator->setCollection($logs);

        $actionOptionsQuery = AuditLog::query();

        if ($isCashier) {
            $actionOptionsQuery->where('admin_user_id', $admin->id);
        }

        $actionOptions = $actionOptionsQuery
            ->select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action')
            ->values();

        return Inertia::render('Portals/System/AuditLogs', [
            'filters' => $filters,
            'logs' => $logsPaginator,
            'actionOptions' => $actionOptions,
        ]);
    }

    public function students(Request $request): Response
    {
        $currentUser = $request->user('web');

        abort_unless($currentUser?->role === 'admin', 403);

        $filters = [
            'search' => (string) $request->string('search'),
            'status' => (string) $request->string('status'),
            'rfid_binding' => (string) $request->string('rfid_binding'),
        ];

        $studentsQuery = Student::query()
            ->whereNull('archived_at')
            ->latest('id');

        if ($filters['search'] !== '') {
            $search = $filters['search'];
            $studentsQuery->where(function ($query) use ($search) {
                $query
                    ->where('id_number', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('rfid_number', 'like', "%{$search}%")
                    ->orWhere('firstname', 'like', "%{$search}%")
                    ->orWhere('middlename', 'like', "%{$search}%")
                    ->orWhere('lastname', 'like', "%{$search}%")
                    ->orWhere('suffix', 'like', "%{$search}%");
            });
        }

        if ($filters['status'] === 'active') {
            $studentsQuery->where('is_active', true);
        }

        if ($filters['status'] === 'inactive') {
            $studentsQuery->where('is_active', false);
        }

        if ($filters['rfid_binding'] === 'unbound') {
            $studentsQuery->where(function ($query) {
                $query
                    ->whereNull('rfid_number')
                    ->orWhereRaw("TRIM(rfid_number) = ''");
            });
        }

        if ($filters['rfid_binding'] === 'bound') {
            $studentsQuery
                ->whereNotNull('rfid_number')
                ->whereRaw("TRIM(rfid_number) != ''");
        }

        $students = $studentsQuery->get()->map(function (Student $student) {
            return [
                'id' => $student->id,
                'id_number' => $student->id_number,
                'email' => $student->email,
                'rfid_number' => $student->rfid_number,
                'name' => $student->name,
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];
        });

        $archivedStudents = Student::query()
            ->whereNotNull('archived_at')
            ->latest('archived_at')
            ->get()
            ->map(function (Student $student) {
                return [
                    'id' => $student->id,
                    'id_number' => $student->id_number,
                    'email' => $student->email,
                    'rfid_number' => $student->rfid_number,
                    'name' => $student->name,
                    'archived_at' => optional($student->archived_at)?->toDateTimeString(),
                ];
            });

        return Inertia::render('Portals/System/Management/Students', [
            'filters' => $filters,
            'students' => $students,
            'archivedStudents' => $archivedStudents,
        ]);
    }

    public function createStudent(Request $request): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        return Inertia::render('Portals/System/Management/StudentsCreate', [
            'educationConfig' => $this->studentEducationConfig(),
        ]);
    }

    public function collegeManagement(Request $request): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $colleges = College::query()
            ->orderBy('name')
            ->get()
            ->map(fn (College $college) => [
                'id' => $college->id,
                'name' => $college->name,
                'code_name' => $college->code_name,
                'is_active' => (bool) $college->is_active,
            ])
            ->values();

        $programs = Program::query()
            ->with('college:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (Program $program) => [
                'id' => $program->id,
                'college_id' => $program->college_id,
                'college_name' => $program->college?->name,
                'name' => $program->name,
                'code_name' => $program->code_name,
                'is_active' => (bool) $program->is_active,
            ])
            ->values();

        $collegeEducationLevelId = $this->collegeEducationLevelId();

        $yearLevels = collect();

        if ($collegeEducationLevelId) {
            $yearLevels = EducationLevelOption::query()
                ->where('education_level_id', $collegeEducationLevelId)
                ->where('option_type', 'year_level')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (EducationLevelOption $option) => [
                    'id' => $option->id,
                    'name' => $option->name,
                    'is_active' => (bool) $option->is_active,
                    'sort_order' => (int) $option->sort_order,
                ])
                ->values();
        }

        return Inertia::render('Portals/System/Management/CollegeManagement', [
            'colleges' => $colleges,
            'programs' => $programs,
            'yearLevels' => $yearLevels,
        ]);
    }

    public function storeCollege(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:colleges,name'],
            'code_name' => ['nullable', 'string', 'max:50', 'unique:colleges,code_name'],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        $college = College::create([
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
            'is_active' => true,
        ]);

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_CREATED',
            'Created a school/college record.',
            'College',
            $college->id,
            [
                'name' => $college->name,
                'code_name' => $college->code_name,
                'is_active' => (bool) $college->is_active,
            ]
        );

        return back()->with('success', 'School/College created successfully.');
    }

    public function updateCollege(Request $request, College $college): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('colleges', 'name')->ignore($college->id)],
            'code_name' => ['nullable', 'string', 'max:50', Rule::unique('colleges', 'code_name')->ignore($college->id)],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        $beforeData = [
            'name' => $college->name,
            'code_name' => $college->code_name,
            'is_active' => (bool) $college->is_active,
        ];

        $college->forceFill([
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
        ])->save();

        $afterData = [
            'name' => $college->name,
            'code_name' => $college->code_name,
            'is_active' => (bool) $college->is_active,
        ];

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_UPDATED',
            'Updated a school/college record.',
            'College',
            $college->id,
            [
                'before' => $beforeData,
                'after' => $afterData,
            ]
        );

        return back()->with('success', 'School/College updated successfully.');
    }

    public function activateCollege(Request $request, College $college): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($college->is_active) {
            return back()->with('error', 'School/College is already active.');
        }

        $beforeData = [
            'name' => $college->name,
            'code_name' => $college->code_name,
            'is_active' => (bool) $college->is_active,
        ];

        $college->forceFill(['is_active' => true])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_ACTIVATED',
            'Activated a school/college record.',
            'College',
            $college->id,
            [
                'before' => $beforeData,
                'after' => [
                    'name' => $college->name,
                    'code_name' => $college->code_name,
                    'is_active' => (bool) $college->is_active,
                ],
            ]
        );

        return back()->with('success', 'School/College activated successfully.');
    }

    public function deactivateCollege(Request $request, College $college): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if (! $college->is_active) {
            return back()->with('error', 'School/College is already deactivated.');
        }

        $beforeData = [
            'name' => $college->name,
            'code_name' => $college->code_name,
            'is_active' => (bool) $college->is_active,
        ];

        $college->forceFill(['is_active' => false])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_DEACTIVATED',
            'Deactivated a school/college record.',
            'College',
            $college->id,
            [
                'before' => $beforeData,
                'after' => [
                    'name' => $college->name,
                    'code_name' => $college->code_name,
                    'is_active' => (bool) $college->is_active,
                ],
            ]
        );

        return back()->with('success', 'School/College deactivated successfully.');
    }

    public function storeProgram(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'college_id' => ['required', 'integer', 'exists:colleges,id'],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('programs', 'name')->where(fn ($query) => $query->where('college_id', $request->integer('college_id'))),
            ],
            'code_name' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('programs', 'code_name')->where(fn ($query) => $query->where('college_id', $request->integer('college_id'))),
            ],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        $program = Program::create([
            'college_id' => $validated['college_id'],
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
            'is_active' => true,
        ]);

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'PROGRAM_CREATED',
            'Created a program record.',
            'Program',
            $program->id,
            [
                'college_id' => $program->college_id,
                'name' => $program->name,
                'code_name' => $program->code_name,
                'is_active' => (bool) $program->is_active,
            ]
        );

        return back()->with('success', 'Program created successfully.');
    }

    public function updateProgram(Request $request, Program $program): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'college_id' => ['required', 'integer', 'exists:colleges,id'],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('programs', 'name')
                    ->where(fn ($query) => $query->where('college_id', $request->integer('college_id')))
                    ->ignore($program->id),
            ],
            'code_name' => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('programs', 'code_name')
                    ->where(fn ($query) => $query->where('college_id', $request->integer('college_id')))
                    ->ignore($program->id),
            ],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        $beforeData = [
            'college_id' => $program->college_id,
            'name' => $program->name,
            'code_name' => $program->code_name,
            'is_active' => (bool) $program->is_active,
        ];

        $program->forceFill([
            'college_id' => $validated['college_id'],
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'PROGRAM_UPDATED',
            'Updated a program record.',
            'Program',
            $program->id,
            [
                'before' => $beforeData,
                'after' => [
                    'college_id' => $program->college_id,
                    'name' => $program->name,
                    'code_name' => $program->code_name,
                    'is_active' => (bool) $program->is_active,
                ],
            ]
        );

        return back()->with('success', 'Program updated successfully.');
    }

    public function activateProgram(Request $request, Program $program): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($program->is_active) {
            return back()->with('error', 'Program is already active.');
        }

        $beforeData = [
            'college_id' => $program->college_id,
            'name' => $program->name,
            'code_name' => $program->code_name,
            'is_active' => (bool) $program->is_active,
        ];

        $program->forceFill(['is_active' => true])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'PROGRAM_ACTIVATED',
            'Activated a program record.',
            'Program',
            $program->id,
            [
                'before' => $beforeData,
                'after' => [
                    'college_id' => $program->college_id,
                    'name' => $program->name,
                    'code_name' => $program->code_name,
                    'is_active' => (bool) $program->is_active,
                ],
            ]
        );

        return back()->with('success', 'Program activated successfully.');
    }

    public function deactivateProgram(Request $request, Program $program): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if (! $program->is_active) {
            return back()->with('error', 'Program is already deactivated.');
        }

        $beforeData = [
            'college_id' => $program->college_id,
            'name' => $program->name,
            'code_name' => $program->code_name,
            'is_active' => (bool) $program->is_active,
        ];

        $program->forceFill(['is_active' => false])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'PROGRAM_DEACTIVATED',
            'Deactivated a program record.',
            'Program',
            $program->id,
            [
                'before' => $beforeData,
                'after' => [
                    'college_id' => $program->college_id,
                    'name' => $program->name,
                    'code_name' => $program->code_name,
                    'is_active' => (bool) $program->is_active,
                ],
            ]
        );

        return back()->with('success', 'Program deactivated successfully.');
    }

    public function storeCollegeYearLevel(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $collegeEducationLevelId = $this->collegeEducationLevelId();

        if (! $collegeEducationLevelId) {
            return back()->with('error', 'College education level is not configured.');
        }

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('education_level_options', 'name')->where(fn ($query) => $query
                    ->where('education_level_id', $collegeEducationLevelId)
                    ->where('option_type', 'year_level')
                    ->whereNull('grade_level_option_id')
                    ->whereNull('strand_option_id')),
            ],
        ]);

        $sortOrder = (int) EducationLevelOption::query()
            ->where('education_level_id', $collegeEducationLevelId)
            ->where('option_type', 'year_level')
            ->max('sort_order') + 1;

        $yearLevel = EducationLevelOption::query()->create([
            'education_level_id' => $collegeEducationLevelId,
            'option_type' => 'year_level',
            'name' => $validated['name'],
            'code_name' => null,
            'grade_level_option_id' => null,
            'strand_option_id' => null,
            'is_active' => true,
            'sort_order' => $sortOrder,
        ]);

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_YEAR_LEVEL_CREATED',
            'Created a college year level option.',
            'EducationLevelOption',
            $yearLevel->id,
            [
                'education_level_id' => $yearLevel->education_level_id,
                'option_type' => $yearLevel->option_type,
                'name' => $yearLevel->name,
                'is_active' => (bool) $yearLevel->is_active,
                'sort_order' => (int) $yearLevel->sort_order,
            ]
        );

        return back()->with('success', 'College year level created successfully.');
    }

    public function updateCollegeYearLevel(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);
        $this->abortUnlessCollegeYearLevelOption($option);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('education_level_options', 'name')->where(fn ($query) => $query
                    ->where('education_level_id', $option->education_level_id)
                    ->where('option_type', 'year_level')
                    ->whereNull('grade_level_option_id')
                    ->whereNull('strand_option_id'))
                    ->ignore($option->id),
            ],
        ]);

        $beforeData = [
            'name' => $option->name,
            'is_active' => (bool) $option->is_active,
            'sort_order' => (int) $option->sort_order,
        ];

        $option->forceFill([
            'name' => $validated['name'],
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_YEAR_LEVEL_UPDATED',
            'Updated a college year level option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'name' => $option->name,
                    'is_active' => (bool) $option->is_active,
                    'sort_order' => (int) $option->sort_order,
                ],
            ]
        );

        return back()->with('success', 'College year level updated successfully.');
    }

    public function activateCollegeYearLevel(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);
        $this->abortUnlessCollegeYearLevelOption($option);

        if ($option->is_active) {
            return back()->with('error', 'College year level is already active.');
        }

        $beforeData = [
            'name' => $option->name,
            'is_active' => (bool) $option->is_active,
        ];

        $option->forceFill([
            'is_active' => true,
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_YEAR_LEVEL_ACTIVATED',
            'Activated a college year level option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'name' => $option->name,
                    'is_active' => (bool) $option->is_active,
                ],
            ]
        );

        return back()->with('success', 'College year level activated successfully.');
    }

    public function deactivateCollegeYearLevel(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);
        $this->abortUnlessCollegeYearLevelOption($option);

        if (! $option->is_active) {
            return back()->with('error', 'College year level is already deactivated.');
        }

        $beforeData = [
            'name' => $option->name,
            'is_active' => (bool) $option->is_active,
        ];

        $option->forceFill([
            'is_active' => false,
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'COLLEGE_YEAR_LEVEL_DEACTIVATED',
            'Deactivated a college year level option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'name' => $option->name,
                    'is_active' => (bool) $option->is_active,
                ],
            ]
        );

        return back()->with('success', 'College year level deactivated successfully.');
    }

    public function basicEducationManagement(Request $request): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $levels = EducationLevel::query()
            ->whereIn('code', ['elementary', 'junior_high', 'senior_high'])
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(fn (EducationLevel $level) => [
                'id' => $level->id,
                'code' => $level->code,
                'name' => $level->name,
            ])
            ->values();

        $options = EducationLevelOption::query()
            ->with([
                'educationLevel:id,code,name',
                'gradeLevelOption:id,name,education_level_id',
                'strandOption:id,name,code_name,education_level_id',
            ])
            ->whereHas('educationLevel', fn ($query) => $query->whereIn('code', ['elementary', 'junior_high', 'senior_high']))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (EducationLevelOption $option) => [
                'id' => $option->id,
                'education_level_id' => $option->education_level_id,
                'education_level_code' => $option->educationLevel?->code,
                'education_level_name' => $option->educationLevel?->name,
                'option_type' => $option->option_type,
                'name' => $option->name,
                'code_name' => $option->code_name,
                'grade_level_option_id' => $option->grade_level_option_id,
                'grade_level_name' => $option->gradeLevelOption?->name,
                'strand_option_id' => $option->strand_option_id,
                'strand_name' => $option->strandOption?->name,
                'strand_code_name' => $option->strandOption?->code_name,
                'is_active' => (bool) $option->is_active,
            ])
            ->values();

        return Inertia::render('Portals/System/Management/BasicEducationManagement', [
            'levels' => $levels,
            'options' => $options,
        ]);
    }

    public function storeBasicEducationOption(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $optionType = (string) $request->input('option_type');

        $validated = $request->validate([
            'education_level_id' => ['required', 'integer', 'exists:education_levels,id'],
            'option_type' => ['required', Rule::in(['grade_level', 'strand', 'section'])],
            'grade_level_option_id' => [
                Rule::requiredIf(fn () => $optionType === 'section'),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) {
                    $query
                        ->where('option_type', 'grade_level')
                        ->where('is_active', true);
                }),
            ],
            'strand_option_id' => [
                Rule::requiredIf(function () use ($request, $optionType) {
                    if ($optionType !== 'section') {
                        return false;
                    }

                    $gradeLevelOption = EducationLevelOption::query()
                        ->with('educationLevel:id,code')
                        ->find($request->integer('grade_level_option_id'));

                    return $gradeLevelOption?->educationLevel?->code === 'senior_high';
                }),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) {
                    $query
                        ->where('option_type', 'strand')
                        ->where('is_active', true);
                }),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('education_level_options', 'name')->where(fn ($query) => $query
                    ->where('education_level_id', $request->integer('education_level_id'))
                    ->where('option_type', $request->input('option_type'))
                    ->where('grade_level_option_id', $request->integer('grade_level_option_id') ?: null)
                    ->where('strand_option_id', $request->integer('strand_option_id') ?: null)),
            ],
            'code_name' => [
                Rule::requiredIf(fn () => $optionType === 'strand'),
                'nullable',
                'string',
                'max:50',
                Rule::unique('education_level_options', 'code_name')->where(fn ($query) => $query
                    ->where('education_level_id', $request->integer('education_level_id'))
                    ->where('option_type', $request->input('option_type'))),
            ],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        if ($validated['option_type'] === 'section') {
            $gradeLevelOption = EducationLevelOption::query()
                ->with('educationLevel:id,code')
                ->findOrFail($validated['grade_level_option_id']);

            if ((int) $gradeLevelOption->education_level_id !== (int) $validated['education_level_id']) {
                return back()->withErrors([
                    'grade_level_option_id' => 'Selected grade level does not belong to the selected education level.',
                ]);
            }

            $requiresStrand = $gradeLevelOption->educationLevel?->code === 'senior_high';

            if (! $requiresStrand) {
                $validated['strand_option_id'] = null;
            } else {
                $strandOption = EducationLevelOption::query()->find($validated['strand_option_id']);

                if (! $strandOption || (int) $strandOption->education_level_id !== (int) $validated['education_level_id']) {
                    return back()->withErrors([
                        'strand_option_id' => 'Selected strand is invalid for the chosen grade level.',
                    ]);
                }
            }
        } else {
            $validated['grade_level_option_id'] = null;
            $validated['strand_option_id'] = null;
        }

        if ($validated['option_type'] !== 'strand') {
            $validated['code_name'] = null;
        }

        $sortOrder = (int) EducationLevelOption::query()
            ->where('education_level_id', $validated['education_level_id'])
            ->where('option_type', $validated['option_type'])
            ->where('grade_level_option_id', $validated['grade_level_option_id'])
            ->where('strand_option_id', $validated['strand_option_id'])
            ->max('sort_order') + 1;

        $option = EducationLevelOption::create([
            'education_level_id' => $validated['education_level_id'],
            'grade_level_option_id' => $validated['grade_level_option_id'],
            'strand_option_id' => $validated['strand_option_id'],
            'option_type' => $validated['option_type'],
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
            'is_active' => true,
            'sort_order' => $sortOrder,
        ]);

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'BASIC_ED_OPTION_CREATED',
            'Created a basic education option.',
            'EducationLevelOption',
            $option->id,
            [
                'education_level_id' => $option->education_level_id,
                'option_type' => $option->option_type,
                'name' => $option->name,
                'code_name' => $option->code_name,
                'grade_level_option_id' => $option->grade_level_option_id,
                'strand_option_id' => $option->strand_option_id,
                'is_active' => (bool) $option->is_active,
            ]
        );

        return back()->with('success', 'Basic education option created successfully.');
    }

    public function updateBasicEducationOption(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $isSection = $option->option_type === 'section';

        $validated = $request->validate([
            'grade_level_option_id' => [
                Rule::requiredIf(fn () => $isSection),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) {
                    $query
                        ->where('option_type', 'grade_level')
                        ->where('is_active', true);
                }),
            ],
            'strand_option_id' => [
                Rule::requiredIf(function () use ($request, $isSection) {
                    if (! $isSection) {
                        return false;
                    }

                    $gradeLevelOption = EducationLevelOption::query()
                        ->with('educationLevel:id,code')
                        ->find($request->integer('grade_level_option_id'));

                    return $gradeLevelOption?->educationLevel?->code === 'senior_high';
                }),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) {
                    $query
                        ->where('option_type', 'strand')
                        ->where('is_active', true);
                }),
            ],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('education_level_options', 'name')->where(fn ($query) => $query
                    ->where('education_level_id', $option->education_level_id)
                    ->where('option_type', $option->option_type)
                    ->where('grade_level_option_id', $request->integer('grade_level_option_id') ?: null)
                    ->where('strand_option_id', $request->integer('strand_option_id') ?: null))
                    ->ignore($option->id),
            ],
            'code_name' => [
                Rule::requiredIf(fn () => $option->option_type === 'strand'),
                'nullable',
                'string',
                'max:50',
                Rule::unique('education_level_options', 'code_name')->where(fn ($query) => $query
                    ->where('education_level_id', $option->education_level_id)
                    ->where('option_type', $option->option_type))
                    ->ignore($option->id),
            ],
        ]);

        $validated['code_name'] = $this->normalizeCodeName($validated['code_name'] ?? null);

        if ($isSection) {
            $gradeLevelOption = EducationLevelOption::query()
                ->with('educationLevel:id,code')
                ->findOrFail($validated['grade_level_option_id']);

            if ((int) $gradeLevelOption->education_level_id !== (int) $option->education_level_id) {
                return back()->withErrors([
                    'grade_level_option_id' => 'Selected grade level does not belong to the selected education level.',
                ]);
            }

            $requiresStrand = $gradeLevelOption->educationLevel?->code === 'senior_high';

            if (! $requiresStrand) {
                $validated['strand_option_id'] = null;
            } else {
                $strandOption = EducationLevelOption::query()->find($validated['strand_option_id']);

                if (! $strandOption || (int) $strandOption->education_level_id !== (int) $option->education_level_id) {
                    return back()->withErrors([
                        'strand_option_id' => 'Selected strand is invalid for the chosen grade level.',
                    ]);
                }
            }
        } else {
            $validated['grade_level_option_id'] = null;
            $validated['strand_option_id'] = null;
        }

        if ($option->option_type !== 'strand') {
            $validated['code_name'] = null;
        }

        $beforeData = [
            'education_level_id' => $option->education_level_id,
            'option_type' => $option->option_type,
            'name' => $option->name,
            'code_name' => $option->code_name,
            'grade_level_option_id' => $option->grade_level_option_id,
            'strand_option_id' => $option->strand_option_id,
            'is_active' => (bool) $option->is_active,
        ];

        $option->forceFill([
            'name' => $validated['name'],
            'code_name' => $validated['code_name'],
            'grade_level_option_id' => $validated['grade_level_option_id'],
            'strand_option_id' => $validated['strand_option_id'],
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'BASIC_ED_OPTION_UPDATED',
            'Updated a basic education option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'education_level_id' => $option->education_level_id,
                    'option_type' => $option->option_type,
                    'name' => $option->name,
                    'code_name' => $option->code_name,
                    'grade_level_option_id' => $option->grade_level_option_id,
                    'strand_option_id' => $option->strand_option_id,
                    'is_active' => (bool) $option->is_active,
                ],
            ]
        );

        return back()->with('success', 'Basic education option updated successfully.');
    }

    public function activateBasicEducationOption(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($option->is_active) {
            return back()->with('error', 'Option is already active.');
        }

        $beforeData = [
            'education_level_id' => $option->education_level_id,
            'option_type' => $option->option_type,
            'name' => $option->name,
            'code_name' => $option->code_name,
            'grade_level_option_id' => $option->grade_level_option_id,
            'strand_option_id' => $option->strand_option_id,
            'is_active' => (bool) $option->is_active,
        ];

        $option->forceFill(['is_active' => true])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'BASIC_ED_OPTION_ACTIVATED',
            'Activated a basic education option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'education_level_id' => $option->education_level_id,
                    'option_type' => $option->option_type,
                    'name' => $option->name,
                    'code_name' => $option->code_name,
                    'grade_level_option_id' => $option->grade_level_option_id,
                    'strand_option_id' => $option->strand_option_id,
                    'is_active' => (bool) $option->is_active,
                ],
            ]
        );

        return back()->with('success', 'Basic education option activated successfully.');
    }

    public function deactivateBasicEducationOption(Request $request, EducationLevelOption $option): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if (! $option->is_active) {
            return back()->with('error', 'Option is already deactivated.');
        }

        $beforeData = [
            'education_level_id' => $option->education_level_id,
            'option_type' => $option->option_type,
            'name' => $option->name,
            'code_name' => $option->code_name,
            'grade_level_option_id' => $option->grade_level_option_id,
            'strand_option_id' => $option->strand_option_id,
            'is_active' => (bool) $option->is_active,
        ];

        $option->forceFill(['is_active' => false])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'BASIC_ED_OPTION_DEACTIVATED',
            'Deactivated a basic education option.',
            'EducationLevelOption',
            $option->id,
            [
                'before' => $beforeData,
                'after' => [
                    'education_level_id' => $option->education_level_id,
                    'option_type' => $option->option_type,
                    'name' => $option->name,
                    'code_name' => $option->code_name,
                    'grade_level_option_id' => $option->grade_level_option_id,
                    'strand_option_id' => $option->strand_option_id,
                    'is_active' => (bool) $option->is_active,
                ],
            ]
        );

        return back()->with('success', 'Basic education option deactivated successfully.');
    }

    public function storeStudent(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'firstname' => ['required', 'string', 'max:255'],
            'middlename' => ['nullable', 'string', 'max:255'],
            'lastname' => ['required', 'string', 'max:255'],
            'suffix' => ['nullable', 'string', 'max:255'],
            'id_number' => ['required', 'string', 'max:255', 'unique:students,id_number'],
            'email' => ['nullable', 'string', 'email', 'max:255', 'unique:students,email'],
            'rfid_number' => ['nullable', 'string', 'max:255', 'unique:students,rfid_number'],
            'education_level_id' => ['required', 'integer', 'exists:education_levels,id'],
            'college_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('colleges', 'id')->where(fn ($query) => $query->where('is_active', true)),
            ],
            'program_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('programs', 'id')->where(fn ($query) => $query
                    ->where('college_id', $request->integer('college_id'))
                    ->where('is_active', true)),
            ],
            'year_level_option_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'year_level')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'grade_level_option_id' => [
                Rule::requiredIf(fn () => in_array($this->selectedEducationLevelCode($request), ['elementary', 'junior_high', 'senior_high'], true)),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'grade_level')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'strand_option_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'senior_high'),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'strand')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'section_option_id' => [
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'section')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('grade_level_option_id', $request->integer('grade_level_option_id'))
                        ->where('strand_option_id', $request->integer('strand_option_id') ?: null)
                        ->where('is_active', true);
                }),
            ],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'is_active' => ['required', 'boolean'],
        ]);

        try {
            $email = filled($validated['email'] ?? null)
                ? Str::lower((string) $validated['email'])
                : $this->generateStudentEmail($validated['firstname'], $validated['lastname']);

            $student = Student::create([
                'firstname' => $validated['firstname'],
                'middlename' => $validated['middlename'] ?? null,
                'lastname' => $validated['lastname'],
                'suffix' => $validated['suffix'] ?? null,
                'id_number' => $validated['id_number'],
                'email' => $email,
                'rfid_number' => $validated['rfid_number'] ?? null,
                'education_level_id' => $validated['education_level_id'],
                'college_id' => $validated['college_id'] ?? null,
                'program_id' => $validated['program_id'] ?? null,
                'year_level_option_id' => $validated['year_level_option_id'] ?? null,
                'grade_level_option_id' => $validated['grade_level_option_id'] ?? null,
                'strand_option_id' => $validated['strand_option_id'] ?? null,
                'section_option_id' => $validated['section_option_id'] ?? null,
                'password' => $validated['password'],
                'is_active' => (bool) $validated['is_active'],
                'archived_at' => null,
            ]);

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'STUDENT_CREATED',
                'Created a new student account.',
                'Student',
                $student->id,
                [
                    'id_number' => $student->id_number,
                    'email' => $student->email,
                    'rfid_number' => $student->rfid_number,
                    'education_level_id' => $student->education_level_id,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()
                ->withInput()
                ->with('error', 'Failed to create student account. Please try again.');
        }

        return redirect()
            ->route('system.management.students')
            ->with('success', 'Student account created successfully.');
    }

    public function showStudent(Request $request, Student $student): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $student->load([
            'educationLevel:id,code,name',
            'college:id,name,code_name',
            'program:id,college_id,name,code_name',
            'yearLevelOption:id,name',
            'gradeLevelOption:id,name',
            'strandOption:id,name,code_name',
            'sectionOption:id,name',
        ]);

        return Inertia::render('Portals/System/Management/StudentsView', [
            'student' => [
                'id' => $student->id,
                'firstname' => $student->firstname,
                'middlename' => $student->middlename,
                'lastname' => $student->lastname,
                'suffix' => $student->suffix,
                'id_number' => $student->id_number,
                'email' => $student->email,
                'rfid_number' => $student->rfid_number,
                'education_level_name' => $student->educationLevel?->name,
                'education_level_code' => $student->educationLevel?->code,
                'college_name' => $student->college?->name,
                'college_code_name' => $student->college?->code_name,
                'program_name' => $student->program?->name,
                'program_code_name' => $student->program?->code_name,
                'year_level_name' => $student->yearLevelOption?->name,
                'grade_level_name' => $student->gradeLevelOption?->name,
                'strand_name' => $student->strandOption?->name,
                'strand_code_name' => $student->strandOption?->code_name,
                'section_name' => $student->sectionOption?->name,
                'name' => $student->name,
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
                'created_at' => optional($student->created_at)?->toDateTimeString(),
                'updated_at' => optional($student->updated_at)?->toDateTimeString(),
            ],
        ]);
    }

    public function editStudent(Request $request, Student $student): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        return Inertia::render('Portals/System/Management/StudentsEdit', [
            'student' => [
                'id' => $student->id,
                'firstname' => $student->firstname,
                'middlename' => $student->middlename,
                'lastname' => $student->lastname,
                'suffix' => $student->suffix,
                'id_number' => $student->id_number,
                'email' => $student->email,
                'rfid_number' => $student->rfid_number,
                'education_level_id' => $student->education_level_id,
                'college_id' => $student->college_id,
                'program_id' => $student->program_id,
                'year_level_option_id' => $student->year_level_option_id,
                'grade_level_option_id' => $student->grade_level_option_id,
                'strand_option_id' => $student->strand_option_id,
                'section_option_id' => $student->section_option_id,
                'is_active' => (bool) $student->is_active,
            ],
            'educationConfig' => $this->studentEducationConfig(),
        ]);
    }

    public function updateStudent(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'firstname' => ['required', 'string', 'max:255'],
            'middlename' => ['nullable', 'string', 'max:255'],
            'lastname' => ['required', 'string', 'max:255'],
            'suffix' => ['nullable', 'string', 'max:255'],
            'id_number' => ['required', 'string', 'max:255', Rule::unique('students', 'id_number')->ignore($student->id)],
            'email' => ['nullable', 'string', 'email', 'max:255', Rule::unique('students', 'email')->ignore($student->id)],
            'rfid_number' => ['nullable', 'string', 'max:255', Rule::unique('students', 'rfid_number')->ignore($student->id)],
            'education_level_id' => ['required', 'integer', 'exists:education_levels,id'],
            'college_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('colleges', 'id')->where(fn ($query) => $query->where('is_active', true)),
            ],
            'program_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('programs', 'id')->where(fn ($query) => $query
                    ->where('college_id', $request->integer('college_id'))
                    ->where('is_active', true)),
            ],
            'year_level_option_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'college'),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'year_level')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'grade_level_option_id' => [
                Rule::requiredIf(fn () => in_array($this->selectedEducationLevelCode($request), ['elementary', 'junior_high', 'senior_high'], true)),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'grade_level')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'strand_option_id' => [
                Rule::requiredIf(fn () => $this->selectedEducationLevelCode($request) === 'senior_high'),
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'strand')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('is_active', true);
                }),
            ],
            'section_option_id' => [
                'nullable',
                'integer',
                Rule::exists('education_level_options', 'id')->where(function ($query) use ($request) {
                    $query
                        ->where('option_type', 'section')
                        ->where('education_level_id', $request->integer('education_level_id'))
                        ->where('grade_level_option_id', $request->integer('grade_level_option_id'))
                        ->where('strand_option_id', $request->integer('strand_option_id') ?: null)
                        ->where('is_active', true);
                }),
            ],
            'is_active' => ['required', 'boolean'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $email = filled($validated['email'] ?? null)
            ? Str::lower((string) $validated['email'])
            : $this->generateStudentEmail($validated['firstname'], $validated['lastname'], $student->id);

        $payload = [
            'firstname' => $validated['firstname'],
            'middlename' => $validated['middlename'] ?? null,
            'lastname' => $validated['lastname'],
            'suffix' => $validated['suffix'] ?? null,
            'id_number' => $validated['id_number'],
            'email' => $email,
            'rfid_number' => $validated['rfid_number'] ?? null,
            'education_level_id' => $validated['education_level_id'],
            'college_id' => $validated['college_id'] ?? null,
            'program_id' => $validated['program_id'] ?? null,
            'year_level_option_id' => $validated['year_level_option_id'] ?? null,
            'grade_level_option_id' => $validated['grade_level_option_id'] ?? null,
            'strand_option_id' => $validated['strand_option_id'] ?? null,
            'section_option_id' => $validated['section_option_id'] ?? null,
            'is_active' => (bool) $validated['is_active'],
            'archived_at' => (bool) $validated['is_active'] ? null : $student->archived_at,
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $beforeData = [
            'firstname' => $student->firstname,
            'middlename' => $student->middlename,
            'lastname' => $student->lastname,
            'suffix' => $student->suffix,
            'id_number' => $student->id_number,
            'email' => $student->email,
            'rfid_number' => $student->rfid_number,
            'education_level_id' => $student->education_level_id,
            'college_id' => $student->college_id,
            'program_id' => $student->program_id,
            'year_level_option_id' => $student->year_level_option_id,
            'grade_level_option_id' => $student->grade_level_option_id,
            'strand_option_id' => $student->strand_option_id,
            'section_option_id' => $student->section_option_id,
            'is_active' => (bool) $student->is_active,
            'archived_at' => optional($student->archived_at)?->toDateTimeString(),
        ];

        $student->forceFill($payload)->save();

        $afterData = [
            'firstname' => $student->firstname,
            'middlename' => $student->middlename,
            'lastname' => $student->lastname,
            'suffix' => $student->suffix,
            'id_number' => $student->id_number,
            'email' => $student->email,
            'rfid_number' => $student->rfid_number,
            'education_level_id' => $student->education_level_id,
            'college_id' => $student->college_id,
            'program_id' => $student->program_id,
            'year_level_option_id' => $student->year_level_option_id,
            'grade_level_option_id' => $student->grade_level_option_id,
            'strand_option_id' => $student->strand_option_id,
            'section_option_id' => $student->section_option_id,
            'is_active' => (bool) $student->is_active,
            'archived_at' => optional($student->archived_at)?->toDateTimeString(),
        ];

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'STUDENT_UPDATED',
            'Updated a student account.',
            'Student',
            $student->id,
            [
                'before' => $beforeData,
                'after' => $afterData,
                'password_updated' => ! empty($validated['password']),
            ]
        );

        return redirect()
            ->route('system.management.students.show', $student)
            ->with('success', 'Student account updated successfully.');
    }

    public function activateStudent(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($student->is_active) {
            return back()->with('error', 'Student account is already active.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            $student->forceFill([
                'is_active' => true,
                'archived_at' => null,
            ])->save();

            $afterData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'STUDENT_ACTIVATED',
                'Activated a student account.',
                'Student',
                $student->id,
                [
                    'id_number' => $student->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to activate student account. Please try again.');
        }

        return back()->with('success', 'Student account activated successfully.');
    }

    public function bindStudentRfid(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($student->archived_at !== null) {
            return back()->with('error', 'Cannot bind RFID to an archived student account.');
        }

        if (filled($student->rfid_number)) {
            return back()->with('error', 'This student already has a bound RFID.');
        }

        $validated = $request->validate([
            'rfid_number' => ['required', 'string', 'max:255', 'unique:students,rfid_number'],
        ]);

        $student->forceFill([
            'rfid_number' => trim((string) $validated['rfid_number']),
            'smart_card_status' => filled($student->smart_card_status) ? $student->smart_card_status : 'active',
        ])->save();

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'STUDENT_RFID_BOUND',
            'Bound an RFID card to student account.',
            'Student',
            $student->id,
            [
                'id_number' => $student->id_number,
                'rfid_number' => $student->rfid_number,
            ]
        );

        return back()->with('success', 'Student RFID was bound successfully.');
    }

    public function deactivateStudent(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if (! $student->is_active) {
            return back()->with('error', 'Student account is already deactivated.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            $student->forceFill([
                'is_active' => false,
            ])->save();

            $afterData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'STUDENT_DEACTIVATED',
                'Deactivated a student account.',
                'Student',
                $student->id,
                [
                    'id_number' => $student->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to deactivate student account. Please try again.');
        }

        return back()->with('success', 'Student account deactivated successfully.');
    }

    public function archiveStudent(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($student->is_active) {
            return back()->with('error', 'Only deactivated student accounts can be archived.');
        }

        if ($student->archived_at !== null) {
            return back()->with('error', 'Student account is already archived.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            $student->forceFill([
                'archived_at' => now(),
            ])->save();

            $afterData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'STUDENT_ARCHIVED',
                'Archived a student account.',
                'Student',
                $student->id,
                [
                    'id_number' => $student->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to archive student account. Please try again.');
        }

        return back()->with('success', 'Student account archived successfully.');
    }

    public function restoreStudent(Request $request, Student $student): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($student->archived_at === null) {
            return back()->with('error', 'Student account is not archived.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            $student->forceFill([
                'archived_at' => null,
            ])->save();

            $afterData = [
                'is_active' => (bool) $student->is_active,
                'archived_at' => optional($student->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'STUDENT_RESTORED',
                'Restored an archived student account.',
                'Student',
                $student->id,
                [
                    'id_number' => $student->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to restore student account. Please try again.');
        }

        return back()->with('success', 'Student account restored successfully.');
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

        if (! is_string($value)) {
            return null;
        }

        $normalized = preg_replace('/[^0-9.-]/', '', $value);

        if ($normalized === null || $normalized === '' || ! is_numeric($normalized)) {
            return null;
        }

        return (float) $normalized;
    }

    private function collegeEducationLevelId(): ?int
    {
        $educationLevelId = EducationLevel::query()
            ->where('code', 'college')
            ->value('id');

        return $educationLevelId !== null ? (int) $educationLevelId : null;
    }

    private function abortUnlessCollegeYearLevelOption(EducationLevelOption $option): void
    {
        $option->loadMissing('educationLevel:id,code');

        abort_unless(
            $option->option_type === 'year_level'
            && $option->educationLevel?->code === 'college',
            404
        );
    }

    private function studentEducationConfig(): array
    {
        $educationLevels = EducationLevel::query()
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(fn (EducationLevel $level) => [
                'id' => (int) $level->id,
                'code' => $level->code,
                'name' => $level->name,
            ])
            ->values();

        $colleges = College::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (College $college) => [
                'id' => (int) $college->id,
                'name' => $college->name,
            ])
            ->values();

        $programs = Program::query()
            ->where('is_active', true)
            ->whereHas('college', fn ($query) => $query->where('is_active', true))
            ->orderBy('name')
            ->get(['id', 'college_id', 'name'])
            ->map(fn (Program $program) => [
                'id' => (int) $program->id,
                'college_id' => (int) $program->college_id,
                'name' => $program->name,
            ])
            ->values();

        $options = EducationLevelOption::query()
            ->join('education_levels', 'education_levels.id', '=', 'education_level_options.education_level_id')
            ->where('education_level_options.is_active', true)
            ->orderBy('education_level_options.sort_order')
            ->orderBy('education_level_options.name')
            ->get([
                'education_level_options.id',
                'education_level_options.education_level_id',
                'education_levels.code as education_level_code',
                'education_level_options.option_type',
                'education_level_options.name',
                'education_level_options.grade_level_option_id',
                'education_level_options.strand_option_id',
            ]);

        return [
            'educationLevels' => $educationLevels,
            'colleges' => $colleges,
            'programs' => $programs,
            'yearLevels' => $options
                ->where('option_type', 'year_level')
                ->values()
                ->map(fn ($option) => [
                    'id' => (int) $option->id,
                    'education_level_id' => (int) $option->education_level_id,
                    'education_level_code' => $option->education_level_code,
                    'name' => $option->name,
                ])
                ->values(),
            'gradeLevels' => $options
                ->where('option_type', 'grade_level')
                ->values()
                ->map(fn ($option) => [
                    'id' => (int) $option->id,
                    'education_level_id' => (int) $option->education_level_id,
                    'education_level_code' => $option->education_level_code,
                    'name' => $option->name,
                ])
                ->values(),
            'strands' => $options
                ->where('option_type', 'strand')
                ->values()
                ->map(fn ($option) => [
                    'id' => (int) $option->id,
                    'education_level_id' => (int) $option->education_level_id,
                    'education_level_code' => $option->education_level_code,
                    'name' => $option->name,
                ])
                ->values(),
            'sections' => $options
                ->where('option_type', 'section')
                ->values()
                ->map(fn ($option) => [
                    'id' => (int) $option->id,
                    'education_level_id' => (int) $option->education_level_id,
                    'education_level_code' => $option->education_level_code,
                    'grade_level_option_id' => $option->grade_level_option_id !== null ? (int) $option->grade_level_option_id : null,
                    'strand_option_id' => $option->strand_option_id !== null ? (int) $option->strand_option_id : null,
                    'name' => $option->name,
                ])
                ->values(),
        ];
    }

    private function selectedEducationLevelCode(Request $request): ?string
    {
        $educationLevelId = $request->integer('education_level_id');

        if ($educationLevelId <= 0) {
            return null;
        }

        return EducationLevel::query()
            ->whereKey($educationLevelId)
            ->value('code');
    }

    private function normalizeCodeName(?string $value): ?string
    {
        if (! filled($value)) {
            return null;
        }

        $normalized = Str::upper(trim($value));

        return $normalized === '' ? null : $normalized;
    }

    private function generateStudentEmail(string $firstname, string $lastname, ?int $ignoreStudentId = null): string
    {
        $firstnamePart = Str::of($firstname)
            ->trim()
            ->lower()
            ->replaceMatches('/[^a-z0-9]/i', '')
            ->value();

        $lastnamePart = Str::of($lastname)
            ->trim()
            ->lower()
            ->replaceMatches('/[^a-z0-9]/i', '')
            ->value();

        $localPart = trim("{$firstnamePart}.{$lastnamePart}", '.');

        if ($localPart === '') {
            $localPart = 'student';
        }

        $email = "{$localPart}@dwcc.edu.ph";
        $counter = 2;

        while (
            Student::query()
                ->when($ignoreStudentId, fn ($query) => $query->whereKeyNot($ignoreStudentId))
                ->where('email', $email)
                ->exists()
        ) {
            $email = "{$localPart}{$counter}@dwcc.edu.ph";
            $counter++;
        }

        return $email;
    }

    public function systemUsers(Request $request): Response
    {
        $currentUser = $request->user('web');

        abort_unless($currentUser?->role === 'admin', 403);

        $filters = [
            'search' => (string) $request->string('search'),
            'role' => (string) $request->string('role'),
            'status' => (string) $request->string('status'),
        ];

        $usersQuery = User::query()
            ->whereKeyNot($currentUser->id)
            ->whereNull('archived_at')
            ->latest('id');

        if ($filters['search'] !== '') {
            $search = $filters['search'];
            $usersQuery->where(function ($query) use ($search) {
                $query
                    ->where('id_number', 'like', "%{$search}%")
                    ->orWhere('firstname', 'like', "%{$search}%")
                    ->orWhere('middlename', 'like', "%{$search}%")
                    ->orWhere('lastname', 'like', "%{$search}%")
                    ->orWhere('suffix', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if (in_array($filters['role'], ['finance', 'cashier'], true)) {
            $usersQuery->where('role', $filters['role']);
        }

        if ($filters['status'] === 'active') {
            $usersQuery->where('is_active', true);
        }

        if ($filters['status'] === 'inactive') {
            $usersQuery->where('is_active', false);
        }

        $users = $usersQuery->get()->map(function (User $user) {
            return [
                'id' => $user->id,
                'id_number' => $user->id_number,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];
        });

        $archivedUsers = User::query()
            ->whereKeyNot($currentUser->id)
            ->whereNotNull('archived_at')
            ->latest('archived_at')
            ->get()
            ->map(function (User $user) {
                return [
                    'id' => $user->id,
                    'id_number' => $user->id_number,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'archived_at' => optional($user->archived_at)?->toDateTimeString(),
                ];
            });

        return Inertia::render('Portals/System/Management/SystemUsers', [
            'filters' => $filters,
            'users' => $users,
            'archivedUsers' => $archivedUsers,
        ]);
    }

    public function createSystemUser(Request $request): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        return Inertia::render('Portals/System/Management/SystemUsersCreate');
    }

    public function storeSystemUser(Request $request): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'firstname' => ['required', 'string', 'max:255'],
            'middlename' => ['nullable', 'string', 'max:255'],
            'lastname' => ['required', 'string', 'max:255'],
            'suffix' => ['nullable', 'string', 'max:255'],
            'id_number' => ['required', 'string', 'max:255', 'unique:users,id_number'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', Rule::in(['finance', 'cashier'])],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'is_active' => ['required', 'boolean'],
        ]);

        try {
            $createdUser = User::create([
                'firstname' => $validated['firstname'],
                'middlename' => $validated['middlename'] ?? null,
                'lastname' => $validated['lastname'],
                'suffix' => $validated['suffix'] ?? null,
                'id_number' => $validated['id_number'],
                'email' => $validated['email'],
                'role' => $validated['role'],
                'password' => $validated['password'],
                'is_active' => (bool) $validated['is_active'],
                'archived_at' => null,
            ]);

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'SYSTEM_USER_CREATED',
                'Created a new system user account.',
                'User',
                $createdUser->id,
                [
                    'id_number' => $createdUser->id_number,
                    'role' => $createdUser->role,
                    'email' => $createdUser->email,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()
                ->withInput()
                ->with('error', 'Failed to create system user account. Please try again.');
        }

        return redirect()
            ->route('system.management.system-users')
            ->with('success', 'System user account created successfully.');
    }

    public function showSystemUser(Request $request, User $user): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        return Inertia::render('Portals/System/Management/SystemUsersView', [
            'user' => [
                'id' => $user->id,
                'firstname' => $user->firstname,
                'middlename' => $user->middlename,
                'lastname' => $user->lastname,
                'suffix' => $user->suffix,
                'id_number' => $user->id_number,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
                'created_at' => optional($user->created_at)?->toDateTimeString(),
                'updated_at' => optional($user->updated_at)?->toDateTimeString(),
            ],
        ]);
    }

    public function editSystemUser(Request $request, User $user): Response
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        return Inertia::render('Portals/System/Management/SystemUsersEdit', [
            'user' => [
                'id' => $user->id,
                'firstname' => $user->firstname,
                'middlename' => $user->middlename,
                'lastname' => $user->lastname,
                'suffix' => $user->suffix,
                'id_number' => $user->id_number,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
            ],
        ]);
    }

    public function updateSystemUser(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        $validated = $request->validate([
            'firstname' => ['required', 'string', 'max:255'],
            'middlename' => ['nullable', 'string', 'max:255'],
            'lastname' => ['required', 'string', 'max:255'],
            'suffix' => ['nullable', 'string', 'max:255'],
            'id_number' => ['required', 'string', 'max:255', Rule::unique('users', 'id_number')->ignore($user->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'role' => ['required', Rule::in(['finance', 'cashier'])],
            'is_active' => ['required', 'boolean'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        $payload = [
            'firstname' => $validated['firstname'],
            'middlename' => $validated['middlename'] ?? null,
            'lastname' => $validated['lastname'],
            'suffix' => $validated['suffix'] ?? null,
            'id_number' => $validated['id_number'],
            'email' => $validated['email'],
            'role' => $validated['role'],
            'is_active' => (bool) $validated['is_active'],
            'archived_at' => (bool) $validated['is_active'] ? null : $user->archived_at,
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $beforeData = [
            'firstname' => $user->firstname,
            'middlename' => $user->middlename,
            'lastname' => $user->lastname,
            'suffix' => $user->suffix,
            'id_number' => $user->id_number,
            'email' => $user->email,
            'role' => $user->role,
            'is_active' => (bool) $user->is_active,
            'archived_at' => optional($user->archived_at)?->toDateTimeString(),
        ];

        $user->forceFill($payload)->save();

        $afterData = [
            'firstname' => $user->firstname,
            'middlename' => $user->middlename,
            'lastname' => $user->lastname,
            'suffix' => $user->suffix,
            'id_number' => $user->id_number,
            'email' => $user->email,
            'role' => $user->role,
            'is_active' => (bool) $user->is_active,
            'archived_at' => optional($user->archived_at)?->toDateTimeString(),
        ];

        SystemAuditLogger::record(
            $request,
            $request->user('web'),
            'SYSTEM_USER_UPDATED',
            'Updated a system user account.',
            'User',
            $user->id,
            [
                'before' => $beforeData,
                'after' => $afterData,
                'password_updated' => ! empty($validated['password']),
            ]
        );

        return redirect()
            ->route('system.management.system-users.show', $user)
            ->with('success', 'System user account updated successfully.');
    }

    public function activate(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($user->is_active) {
            return back()->with('error', 'Account is already active.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            $user->forceFill([
                'is_active' => true,
                'archived_at' => null,
            ])->save();

            $afterData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'SYSTEM_USER_ACTIVATED',
                'Activated a system user account.',
                'User',
                $user->id,
                [
                    'id_number' => $user->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to activate account. Please try again.');
        }

        return back()->with('success', 'Account activated successfully.');
    }

    public function deactivate(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if (! $user->is_active) {
            return back()->with('error', 'Account is already deactivated.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            $user->forceFill([
                'is_active' => false,
            ])->save();

            $afterData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'SYSTEM_USER_DEACTIVATED',
                'Deactivated a system user account.',
                'User',
                $user->id,
                [
                    'id_number' => $user->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to deactivate account. Please try again.');
        }

        return back()->with('success', 'Account deactivated successfully.');
    }

    public function archive(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($user->is_active) {
            return back()->with('error', 'Only deactivated accounts can be archived.');
        }

        if ($user->archived_at !== null) {
            return back()->with('error', 'Account is already archived.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            $user->forceFill([
                'archived_at' => now(),
            ])->save();

            $afterData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'SYSTEM_USER_ARCHIVED',
                'Archived a system user account.',
                'User',
                $user->id,
                [
                    'id_number' => $user->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to archive account. Please try again.');
        }

        return back()->with('success', 'Account archived successfully.');
    }

    public function restore(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user('web')?->role === 'admin', 403);

        if ($user->archived_at === null) {
            return back()->with('error', 'Account is not archived.');
        }

        try {
            $beforeData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            $user->forceFill([
                'archived_at' => null,
            ])->save();

            $afterData = [
                'is_active' => (bool) $user->is_active,
                'archived_at' => optional($user->archived_at)?->toDateTimeString(),
            ];

            SystemAuditLogger::record(
                $request,
                $request->user('web'),
                'SYSTEM_USER_RESTORED',
                'Restored an archived system user account.',
                'User',
                $user->id,
                [
                    'id_number' => $user->id_number,
                    'before' => $beforeData,
                    'after' => $afterData,
                ]
            );
        } catch (\Throwable $exception) {
            report($exception);

            return back()->with('error', 'Failed to restore account. Please try again.');
        }

        return back()->with('success', 'Account restored successfully.');
    }
}
