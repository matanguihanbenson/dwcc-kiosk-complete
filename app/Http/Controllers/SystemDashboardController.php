<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use App\Models\AuditLog;
use App\Models\SmartCardTransaction;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SystemDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $currentUser = $request->user('web');
        $role = Str::lower(trim((string) ($currentUser?->role ?? '')));
        $canViewCashierDashboard = in_array($role, ['cashier', 'finance'], true);
        $isFinance = $role === 'finance';

        $recentActivity = AuditLog::query()
            ->latest('created_at')
            ->limit(3)
            ->get()
            ->map(function (AuditLog $log) {
                $title = $log->description ?: str_replace('_', ' ', $log->action);

                return [
                    'type' => strtolower($log->target_type ?: 'audit'),
                    'title' => $title,
                    'description' => trim(implode(' • ', array_filter([
                        $log->admin_name,
                        $log->action,
                        $log->target_type && $log->target_id ? "{$log->target_type} #{$log->target_id}" : null,
                    ]))),
                    'timestamp' => optional($log->created_at)?->toIso8601String(),
                ];
            })
            ->values();

        $cashierSummary = null;
        $cashierTrend = null;
        $recentTransactions = [];

        if ($canViewCashierDashboard && $currentUser) {
            $manilaNow = now('Asia/Manila');
            $today = $manilaNow->toDateString();
            $dashboardTransactionTypes = ['transaction', 'kiosk_online_payment'];
            $successfulStatuses = $this->successfulTransactionStatuses();

            $todaysStandardAndOnlineAmount = (float) $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereDate('created_at', $today)
                    ->whereIn('type', $dashboardTransactionTypes),
                $successfulStatuses
            )->sum('amount');

            $todaysSmartCardPaymentAmount = (float) SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->whereDate('created_at', $today)
                ->where('category', 'payment')
                ->sum('amount');

            $todaysTransactionAmount = $todaysStandardAndOnlineAmount + $todaysSmartCardPaymentAmount;

            $totalLoadedToday = (float) SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->whereDate('created_at', $today)
                ->where('category', 'top_up')
                ->sum('amount');

            $totalStandardAndOnlineTransactionsToday = (int) $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereDate('created_at', $today)
                    ->whereIn('type', $dashboardTransactionTypes),
                $successfulStatuses
            )->count();

            $totalSmartCardPaymentsToday = (int) SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->whereDate('created_at', $today)
                ->where('category', 'payment')
                ->count();

            $totalTransactionsToday = $totalStandardAndOnlineTransactionsToday + $totalSmartCardPaymentsToday;

            $cashierSummary = [
                'todaysTransaction' => (float) $todaysTransactionAmount,
                'totalLoadedToday' => (float) $totalLoadedToday,
                'totalTransactionsToday' => $totalTransactionsToday,
            ];

            $dayRows = $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereIn('type', $dashboardTransactionTypes)
                    ->whereDate('created_at', $today),
                $successfulStatuses
            )
                ->selectRaw('HOUR(created_at) as hour_number, COUNT(*) as total')
                ->groupBy('hour_number')
                ->pluck('total', 'hour_number');

            $smartCardDayRows = SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->whereDate('created_at', $today)
                ->where('category', 'payment')
                ->selectRaw('HOUR(created_at) as hour_number, COUNT(*) as total')
                ->groupBy('hour_number')
                ->pluck('total', 'hour_number');

            $dayLabels = [];
            $dayData = [];

            for ($hour = 0; $hour < 24; $hour++) {
                $dayLabels[] = Carbon::createFromTime($hour)->format('g A');
                $dayData[] = (int) ($dayRows[$hour] ?? 0) + (int) ($smartCardDayRows[$hour] ?? 0);
            }

            $weekStart = $manilaNow->copy()->startOfWeek(Carbon::MONDAY);
            $weekEnd = $manilaNow->copy()->endOfWeek(Carbon::SUNDAY);

            $weekRows = $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereIn('type', $dashboardTransactionTypes)
                    ->whereBetween('created_at', [$weekStart, $weekEnd]),
                $successfulStatuses
            )
                ->selectRaw('DATE(created_at) as bucket, COUNT(*) as total')
                ->groupBy('bucket')
                ->pluck('total', 'bucket');

            $smartCardWeekRows = SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->where('category', 'payment')
                ->whereBetween('created_at', [$weekStart, $weekEnd])
                ->selectRaw('DATE(created_at) as bucket, COUNT(*) as total')
                ->groupBy('bucket')
                ->pluck('total', 'bucket');

            $weekLabels = [];
            $weekData = [];
            $weekCursor = $weekStart->copy();

            while ($weekCursor->lte($weekEnd)) {
                $dateKey = $weekCursor->toDateString();
                $weekLabels[] = $weekCursor->format('D');
                $weekData[] = (int) ($weekRows[$dateKey] ?? 0) + (int) ($smartCardWeekRows[$dateKey] ?? 0);
                $weekCursor->addDay();
            }

            $monthStart = $manilaNow->copy()->startOfMonth();
            $monthEnd = $manilaNow->copy()->endOfMonth();

            $monthRows = $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereIn('type', $dashboardTransactionTypes)
                    ->whereBetween('created_at', [$monthStart, $monthEnd]),
                $successfulStatuses
            )
                ->selectRaw('DATE(created_at) as bucket, COUNT(*) as total')
                ->groupBy('bucket')
                ->pluck('total', 'bucket');

            $smartCardMonthRows = SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->where('category', 'payment')
                ->whereBetween('created_at', [$monthStart, $monthEnd])
                ->selectRaw('DATE(created_at) as bucket, COUNT(*) as total')
                ->groupBy('bucket')
                ->pluck('total', 'bucket');

            $monthLabels = [];
            $monthData = [];
            $monthCursor = $monthStart->copy();

            while ($monthCursor->lte($monthEnd)) {
                $dateKey = $monthCursor->toDateString();
                $monthLabels[] = $monthCursor->format('M j');
                $monthData[] = (int) ($monthRows[$dateKey] ?? 0) + (int) ($smartCardMonthRows[$dateKey] ?? 0);
                $monthCursor->addDay();
            }

            $yearRows = $this->applySuccessfulTransactionStatusFilter(
                Transaction::query()
                    ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                    ->whereIn('type', $dashboardTransactionTypes)
                    ->whereYear('created_at', $manilaNow->year),
                $successfulStatuses
            )
                ->selectRaw('MONTH(created_at) as month_number, COUNT(*) as total')
                ->groupBy('month_number')
                ->pluck('total', 'month_number');

            $smartCardYearRows = SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->where('category', 'payment')
                ->whereYear('created_at', $manilaNow->year)
                ->selectRaw('MONTH(created_at) as month_number, COUNT(*) as total')
                ->groupBy('month_number')
                ->pluck('total', 'month_number');

            $yearLabels = [];
            $yearData = [];

            for ($month = 1; $month <= 12; $month++) {
                $yearLabels[] = Carbon::create($manilaNow->year, $month, 1)->format('M');
                $yearData[] = (int) ($yearRows[$month] ?? 0) + (int) ($smartCardYearRows[$month] ?? 0);
            }

            $cashierTrend = [
                'day' => [
                    'labels' => $dayLabels,
                    'data' => $dayData,
                ],
                'week' => [
                    'labels' => $weekLabels,
                    'data' => $weekData,
                ],
                'month' => [
                    'labels' => $monthLabels,
                    'data' => $monthData,
                ],
                'year' => [
                    'labels' => $yearLabels,
                    'data' => $yearData,
                ],
            ];

            $recentStandardAndOnlineTransactions = Transaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('user_id', $currentUser->id))
                ->whereIn('type', $dashboardTransactionTypes)
                ->latest('created_at')
                ->limit(5)
                ->get()
                ->map(function (Transaction $transaction) {
                    $metadata = (array) ($transaction->metadata ?? []);

                    $displayType = (string) (
                        data_get($metadata, 'payment_method')
                        ?: data_get($metadata, 'transaction_type')
                        ?: Str::headline(str_replace('_', ' ', (string) $transaction->type))
                    );

                    $displayReference = (string) (
                        $transaction->reference_id
                        ?: data_get($metadata, 'reference_number')
                        ?: data_get($metadata, 'receipt_reference')
                        ?: "TXN-{$transaction->id}"
                    );

                    return [
                        'type' => $displayType,
                        'amount' => (float) $transaction->amount,
                        'reference' => $displayReference,
                        'createdAt' => optional($transaction->created_at)?->toIso8601String(),
                    ];
                });

            $recentSmartCardPayments = SmartCardTransaction::query()
                ->when(! $isFinance, fn (Builder $query) => $query->where('cashier_user_id', $currentUser->id))
                ->where('category', 'payment')
                ->latest('created_at')
                ->limit(5)
                ->get()
                ->map(function (SmartCardTransaction $transaction) {
                    return [
                        'type' => 'Smart Card Payment',
                        'amount' => abs((float) $transaction->amount),
                        'reference' => (string) ($transaction->reference_number ?: "SCT-{$transaction->id}"),
                        'createdAt' => optional($transaction->created_at)?->toIso8601String(),
                    ];
                });

            $recentTransactions = $recentStandardAndOnlineTransactions
                ->concat($recentSmartCardPayments)
                ->sortByDesc('createdAt')
                ->take(5)
                ->values();
        }

        return Inertia::render('Portals/System/Home', [
            'summary' => [
                'totalSystemUsers' => User::query()->count(),
                'registeredStudents' => \App\Models\Student::query()->count(),
                'recentActivityCount' => AuditLog::query()->count(),
            ],
            'cashierSummary' => $cashierSummary,
            'cashierTrend' => $cashierTrend,
            'recentTransactions' => $recentTransactions,
            'recentActivity' => $recentActivity,
        ]);
    }

    private function successfulTransactionStatuses(): array
    {
        return ['success', 'succeeded', 'paid', 'completed'];
    }

    private function applySuccessfulTransactionStatusFilter(Builder|QueryBuilder $query, array $successfulStatuses): Builder|QueryBuilder
    {
        $placeholders = implode(', ', array_fill(0, count($successfulStatuses), '?'));

        return $query->whereRaw(
            "LOWER(COALESCE(status, '')) IN ({$placeholders})",
            $successfulStatuses
        );
    }
}
