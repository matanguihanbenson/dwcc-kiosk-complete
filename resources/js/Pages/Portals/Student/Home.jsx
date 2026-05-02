import { Head, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { downloadReceiptPdfTemplate, printReceiptTemplate } from '@/utils/receiptPrinter';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';

export default function StudentHome() {
    const {
        auth,
        summary,
        recentTransactions = [],
        transactionHistory = [],
        financialLedger = [],
        notifications,
    } = usePage().props;

    const fullName = [auth?.user?.firstname, auth?.user?.middlename, auth?.user?.lastname, auth?.user?.suffix]
        .filter(Boolean)
        .join(' ');
    const studentInitial = (fullName || auth?.user?.email || 'S').trim().charAt(0).toUpperCase();
    const headerIconButtonClass =
        'inline-flex h-9 w-9 min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100';

    const [activeTab, setActiveTab] = useState('overview');
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [transactionFilters, setTransactionFilters] = useState({
        search: '',
        dateFrom: '',
        dateTo: '',
        type: '',
    });

    const tabs = useMemo(() => ([
        { key: 'overview', label: 'Overview' },
        { key: 'transaction-history', label: 'Transaction History' },
        { key: 'financial-ledger', label: 'Financial Ledger' },
    ]), []);

    const transactionTypeOptions = useMemo(() => {
        const uniqueTypes = new Set(
            (transactionHistory || [])
                .map((item) => String(item?.transaction_type || '').trim())
                .filter(Boolean)
        );

        return Array.from(uniqueTypes).sort((left, right) => left.localeCompare(right));
    }, [transactionHistory]);

    const filteredTransactionHistory = useMemo(() => {
        const keyword = transactionFilters.search.trim().toLowerCase();

        return (transactionHistory || []).filter((transaction) => {
            const transactionDate = transaction?.created_at ? new Date(transaction.created_at) : null;

            if (transactionFilters.dateFrom && transactionDate) {
                const fromDate = new Date(`${transactionFilters.dateFrom}T00:00:00`);

                if (transactionDate < fromDate) {
                    return false;
                }
            }

            if (transactionFilters.dateTo && transactionDate) {
                const toDate = new Date(`${transactionFilters.dateTo}T23:59:59`);

                if (transactionDate > toDate) {
                    return false;
                }
            }

            if (transactionFilters.type) {
                const transactionType = String(transaction?.transaction_type || '').toLowerCase();

                if (transactionType !== transactionFilters.type.toLowerCase()) {
                    return false;
                }
            }

            if (!keyword) {
                return true;
            }

            const searchableDate = transactionDate && !Number.isNaN(transactionDate.getTime())
                ? transactionDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                })
                : '';

            const searchableTime = transactionDate && !Number.isNaN(transactionDate.getTime())
                ? transactionDate.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                })
                : '';

            const searchable = [
                transaction?.reference,
                transaction?.transaction_type,
                transaction?.payment_method,
                transaction?.status,
                searchableDate,
                searchableTime,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return searchable.includes(keyword);
        });
    }, [transactionHistory, transactionFilters]);

    const formatMoney = (value) => {
        return `₱${Number(value ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const formatSignedAmount = (value) => {
        const numeric = Number(value ?? 0);
        const sign = numeric < 0 ? '-' : numeric > 0 ? '+' : '';

        return `${sign}${formatMoney(Math.abs(numeric))}`;
    };

    const formatDate = (value) => {
        if (!value) {
            return '-';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '-';
        }

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const formatTime = (value) => {
        if (!value) {
            return '-';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '-';
        }

        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    const statusBadgeClass = (status) => {
        const normalized = String(status || '').toLowerCase();

        if (normalized === 'success') {
            return 'bg-green-100 text-green-700';
        }

        if (normalized === 'expired') {
            return 'bg-amber-100 text-amber-700';
        }

        return 'bg-gray-100 text-gray-700';
    };

    const printTransactionReceipt = (transaction) => {
        const amountText = Number(Math.abs(transaction?.amount ?? 0)).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        printReceiptTemplate({
            receiptTitle: 'Payment Receipt',
            sections: [
                [
                    { label: 'Student', value: fullName || 'Student' },
                    { label: 'Reference No', value: transaction?.reference || '-' },
                ],
                [
                    { label: 'Transaction', value: transaction?.transaction_type || '-' },
                    { label: 'Method', value: transaction?.payment_method || '-' },
                    { label: 'Status', value: transaction?.status || '-' },
                ],
                [
                    { label: 'Date', value: formatDate(transaction?.created_at) },
                    { label: 'Time', value: formatTime(transaction?.created_at) },
                    {
                        label: 'Amount',
                        value: `${Number(transaction?.amount ?? 0) < 0 ? '-' : '+'}PHP ${amountText}`,
                        emphasis: true,
                    },
                ],
            ],
            footerText: 'Thank you for your transaction.',
        });
    };

    const downloadTransactionReceipt = async (transaction) => {
        const amountText = Number(Math.abs(transaction?.amount ?? 0)).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        await downloadReceiptPdfTemplate({
            receiptTitle: 'Payment Receipt',
            sections: [
                [
                    { label: 'Student', value: fullName || 'Student' },
                    { label: 'Reference No', value: transaction?.reference || '-' },
                ],
                [
                    { label: 'Transaction', value: transaction?.transaction_type || '-' },
                    { label: 'Method', value: transaction?.payment_method || '-' },
                    { label: 'Status', value: transaction?.status || '-' },
                ],
                [
                    { label: 'Date', value: formatDate(transaction?.created_at) },
                    { label: 'Time', value: formatTime(transaction?.created_at) },
                    {
                        label: 'Amount',
                        value: `${Number(transaction?.amount ?? 0) < 0 ? '-' : '+'}PHP ${amountText}`,
                    },
                ],
            ],
            footerText: 'Thank you for your transaction.',
            fileName: `receipt-${transaction?.reference || transaction?.id || Date.now()}`,
        });
    };

    const renderTransactionsTable = (rows) => (
        <>
            <div className="mt-4 space-y-3 md:hidden">
                {rows.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">
                        No transactions yet.
                    </div>
                ) : (
                    rows.map((transaction) => (
                        <div key={transaction.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900">{transaction.reference || '-'}</p>
                                    <p className="text-xs text-gray-500">{formatDate(transaction.created_at)} • {formatTime(transaction.created_at)}</p>
                                </div>
                                <span className={`inline-flex shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${statusBadgeClass(transaction.status)}`}>
                                    {transaction.status || '-'}
                                </span>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                                <div>
                                    <p className="font-semibold uppercase tracking-wide text-gray-500">Type</p>
                                    <p className="mt-0.5 text-sm capitalize text-gray-800">{transaction.transaction_type || '-'}</p>
                                </div>
                                <div>
                                    <p className="font-semibold uppercase tracking-wide text-gray-500">Method</p>
                                    <p className="mt-0.5 text-sm text-gray-800">{transaction.payment_method || '-'}</p>
                                </div>
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                                <p className={`text-base font-semibold ${Number(transaction.amount ?? 0) < 0 ? 'text-red-600' : 'text-accent'}`}>
                                    {formatSignedAmount(transaction.amount)}
                                </p>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedTransaction(transaction)}
                                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700"
                                    >
                                        <i className="fa-solid fa-eye" aria-hidden="true" />
                                        View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => printTransactionReceipt(transaction)}
                                        className="inline-flex items-center gap-1 rounded-md border border-accent px-2.5 py-1.5 text-xs font-medium text-accent"
                                    >
                                        <i className="fa-solid fa-print" aria-hidden="true" />
                                        Print
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => downloadTransactionReceipt(transaction)}
                                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700"
                                    >
                                        <i className="fa-solid fa-download" aria-hidden="true" />
                                        PDF
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Date &amp; Time</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Reference</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Transaction Type</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Method</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Status</th>
                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {rows.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-500">No transactions yet.</td>
                            </tr>
                        ) : (
                            rows.map((transaction) => (
                                <tr key={transaction.id} className="hover:bg-gray-50">
                                    <td className="px-3 py-2 text-gray-700">
                                        <p className="font-medium text-gray-900">{formatDate(transaction.created_at)}</p>
                                        <p className="text-xs text-gray-500">{formatTime(transaction.created_at)}</p>
                                    </td>
                                    <td className="px-3 py-2 font-medium text-gray-900">{transaction.reference || '-'}</td>
                                    <td className="px-3 py-2 text-gray-700 capitalize">{transaction.transaction_type || '-'}</td>
                                    <td className="px-3 py-2 text-gray-700">{transaction.payment_method || '-'}</td>
                                    <td className={`px-3 py-2 font-semibold ${Number(transaction.amount ?? 0) < 0 ? 'text-red-600' : 'text-accent'}`}>
                                        {formatSignedAmount(transaction.amount)}
                                    </td>
                                    <td className="px-3 py-2">
                                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${statusBadgeClass(transaction.status)}`}>
                                            {transaction.status || '-'}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedTransaction(transaction)}
                                                className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                            >
                                                <i className="fa-solid fa-eye" aria-hidden="true" />
                                                View
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => printTransactionReceipt(transaction)}
                                                className="inline-flex items-center gap-1 rounded-md border border-accent px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"
                                            >
                                                <i className="fa-solid fa-print" aria-hidden="true" />
                                                Print
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => downloadTransactionReceipt(transaction)}
                                                className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                            >
                                                <i className="fa-solid fa-download" aria-hidden="true" />
                                                PDF
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );

    return (
        <>
            <Head title="Student Portal" />

            <div className="min-h-screen bg-gray-100">
                <div className="border-b border-gray-200 bg-white">
                    <div className="px-4 py-3 sm:px-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex min-w-0 items-start gap-3">
                                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-700 text-base font-semibold text-white">
                                    {studentInitial}
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate text-xl font-semibold leading-tight text-gray-900 sm:text-2xl">{fullName || 'Student User'}</p>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                                        <span className="inline-flex items-center gap-1.5">
                                            <i className="fa-regular fa-id-card" aria-hidden="true" />
                                            {auth?.user?.id_number || '-'}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <i className="fa-regular fa-envelope" aria-hidden="true" />
                                            {auth?.user?.email || '-'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <SystemNotificationPopover
                                    buttonClassName={headerIconButtonClass}
                                    notifications={notifications?.items ?? []}
                                    unreadCount={Number(notifications?.unread_count ?? 0)}
                                    markReadRouteName="student.notifications.read"
                                />

                                <button
                                    type="button"
                                    className="inline-flex h-9 w-9 min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
                                    aria-label="Logout"
                                    onClick={() => confirmPortalLogout(route('student.logout'))}
                                >
                                    <span className="inline-flex h-5 w-5 items-center justify-center leading-none">
                                        <i className="fa-solid fa-right-from-bracket text-base leading-none" aria-hidden="true" />
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 px-4 pt-1.5 sm:px-6">
                        <div className="-mb-px flex flex-nowrap items-center gap-x-3 gap-y-1 overflow-x-auto pb-1 sm:gap-x-4">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`shrink-0 border-b-2 py-2 text-sm transition-colors sm:text-base ${
                                        activeTab === tab.key
                                            ? 'border-accent font-medium text-accent'
                                            : 'border-transparent font-medium text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="space-y-4 px-4 py-4 sm:px-6">

                    {activeTab === 'overview' ? (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Fees</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.totalFees ?? 0)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Amount Paid</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.amountPaid ?? 0)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Outstanding Balance</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.outstandingBalance ?? 0)}</p>
                                </div>

                                <div className="rounded-xl border border-accent bg-accent p-4 shadow-sm sm:col-span-2 xl:col-span-1">
                                    <div className="flex items-start justify-between gap-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-white/90">Smart Card Balance</p>
                                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white">
                                            <i className="fa-solid fa-wallet text-xs" aria-hidden="true" />
                                        </span>
                                    </div>
                                    <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">{formatMoney(summary?.smartCardBalance ?? 0)}</p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Recent Transactions</h2>
                                        <p className="text-xs text-gray-500">Your latest payment activities</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('transaction-history')}
                                        className="inline-flex items-center gap-1 text-sm font-medium text-accent underline hover:text-accent/80"
                                    >
                                        <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
                                        View all
                                    </button>
                                </div>

                                {renderTransactionsTable(recentTransactions)}
                            </div>
                        </div>
                    ) : null}

                    {activeTab === 'transaction-history' ? (
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Transaction History</h2>

                            <div className="mt-4 grid gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 md:grid-cols-4">
                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                                    <input
                                        type="text"
                                        value={transactionFilters.search}
                                        onChange={(event) => setTransactionFilters((prev) => ({ ...prev, search: event.target.value }))}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Reference, type, method, status"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Date From</label>
                                    <input
                                        type="date"
                                        value={transactionFilters.dateFrom}
                                        onChange={(event) => setTransactionFilters((prev) => ({ ...prev, dateFrom: event.target.value }))}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Date To</label>
                                    <input
                                        type="date"
                                        value={transactionFilters.dateTo}
                                        onChange={(event) => setTransactionFilters((prev) => ({ ...prev, dateTo: event.target.value }))}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Transaction Type</label>
                                    <select
                                        value={transactionFilters.type}
                                        onChange={(event) => setTransactionFilters((prev) => ({ ...prev, type: event.target.value }))}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        {transactionTypeOptions.map((type) => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-2 md:self-end">
                                    <button
                                        type="button"
                                        onClick={() => setTransactionFilters({ search: '', dateFrom: '', dateTo: '', type: '' })}
                                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                                    >
                                        <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                                        Reset Filters
                                    </button>
                                </div>
                            </div>

                            {renderTransactionsTable(filteredTransactionHistory)}
                        </div>
                    ) : null}

                    {activeTab === 'financial-ledger' ? (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Fees</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.totalFees ?? 0)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Amount Paid</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.amountPaid ?? 0)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-white p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Outstanding Balance</p>
                                    <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.outstandingBalance ?? 0)}</p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                                <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Financial Ledger</h2>

                                <div className="mt-4 space-y-3 md:hidden">
                                    {financialLedger.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">
                                            No ledger entries yet.
                                        </div>
                                    ) : (
                                        financialLedger.map((entry) => (
                                            <div key={entry.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                                                <div className="flex items-start justify-between gap-3">
                                                    <p className="text-sm font-semibold text-gray-900">{formatDate(entry.or_date || entry.created_at)}</p>
                                                    <p className="text-sm font-semibold text-accent">{formatMoney(entry.balance ?? 0)}</p>
                                                </div>

                                                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                                                    <div>
                                                        <p className="font-semibold uppercase tracking-wide text-gray-500">SY</p>
                                                        <p className="mt-0.5 text-sm text-gray-800">{entry.school_year || '-'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold uppercase tracking-wide text-gray-500">Semester</p>
                                                        <p className="mt-0.5 text-sm text-gray-800">{entry.semester || '-'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold uppercase tracking-wide text-gray-500">Year Level</p>
                                                        <p className="mt-0.5 text-sm text-gray-800">{entry.year_level || '-'}</p>
                                                    </div>
                                                </div>

                                                <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm">
                                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">OR Number</p>
                                                    <p className="mt-1 font-semibold text-gray-900">{entry.or_no || '-'}</p>
                                                </div>

                                                <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                                                    <div>
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Assessment</p>
                                                        <p className="mt-0.5 text-gray-800">{formatMoney(entry.assessment ?? 0)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Payment</p>
                                                        <p className="mt-0.5 font-semibold text-gray-900">{formatMoney(entry.payment ?? 0)}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Balance</p>
                                                        <p className="mt-0.5 font-semibold text-accent">{formatMoney(entry.balance ?? 0)}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="mt-4 hidden overflow-x-auto md:block">
                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">School Year</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Semester</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Year Level</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">OR Date</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">OR No.</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Assessment</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Payment</th>
                                                <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Balance</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {financialLedger.length === 0 ? (
                                                <tr>
                                                    <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">No ledger entries yet.</td>
                                                </tr>
                                            ) : (
                                                financialLedger.map((entry) => (
                                                    <tr key={entry.id} className="align-top hover:bg-gray-50">
                                                        <td className="px-3 py-3 text-gray-700">{entry.school_year || '-'}</td>
                                                        <td className="px-3 py-3 text-gray-700">{entry.semester || '-'}</td>
                                                        <td className="px-3 py-3 text-gray-700">{entry.year_level || '-'}</td>
                                                        <td className="px-3 py-3 text-gray-700">
                                                            <p className="font-medium text-gray-900">{formatDate(entry.or_date || entry.created_at)}</p>
                                                        </td>
                                                        <td className="px-3 py-3 text-gray-700">
                                                            <p className="font-medium text-gray-900">{entry.or_no || '-'}</p>
                                                        </td>
                                                        <td className="px-3 py-3 text-gray-700">{formatMoney(entry.assessment ?? 0)}</td>
                                                        <td className="px-3 py-3 font-semibold text-gray-900">{formatMoney(entry.payment ?? 0)}</td>
                                                        <td className="px-3 py-3 font-semibold text-accent">{formatMoney(entry.balance ?? 0)}</td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            {selectedTransaction ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 p-4">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">Transaction Details</h3>
                                <p className="mt-0.5 text-xs text-gray-500">Reference: {selectedTransaction.reference || '-'}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedTransaction(null)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                aria-label="Close transaction details"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="grid gap-3 p-4 text-sm md:grid-cols-2">
                            <div className="rounded-md border border-gray-200 bg-gray-50 p-3 md:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student</p>
                                <p className="mt-1 text-sm font-semibold text-gray-900">{fullName || 'Student'}</p>
                                <p className="mt-0.5 text-xs text-gray-600">ID: {auth?.user?.id_number || '-'}</p>
                            </div>

                            <div className="rounded-md border border-gray-200 p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Transaction</p>
                                <p className="mt-1 text-sm font-semibold text-gray-900 capitalize">{selectedTransaction.transaction_type || '-'}</p>
                            </div>

                            <div className="rounded-md border border-gray-200 p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Method</p>
                                <p className="mt-1 text-sm text-gray-900">{selectedTransaction.payment_method || '-'}</p>
                            </div>

                            <div className="rounded-md border border-gray-200 p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Amount</p>
                                <p className={`mt-1 text-sm font-semibold ${Number(selectedTransaction.amount ?? 0) < 0 ? 'text-red-600' : 'text-accent'}`}>
                                    {formatSignedAmount(selectedTransaction.amount)}
                                </p>
                            </div>

                            <div className="rounded-md border border-gray-200 p-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p>
                                <span className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${statusBadgeClass(selectedTransaction.status)}`}>
                                    {selectedTransaction.status || '-'}
                                </span>
                            </div>

                            <div className="rounded-md border border-gray-200 p-3 md:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Date &amp; Time</p>
                                <p className="mt-1 text-sm text-gray-900">{formatDate(selectedTransaction.created_at)} • {formatTime(selectedTransaction.created_at)}</p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={() => printTransactionReceipt(selectedTransaction)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/10"
                            >
                                <i className="fa-solid fa-print" aria-hidden="true" />
                                Print Receipt
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedTransaction(null)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
