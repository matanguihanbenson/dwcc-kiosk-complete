import { Head, Link, usePage } from '@inertiajs/react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function StudentLedgerView() {
    const {
        student,
        summary,
        financialLedger = [],
    } = usePage().props;

    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const formatMoney = (value) => {
        const amount = Number(value ?? 0);

        return `₱${amount.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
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

    return (
        <>
            <Head title="Student Ledger" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Student Ledger"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Student Ledgers', href: route('system.student-ledgers') },
                            { label: student?.name ?? 'Ledger' },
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

                <div className="space-y-4 p-6">
                    <div className="flex items-center justify-between rounded-md border border-gray-200 bg-white p-4">
                        <Link
                            href={route('system.student-ledgers')}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                            <span>Go back to Student Ledgers</span>
                        </Link>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <div className="grid gap-4 md:grid-cols-3">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Student Name</p>
                                <p className="mt-1 text-sm font-semibold text-gray-900">{student?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">ID Number</p>
                                <p className="mt-1 text-sm text-gray-900">{student?.id_number || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                                <p className="mt-1 text-sm text-gray-900">{student?.email || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Education Level</p>
                                <p className="mt-1 text-sm text-gray-900">{student?.education_level_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Program</p>
                                <p className="mt-1 text-sm text-gray-900">{student?.program_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Year Level</p>
                                <p className="mt-1 text-sm text-gray-900">{student?.year_level || '-'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

                        <div className="rounded-md border border-gray-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Smart Card Balance</p>
                            <p className="mt-2 text-2xl font-semibold text-accent">{formatMoney(summary?.smartCardBalance ?? 0)}</p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Financial Ledger</h2>

                        <div className="mt-4 overflow-x-auto">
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
                                                <td className="px-3 py-3 text-gray-700">{formatDate(entry.or_date || entry.created_at)}</td>
                                                <td className="px-3 py-3 text-gray-700">{entry.or_no || '-'}</td>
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
            </div>
        </>
    );
}
