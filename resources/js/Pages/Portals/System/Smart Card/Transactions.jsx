import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { printReceiptTemplate } from '@/utils/receiptPrinter';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function SmartCardTransactions() {
    const { transactions = [], filters } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const formatDateTime = (value) => {
        if (!value) {
            return '-';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '-';
        }

        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };

    const formatCategoryLabel = (category) => {
        if (category === 'payment') {
            return 'Payment';
        }

        return 'Top-up';
    };

    const formatTransactionLabel = (transaction) => {
        if (transaction?.transaction_label) {
            return transaction.transaction_label;
        }

        return formatCategoryLabel(transaction?.category);
    };

    const formatPaymentMethod = (transaction) => {
        if (transaction?.payment_method) {
            return transaction.payment_method;
        }

        if (transaction?.category === 'payment') {
            return 'Smart Card';
        }

        return 'Cashier Loading';
    };

    const formatMoney = (value) => {
        return `₱${Number(value ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const formatOptionalMoney = (value) => {
        if (value === null || value === undefined || value === '') {
            return '-';
        }

        return formatMoney(value);
    };

    const statusBadgeClass = (status) => {
        const normalized = String(status || '').toLowerCase();

        if (['success', 'paid', 'completed'].includes(normalized)) {
            return 'bg-green-100 text-green-700';
        }

        if (['pending', 'active'].includes(normalized)) {
            return 'bg-amber-100 text-amber-700';
        }

        return 'bg-gray-100 text-gray-700';
    };

    const formatRoleLabel = (role) => {
        if (!role) {
            return 'Cashier';
        }

        return role
            .split('_')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
    };

    const formatReceiptDate = (value) => {
        if (!value) {
            return '-';
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return '-';
        }

        return date.toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const formatReceiptTime = (value) => {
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

    const printReceipt = (transaction) => {
        const amountText = Number(transaction.amount ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        const typeText = formatTransactionLabel(transaction);
        const dateText = formatReceiptDate(transaction.created_at);
        const timeText = formatReceiptTime(transaction.created_at);
        const paidAmountText = Number(transaction.paid_amount ?? transaction.amount ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        printReceiptTemplate({
            receiptTitle: transaction.source === 'online' ? 'Online Payment Receipt' : 'Smart Card Receipt',
            sections: [
                [
                    { label: 'Reference No', value: transaction.reference_number || '-' },
                    { label: 'Student Name', value: transaction.student_name || '-' },
                    { label: 'Student ID', value: transaction.student_id_number || '-' },
                ],
                [
                    { label: 'Transaction', value: typeText },
                    { label: 'Method', value: formatPaymentMethod(transaction) },
                    { label: 'Status', value: transaction.status || '-' },
                    { label: 'Amount', value: `PHP ${amountText}`, emphasis: true },
                    { label: 'Paid Amount', value: `PHP ${paidAmountText}` },
                ],
                [
                    { label: 'Date', value: dateText },
                    { label: 'Time', value: timeText },
                    { label: 'Cashier', value: transaction.cashier_name || '-' },
                ],
            ],
            footerText: 'Thank you for your transaction!',
        });
    };

    const { data, setData } = useForm({
        search: filters?.search ?? '',
        category: filters?.category ?? '',
        date_from: filters?.date_from ?? '',
        date_to: filters?.date_to ?? '',
    });

    const updateFilters = (field, value) => {
        const nextFilters = {
            ...data,
            [field]: value,
        };

        setData(field, value);

        router.get(route('system.smart-card.transactions'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        const nextFilters = {
            search: '',
            category: '',
            date_from: '',
            date_to: '',
        };

        setData(nextFilters);

        router.get(route('system.smart-card.transactions'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title="Transactions" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Transactions"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Transactions' },
                        ]}
                        actions={(
                            <>
                                <SystemNotificationPopover buttonClassName={headerIconButtonClass} />

                                <button
                                    type="button"
                                    className={headerIconButtonClass}
                                    aria-label="Logout"
                                    onClick={() => confirmPortalLogout(route('system.logout'))}
                                >
                                    <span className="inline-flex h-5 w-5 items-center justify-center leading-none">
                                        <i className="fa-solid fa-right-from-bracket text-base leading-none" aria-hidden="true" />
                                    </span>
                                </button>
                            </>
                        )}
                    />
                </div>

                <div className="p-6">
                    <div className="mb-4 grid gap-3 rounded-md border border-gray-200 bg-white p-4 md:grid-cols-4">
                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                            <input
                                type="text"
                                value={data.search}
                                onChange={(event) => updateFilters('search', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                placeholder="Reference, student, checkout IDs, or cashier"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Category</label>
                            <select
                                value={data.category}
                                onChange={(event) => updateFilters('category', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            >
                                <option value="">All</option>
                                <option value="top_up">Top-up</option>
                                <option value="payment">Payment</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Date From</label>
                            <input
                                type="date"
                                value={data.date_from}
                                onChange={(event) => updateFilters('date_from', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Date To</label>
                            <input
                                type="date"
                                value={data.date_to}
                                onChange={(event) => updateFilters('date_to', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            />
                        </div>

                        <div className="md:col-span-1 md:self-end">
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                <i className="fa-solid fa-rotate-left" aria-hidden="true" />
                                Reset
                            </button>
                        </div>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Transactions</h2>

                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Reference</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Student</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Transaction</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Date</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {transactions.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-3 py-8 text-center text-sm text-gray-500">No transactions yet.</td>
                                        </tr>
                                    ) : (
                                        transactions.map((transaction) => (
                                            <tr key={transaction.id} className="hover:bg-gray-50">
                                                <td className="px-3 py-2 text-gray-700">{transaction.reference_number}</td>
                                                <td className="px-3 py-2 text-gray-700">
                                                    <p className="font-medium text-gray-900">{transaction.student_name}</p>
                                                    <p className="text-xs text-gray-500">{transaction.student_id_number}</p>
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">
                                                    <p className="font-medium text-gray-900">{formatTransactionLabel(transaction)}</p>
                                                    <p className="text-xs text-gray-500">{formatPaymentMethod(transaction)}</p>
                                                </td>
                                                <td className="px-3 py-2 font-semibold text-accent">
                                                    {formatMoney(transaction.amount)}
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">{formatDateTime(transaction.created_at)}</td>
                                                <td className="px-3 py-2 text-gray-700">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedTransaction(transaction)}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-accent px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"
                                                        >
                                                            <i className="fa-solid fa-eye" aria-hidden="true" />
                                                            View
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => printReceipt(transaction)}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                        >
                                                            <i className="fa-solid fa-print" aria-hidden="true" />
                                                            Print
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {selectedTransaction ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 p-4">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">Transaction Details</h3>
                                <p className="mt-0.5 text-xs text-gray-500">Reference: {selectedTransaction.reference_number}</p>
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

                        <div className="grid gap-4 overflow-y-auto p-4 text-sm lg:grid-cols-2">
                            <div className="space-y-3">
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student</p>
                                    <p className="mt-1 text-sm font-semibold text-gray-900">{selectedTransaction.student_name}</p>
                                    <p className="mt-0.5 text-xs text-gray-600">ID: {selectedTransaction.student_id_number}</p>
                                    {selectedTransaction.student_email ? <p className="mt-0.5 text-xs text-gray-600">Email: {selectedTransaction.student_email}</p> : null}
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Transaction</p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">{formatTransactionLabel(selectedTransaction)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Method</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatPaymentMethod(selectedTransaction)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Source</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedTransaction.source_label || '-'}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p>
                                        <span className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${statusBadgeClass(selectedTransaction.status)}`}>
                                            {selectedTransaction.status || '-'}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Requested Amount</p>
                                        <p className="mt-1 text-sm font-semibold text-accent">{formatMoney(selectedTransaction.amount)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Paid Amount</p>
                                        <p className="mt-1 text-sm font-semibold text-gray-900">{formatOptionalMoney(selectedTransaction.paid_amount)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Outstanding Before</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatOptionalMoney(selectedTransaction.outstanding_before)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Outstanding After</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatOptionalMoney(selectedTransaction.outstanding_after)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Created At</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatDateTime(selectedTransaction.created_at)}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Paid At</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatDateTime(selectedTransaction.paid_at)}</p>
                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Processed by</p>
                                    <p className="mt-1 text-sm text-gray-900">{selectedTransaction.cashier_name || '-'}</p>
                                    <p className="mt-0.5 text-xs text-gray-600">ID: {selectedTransaction.cashier_id_number || '-'}</p>
                                    <p className="mt-0.5 text-xs text-gray-600">{formatRoleLabel(selectedTransaction.cashier_role)}</p>
                                </div>

                                {selectedTransaction.source === 'online' ? (
                                    <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">PayMongo Details</p>
                                        <div className="mt-2 grid gap-2 text-xs text-gray-700 sm:grid-cols-2">
                                            <p>Checkout Session: <span className="font-medium text-gray-900">{selectedTransaction.paymongo_checkout_session_id || '-'}</span></p>
                                            <p>Checkout Status: <span className="font-medium text-gray-900">{selectedTransaction.checkout_status || '-'}</span></p>
                                            <p>Payment Intent: <span className="font-medium text-gray-900">{selectedTransaction.paymongo_payment_intent_id || '-'}</span></p>
                                            <p>Payment ID: <span className="font-medium text-gray-900">{selectedTransaction.paymongo_payment_id || '-'}</span></p>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={() => printReceipt(selectedTransaction)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent hover:bg-accent/10"
                            >
                                <i className="fa-solid fa-print" aria-hidden="true" />
                                Print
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
