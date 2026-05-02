import { Head, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function SmartCardLoading() {
    const { flash, recentTransactions = [], initialStudentIdNumber = '' } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';
    const [lookupStudent, setLookupStudent] = useState(null);
    const [lookupError, setLookupError] = useState('');
    const [isLookupLoading, setIsLookupLoading] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        student_id_number: initialStudentIdNumber || '',
        amount: '',
    });

    useEffect(() => {
        if (flash?.success) {
            Swal.fire({
                icon: 'success',
                title: 'Success',
                text: flash.success,
            });
        }
    }, [flash?.success]);

    useEffect(() => {
        if (flash?.error) {
            Swal.fire({
                icon: 'error',
                title: 'Failed',
                text: flash.error,
            });
        }
    }, [flash?.error]);

    const submitLoading = (event) => {
        event.preventDefault();

        post(route('system.smart-card.loading.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset('student_id_number', 'amount');
                setLookupStudent(null);
                setLookupError('');
                setIsLookupLoading(false);
            },
        });
    };

    const performStudentLookup = async (rawIdNumber) => {
        const idNumber = rawIdNumber?.trim() ?? '';

        if (idNumber === '') {
            setLookupStudent(null);
            setLookupError('');
            return;
        }

        setIsLookupLoading(true);

        try {
            const response = await window.axios.get(route('system.smart-card.loading.student-lookup'), {
                params: { id_number: idNumber },
            });

            if (response?.data?.exists && response?.data?.student) {
                setLookupStudent(response.data.student);
                setLookupError('');
            } else {
                setLookupStudent(null);
                setLookupError('ID number does not exist');
            }
        } catch {
            setLookupStudent(null);
            setLookupError('ID number does not exist');
        } finally {
            setIsLookupLoading(false);
        }
    };

    const handleStudentLookupBlur = async () => {
        await performStudentLookup(data.student_id_number);
    };

    useEffect(() => {
        if (!initialStudentIdNumber) {
            return;
        }

        setData('student_id_number', initialStudentIdNumber);
        performStudentLookup(initialStudentIdNumber);
    }, [initialStudentIdNumber]);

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

    return (
        <>
            <Head title="Smart Card Loading" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Smart Card Loading"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Smart Card' },
                            { label: 'Loading' },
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

                <div className="grid gap-6 p-6 lg:grid-cols-3">
                    <div className="rounded-md border border-gray-200 bg-white p-4 lg:col-span-1">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Load Smart Card</h2>

                        <form onSubmit={submitLoading} className="mt-4 space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Student ID Number <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    value={data.student_id_number}
                                    onChange={(event) => {
                                        setData('student_id_number', event.target.value);
                                        setLookupStudent(null);
                                        setLookupError('');
                                    }}
                                    onBlur={handleStudentLookupBlur}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="Enter student ID number"
                                />
                                {errors.student_id_number ? <p className="mt-1 text-xs text-red-600">{errors.student_id_number}</p> : null}
                                {!errors.student_id_number && lookupError ? <p className="mt-1 text-xs font-semibold text-red-600">{lookupError}</p> : null}
                                {isLookupLoading ? <p className="mt-1 text-xs text-gray-500">Checking ID number...</p> : null}

                                {lookupStudent ? (
                                    <div className="mt-3 rounded-md border border-gray-200 bg-gray-50 p-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student Details</p>
                                        <dl className="mt-2 space-y-1 text-xs">
                                            <div className="grid grid-cols-[48px_1fr] gap-2">
                                                <dt className="font-semibold text-gray-600">Name:</dt>
                                                <dd className="text-gray-900 break-words">{lookupStudent.name}</dd>
                                            </div>
                                            <div className="grid grid-cols-[48px_1fr] gap-2">
                                                <dt className="font-semibold text-gray-600">ID:</dt>
                                                <dd className="text-gray-700 break-words">{lookupStudent.id_number}</dd>
                                            </div>
                                            <div className="grid grid-cols-[48px_1fr] gap-2">
                                                <dt className="font-semibold text-gray-600">Email:</dt>
                                                <dd className="text-gray-700 break-words">{lookupStudent.email || '-'}</dd>
                                            </div>
                                            <div className="grid grid-cols-[48px_1fr] gap-2">
                                                <dt className="font-semibold text-gray-600">RFID:</dt>
                                                <dd className="text-gray-700 break-words">{lookupStudent.rfid_number || '-'}</dd>
                                            </div>
                                        </dl>
                                    </div>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Amount <span className="text-red-500">*</span></label>
                                <input
                                    type="number"
                                    min="1"
                                    step="0.01"
                                    value={data.amount}
                                    onChange={(event) => setData('amount', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="0.00"
                                />
                                {errors.amount ? <p className="mt-1 text-xs text-red-600">{errors.amount}</p> : null}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing ? 'Saving...' : 'Load Smart Card'}
                            </button>
                        </form>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4 lg:col-span-2">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Recent Loading Transactions</h2>
                            <a
                                href={route('system.smart-card.transactions')}
                                className="text-sm font-medium text-accent underline hover:text-accent/80"
                            >
                                View All
                            </a>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Reference</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Student</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {recentTransactions.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">No smart card loading transactions yet.</td>
                                        </tr>
                                    ) : (
                                        recentTransactions.map((transaction) => (
                                            <tr key={transaction.id} className="hover:bg-gray-50">
                                                <td className="px-3 py-2 text-gray-700">{transaction.reference_number}</td>
                                                <td className="px-3 py-2 text-gray-700">
                                                    <p className="font-medium text-gray-900">{transaction.student_name}</p>
                                                    <p className="text-xs text-gray-500">{transaction.student_id_number}</p>
                                                </td>
                                                <td className="px-3 py-2 font-semibold text-accent">
                                                    ₱{Number(transaction.amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">{formatDateTime(transaction.created_at)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
