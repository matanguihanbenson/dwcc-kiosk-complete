import { Head, router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { printReceiptTemplate } from '@/utils/receiptPrinter';

export default function KioskPaymentStatus() {
    const {
        student = {},
        payment = {},
    } = usePage().props;

    const formatMoney = (value) => {
        return `₱ ${Number(value ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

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

    const status = String(payment?.status || 'pending').toLowerCase();
    const isSuccess = Boolean(payment?.is_success);

    const statusClass = (() => {
        if (status === 'success' || status === 'paid') {
            return 'bg-green-100 text-green-700 border-green-200';
        }

        if (status === 'pending') {
            return 'bg-amber-100 text-amber-700 border-amber-200';
        }

        if (status === 'cancelled') {
            return 'bg-gray-100 text-gray-700 border-gray-200';
        }

        return 'bg-red-100 text-red-700 border-red-200';
    })();

    const printReceipt = () => {
        if (!isSuccess) {
            Swal.fire({
                icon: 'warning',
                title: 'Receipt Unavailable',
                text: 'Receipt is only available for successful payments.',
                confirmButtonColor: '#18392b',
            });
            return;
        }

        printReceiptTemplate({
            receiptTitle: 'Online Payment Receipt',
            sections: [
                [
                    { label: 'Reference No', value: payment?.reference_number || '-' },
                    { label: 'Student', value: student?.name || '-' },
                    { label: 'Student ID', value: student?.id_number || '-' },
                ],
                [
                    { label: 'Method', value: payment?.payment_method || 'QRPh via PayMongo' },
                    { label: 'Amount Paid', value: formatMoney(payment?.paid_amount ?? 0), emphasis: true },
                    { label: 'Balance Left', value: formatMoney(payment?.balance_left ?? 0), emphasis: true },
                ],
                [
                    { label: 'Status', value: payment?.status_label || 'Pending' },
                    { label: 'Created At', value: formatDateTime(payment?.created_at) },
                    { label: 'Paid At', value: formatDateTime(payment?.paid_at) },
                ],
            ],
            footerText: 'Thank you for your payment.',
        });
    };

    return (
        <>
            <Head title="Payment Status" />

            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-6 sm:px-6">
                <div className="mx-auto w-full max-w-3xl rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">Online Payment Status</h1>
                            <p className="mt-1 text-sm text-gray-500">Review your PayMongo checkout payment result.</p>
                        </div>

                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusClass}`}>
                            {payment?.status_label || 'Pending'}
                        </span>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Reference Number</p>
                            <p className="mt-1 text-sm font-semibold text-gray-900">{payment?.reference_number || '-'}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Method</p>
                            <p className="mt-1 text-sm font-semibold text-gray-900">{payment?.payment_method || 'QRPh via PayMongo Checkout'}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Requested Amount</p>
                            <p className="mt-1 text-xl font-bold text-gray-900">{formatMoney(payment?.requested_amount ?? 0)}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Amount Paid</p>
                            <p className="mt-1 text-xl font-bold text-accent">{formatMoney(payment?.paid_amount ?? 0)}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 p-3 sm:col-span-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Balance Left</p>
                            <p className="mt-1 text-2xl font-bold text-gray-900">{formatMoney(payment?.balance_left ?? 0)}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Created At</p>
                            <p className="mt-1 text-sm text-gray-900">{formatDateTime(payment?.created_at)}</p>
                        </div>

                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Paid At</p>
                            <p className="mt-1 text-sm text-gray-900">{formatDateTime(payment?.paid_at)}</p>
                        </div>
                    </div>

                    {payment?.sync_error ? (
                        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                            {payment.sync_error}
                        </div>
                    ) : null}

                    <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => router.visit(route('kiosk.home'))}
                            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-house" aria-hidden="true" />
                            Back to Home
                        </button>

                        <button
                            type="button"
                            onClick={printReceipt}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#18392b] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f2419]"
                        >
                            <i className="fa-solid fa-print" aria-hidden="true" />
                            Print Receipt
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
