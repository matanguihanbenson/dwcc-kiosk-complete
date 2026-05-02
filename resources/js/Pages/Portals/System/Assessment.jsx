import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function SystemAssessment() {
    const {
        assessments = [],
        filters = {},
        feeTypeOptions = [],
        flash,
    } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const {
        data: filterData,
        setData: setFilterData,
    } = useForm({
        search: filters?.search ?? '',
        fee_type: filters?.fee_type ?? '',
    });

    const {
        data,
        setData,
        post,
        processing,
        errors,
        reset,
    } = useForm({
        student_id_number: '',
        fee_type: '',
        amount: '',
        school_year: '',
        term: '',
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

    const updateFilters = (field, value) => {
        const nextFilters = {
            ...filterData,
            [field]: value,
        };

        setFilterData(field, value);

        router.get(route('system.assessment'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const resetFilters = () => {
        const nextFilters = {
            search: '',
            fee_type: '',
        };

        setFilterData(nextFilters);

        router.get(route('system.assessment'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const submitAssessment = (event) => {
        event.preventDefault();

        post(route('system.assessment.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset('student_id_number', 'fee_type', 'amount', 'school_year', 'term');
            },
        });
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

    return (
        <>
            <Head title="Assessment" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Assessment"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Assessment' },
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

                <div className="space-y-6 p-6">
                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Add Assessment Fee</h2>

                        <form onSubmit={submitAssessment} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <div className="xl:col-span-2">
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Student ID Number <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    value={data.student_id_number}
                                    onChange={(event) => setData('student_id_number', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="Enter student ID number"
                                />
                                {errors.student_id_number ? <p className="mt-1 text-xs text-red-600">{errors.student_id_number}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Fee Type <span className="text-red-500">*</span></label>
                                <select
                                    value={data.fee_type}
                                    onChange={(event) => setData('fee_type', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="">Select fee type</option>
                                    {feeTypeOptions.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                                {errors.fee_type ? <p className="mt-1 text-xs text-red-600">{errors.fee_type}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Amount <span className="text-red-500">*</span></label>
                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={data.amount}
                                    onChange={(event) => setData('amount', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="0.00"
                                />
                                {errors.amount ? <p className="mt-1 text-xs text-red-600">{errors.amount}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">School Year</label>
                                <input
                                    type="text"
                                    value={data.school_year}
                                    onChange={(event) => setData('school_year', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="e.g., 2025-2026"
                                />
                                {errors.school_year ? <p className="mt-1 text-xs text-red-600">{errors.school_year}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Term</label>
                                <input
                                    type="text"
                                    value={data.term}
                                    onChange={(event) => setData('term', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="e.g., 1st Semester"
                                />
                                {errors.term ? <p className="mt-1 text-xs text-red-600">{errors.term}</p> : null}
                            </div>

                            <div className="md:col-span-2 xl:col-span-4 flex justify-end pt-1">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? 'Saving...' : 'Add Assessment'}
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <div className="grid gap-3 rounded-md border border-gray-200 bg-gray-50 p-3 md:grid-cols-3">
                            <div className="md:col-span-2">
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                                <input
                                    type="text"
                                    value={filterData.search}
                                    onChange={(event) => updateFilters('search', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="Student ID/name, school year, term, or fee"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Fee Type</label>
                                <select
                                    value={filterData.fee_type}
                                    onChange={(event) => updateFilters('fee_type', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="">All</option>
                                    {feeTypeOptions.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="md:col-span-3">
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

                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Student</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Fee Type</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">School Year</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Term</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Cashier</th>
                                        <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-gray-500">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {assessments.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-500">No assessment records yet.</td>
                                        </tr>
                                    ) : (
                                        assessments.map((assessment) => (
                                            <tr key={assessment.id} className="hover:bg-gray-50">
                                                <td className="px-3 py-2 text-gray-700">
                                                    <p className="font-medium text-gray-900">{assessment.student_name}</p>
                                                    <p className="text-xs text-gray-500">{assessment.student_id_number}</p>
                                                    {assessment.description ? <p className="text-xs text-gray-500">{assessment.description}</p> : null}
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">{assessment.fee_type_label}</td>
                                                <td className="px-3 py-2 font-semibold text-accent">
                                                    ₱{Number(assessment.amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">{assessment.school_year || '-'}</td>
                                                <td className="px-3 py-2 text-gray-700">{assessment.term || '-'}</td>
                                                <td className="px-3 py-2 text-gray-700">{assessment.cashier_name || '-'}</td>
                                                <td className="px-3 py-2 text-gray-700">{formatDateTime(assessment.created_at)}</td>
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