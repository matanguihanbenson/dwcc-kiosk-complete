import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function SmartCardManagement() {
    const { smartCards = [], filters, flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [selectedCard, setSelectedCard] = useState(null);
    const [statusModalCard, setStatusModalCard] = useState(null);
    const [pendingStatus, setPendingStatus] = useState('active');
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';
    const { data, setData } = useForm({
        search: filters?.search ?? '',
        status: filters?.status ?? '',
    });

    const updateFilters = (field, value) => {
        const nextFilters = {
            ...data,
            [field]: value,
        };

        setData(field, value);

        router.get(route('system.smart-card.management'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    useEffect(() => {
        if (flash?.success) {
            Swal.fire({ icon: 'success', title: 'Success', text: flash.success });
        }
    }, [flash?.success]);

    useEffect(() => {
        if (flash?.error) {
            Swal.fire({ icon: 'error', title: 'Failed', text: flash.error });
        }
    }, [flash?.error]);

    const formatStatusLabel = (status) => {
        if (status === 'deactivated') {
            return 'Deactivated';
        }

        if (status === 'blocked') {
            return 'Blocked';
        }

        if (status === 'lost') {
            return 'Lost';
        }

        return 'Active';
    };

    const statusBadgeClass = (status) => {
        if (status === 'deactivated') {
            return 'bg-slate-200 text-slate-700';
        }

        if (status === 'blocked') {
            return 'bg-amber-100 text-amber-700';
        }

        if (status === 'lost') {
            return 'bg-red-100 text-red-700';
        }

        return 'bg-green-100 text-green-700';
    };

    const formatCategoryLabel = (category) => {
        if (category === 'payment') {
            return 'Payment';
        }

        return 'Top-up';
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

    const openStatusModal = (card) => {
        setStatusModalCard(card);
        setPendingStatus(card.smart_card_status || 'active');
    };

    const closeStatusModal = () => {
        setStatusModalCard(null);
        setPendingStatus('active');
    };

    const submitStatusUpdate = () => {
        if (!statusModalCard || !pendingStatus) {
            return;
        }

        if ((statusModalCard.smart_card_status || 'active') === pendingStatus) {
            closeStatusModal();
            return;
        }

        router.post(route('system.smart-card.management.status.update', statusModalCard.id), {
            status: pendingStatus,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                closeStatusModal();
            },
        });
    };

    const openLoadingPage = (card) => {
        setSelectedCard(null);

        router.get(route('system.smart-card.loading'), {
            id_number: card.id_number,
        });
    };

    const openTransactionsPage = (card) => {
        setSelectedCard(null);

        router.get(route('system.smart-card.transactions'), {
            search: card.id_number,
        });
    };


    return (
        <>
            <Head title="Smart Card Management" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Smart Card Management"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Smart Card' },
                            { label: 'Management' },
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
                    <div className="space-y-4">
                        <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4">
                            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-600">Filters</h2>

                            <div className="grid gap-3 md:grid-cols-3">
                                <div className="md:col-span-2">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                                    <input
                                        type="text"
                                        value={data.search}
                                        onChange={(event) => updateFilters('search', event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Student name, ID number, email, or RFID"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Status</label>
                                    <select
                                        value={data.status}
                                        onChange={(event) => updateFilters('status', event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        <option value="active">Active</option>
                                        <option value="blocked">Blocked</option>
                                        <option value="lost">Lost</option>
                                        <option value="deactivated">Deactivated</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-md border border-gray-200 bg-white p-4">
                            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Registered Smart Cards</h2>

                            <div className="mt-4 overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Student</th>
                                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">RFID Number</th>
                                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Status</th>
                                            <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {smartCards.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">No registered smart cards found.</td>
                                            </tr>
                                        ) : (
                                            smartCards.map((card) => (
                                                <tr key={card.id} className="hover:bg-gray-50">
                                                    <td className="px-3 py-2 text-gray-700">
                                                        <p className="font-medium text-gray-900">{card.name}</p>
                                                        <p className="text-xs text-gray-500">{card.id_number}</p>
                                                    </td>
                                                    <td className="px-3 py-2 text-gray-700">{card.rfid_number}</td>
                                                    <td className="px-3 py-2">
                                                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold uppercase tracking-wide ${statusBadgeClass(card.smart_card_status)}`}>
                                                            {formatStatusLabel(card.smart_card_status)}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedCard(card)}
                                                                className="inline-flex items-center gap-1.5 rounded-md border border-accent px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"
                                                            >
                                                                <i className="fa-solid fa-eye" aria-hidden="true" />
                                                                View
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => openStatusModal(card)}
                                                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                            >
                                                                <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
                                                                Status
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
            </div>

            {selectedCard ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-4xl rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 p-4">
                            <h3 className="text-base font-semibold text-gray-900">Smart Card Details</h3>
                            <button
                                type="button"
                                onClick={() => setSelectedCard(null)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                aria-label="Close smart card details"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="grid gap-4 p-4 text-sm lg:grid-cols-2">
                            <div className="space-y-3">
                                <div className="rounded-md border border-accent/20 bg-accent/5 p-4">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Smart Card Balance</p>
                                    <p className="mt-1 text-2xl font-bold text-accent">
                                        ₱{Number(selectedCard.balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student Name</p>
                                    <p className="mt-1 text-sm text-gray-900">{selectedCard.name}</p>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student ID</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedCard.id_number}</p>
                                    </div>

                                    <div className="rounded-md border border-gray-200 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p>
                                        <p className="mt-1 text-sm text-gray-900">{formatStatusLabel(selectedCard.smart_card_status)}</p>
                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                                    <p className="mt-1 text-sm text-gray-900 break-words">{selectedCard.email || '-'}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">RFID Number</p>
                                    <p className="mt-1 text-sm text-gray-900">{selectedCard.rfid_number}</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Actions</p>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        <button
                                            type="button"
                                            onClick={() => openLoadingPage(selectedCard)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-accent px-3 py-2 text-xs font-semibold text-accent hover:bg-accent/10"
                                        >
                                            <i className="fa-solid fa-wallet" aria-hidden="true" />
                                            Load Card
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => openTransactionsPage(selectedCard)}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                                        >
                                            <i className="fa-solid fa-list" aria-hidden="true" />
                                            View Transactions
                                        </button>

                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Latest Transactions</p>
                                        <span className="text-xs text-gray-400">Last 3</span>
                                    </div>

                                    {(selectedCard.latest_transactions || []).length === 0 ? (
                                        <div className="rounded-md border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500">
                                            No smart card transactions yet.
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {selectedCard.latest_transactions.map((transaction) => {
                                                const isPayment = transaction.category === 'payment';

                                                return (
                                                    <div key={transaction.id} className="flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
                                                        <div className="min-w-0">
                                                            <p className="truncate text-xs font-semibold uppercase tracking-wide text-gray-700">
                                                                {formatCategoryLabel(transaction.category)}
                                                            </p>
                                                            <p className="truncate text-xs text-gray-500">Ref: {transaction.reference_number || '-'}</p>
                                                            <p className="truncate text-[11px] text-gray-500">{formatDateTime(transaction.created_at)}</p>
                                                        </div>

                                                        <p className={`shrink-0 text-sm font-semibold ${isPayment ? 'text-red-600' : 'text-green-600'}`}>
                                                            {isPayment ? '-' : '+'}₱{Number(transaction.amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end border-t border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={() => setSelectedCard(null)}
                                className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {statusModalCard ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 p-4">
                            <h3 className="text-base font-semibold text-gray-900">Change Smart Card Status</h3>
                            <button
                                type="button"
                                onClick={closeStatusModal}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                aria-label="Close status modal"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="space-y-4 p-4">
                            <div>
                                <p className="text-sm font-semibold text-gray-900">{statusModalCard.name}</p>
                                <p className="text-xs text-gray-500">{statusModalCard.id_number} • {statusModalCard.rfid_number}</p>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Status</label>
                                <select
                                    value={pendingStatus}
                                    onChange={(event) => setPendingStatus(event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="active">Active</option>
                                    <option value="blocked">Blocked</option>
                                    <option value="lost">Lost</option>
                                    <option value="deactivated">Deactivated</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={closeStatusModal}
                                className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={submitStatusUpdate}
                                className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
                            >
                                Update Status
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
