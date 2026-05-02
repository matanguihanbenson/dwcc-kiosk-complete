import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function StudentsManagement() {
    const { filters, students, archivedStudents, flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [showArchivedModal, setShowArchivedModal] = useState(false);
    const [archivedSearch, setArchivedSearch] = useState('');
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';
    const { data, setData } = useForm({
        search: filters?.search ?? '',
        status: filters?.status ?? '',
        rfid_binding: filters?.rfid_binding ?? '',
    });

    const updateFilters = (field, value) => {
        const nextFilters = {
            ...data,
            [field]: value,
        };

        setData(field, value);

        router.get(route('system.management.students'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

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

    const confirmArchive = async (studentId) => {
        const result = await Swal.fire({
            title: 'Archive account?',
            text: 'This will move the account to archived records.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, archive',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route('system.management.students.archive', studentId), {}, {
                preserveScroll: true,
            });
        }
    };

    const confirmActivate = async (studentId) => {
        const result = await Swal.fire({
            title: 'Activate account?',
            text: 'This account will be marked as active.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, activate',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route('system.management.students.activate', studentId), {}, {
                preserveScroll: true,
            });
        }
    };

    const confirmDeactivate = async (studentId) => {
        const result = await Swal.fire({
            title: 'Deactivate account?',
            text: 'This account will no longer be active.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, deactivate',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route('system.management.students.deactivate', studentId), {}, {
                preserveScroll: true,
            });
        }
    };

    const confirmRestore = async (studentId) => {
        const result = await Swal.fire({
            title: 'Restore account?',
            text: 'This will move the account back to active records.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, restore',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route('system.management.students.restore', studentId), {}, {
                preserveScroll: true,
            });
        }
    };

    const confirmBindRfid = async (student) => {
        const result = await Swal.fire({
            title: 'Bind Smart Card RFID',
            html: `Tap the smart card on the RFID scanner to bind it to <strong>${student.name}</strong>.`,
            input: 'text',
            inputLabel: 'RFID Number',
            inputPlaceholder: 'Tap RFID card to fill this value',
            showCancelButton: true,
            confirmButtonText: 'Bind RFID',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            preConfirm: (value) => {
                const normalized = String(value ?? '').trim();

                if (normalized === '') {
                    Swal.showValidationMessage('Tap the card first before binding.');
                    return false;
                }

                return normalized;
            },
        });

        if (!result.isConfirmed) {
            return;
        }

        router.post(route('system.management.students.bind-rfid', student.id), {
            rfid_number: result.value,
        }, {
            preserveScroll: true,
            onError: (formErrors) => {
                Swal.fire({
                    icon: 'error',
                    title: 'Bind Failed',
                    text: formErrors?.rfid_number || Object.values(formErrors ?? {})[0] || 'Unable to bind RFID. Please try again.',
                });
            },
        });
    };

    const filteredArchivedStudents = useMemo(() => {
        const keyword = archivedSearch.trim().toLowerCase();

        if (!keyword) {
            return archivedStudents ?? [];
        }

        return (archivedStudents ?? []).filter((student) => {
            const haystack = [student.name, student.id_number, student.email, student.rfid_number]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return haystack.includes(keyword);
        });
    }, [archivedStudents, archivedSearch]);

    return (
        <>
            <Head title="Student Management" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Student Management"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Management' },
                            { label: 'Students' },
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
                    <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-600">Filters</h2>

                            <div className="flex gap-2">
                                <Link
                                    href={route('system.management.students.create')}
                                    className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/20"
                                >
                                    <i className="fa-solid fa-plus text-sm" aria-hidden="true" />
                                    <span>Create New</span>
                                </Link>

                                <button
                                    type="button"
                                    onClick={() => setShowArchivedModal(true)}
                                    className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                                >
                                    <i className="fa-solid fa-box-archive text-sm" aria-hidden="true" />
                                    <span>Archived</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-4">
                            <div className="md:col-span-2">
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                                <input
                                    type="text"
                                    value={data.search}
                                    onChange={(event) => updateFilters('search', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="Name, ID number, email, or RFID"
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
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">RFID Binding</label>
                                <select
                                    value={data.rfid_binding}
                                    onChange={(event) => updateFilters('rfid_binding', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="">All</option>
                                    <option value="unbound">Unbound RFID</option>
                                    <option value="bound">Bound RFID</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">ID Number</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Email</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">RFID</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(students ?? []).length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                            No students found.
                                        </td>
                                    </tr>
                                ) : (
                                    students.map((student) => (
                                        <tr key={student.id} className="border-t border-gray-100">
                                            <td className="px-4 py-3">{student.id_number || '-'}</td>
                                            <td className="px-4 py-3 font-medium text-gray-900">{student.name}</td>
                                            <td className="px-4 py-3 text-gray-700">{student.email || '-'}</td>
                                            <td className="px-4 py-3 text-gray-700">{student.rfid_number || '-'}</td>
                                            <td className="px-4 py-3">
                                                {student.is_active ? (
                                                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Active</span>
                                                ) : (
                                                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deactivated</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2">
                                                    <Link
                                                        href={route('system.management.students.show', student.id)}
                                                        className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                    >
                                                        View
                                                    </Link>
                                                    <Link
                                                        href={route('system.management.students.edit', student.id)}
                                                        className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                    >
                                                        Edit
                                                    </Link>

                                                    {!student.rfid_number ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => confirmBindRfid(student)}
                                                            className="rounded-md border border-blue-300 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                                                        >
                                                            Bind RFID
                                                        </button>
                                                    ) : null}

                                                    {student.is_active ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => confirmDeactivate(student.id)}
                                                            className="rounded-md bg-amber-500 px-2 py-1 text-xs font-medium text-white hover:bg-amber-600"
                                                        >
                                                            Deactivate
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => confirmActivate(student.id)}
                                                                className="rounded-md bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700"
                                                            >
                                                                Activate
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => confirmArchive(student.id)}
                                                                className="rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white hover:bg-black"
                                                            >
                                                                Archive
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {showArchivedModal ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="flex h-[70vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
                            <div className="border-b border-gray-200 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="text-base font-semibold text-gray-900">Archived Student Accounts</h3>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowArchivedModal(false);
                                            setArchivedSearch('');
                                        }}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                        aria-label="Close archived modal"
                                    >
                                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                                    </button>
                                </div>

                                <div className="mt-3">
                                    <input
                                        type="text"
                                        value={archivedSearch}
                                        onChange={(event) => setArchivedSearch(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Search archived student accounts"
                                    />
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto p-4">
                                {filteredArchivedStudents.length === 0 ? (
                                    <div className="flex h-full items-center justify-center rounded-md border border-dashed border-gray-300 px-4 text-sm text-gray-500">
                                        No archived student accounts found.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {filteredArchivedStudents.map((student) => (
                                            <div key={student.id} className="flex items-center justify-between rounded-md border border-gray-200 p-3">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold text-gray-900">{student.name}</p>
                                                    <p className="truncate text-xs text-gray-500">{student.id_number || '-'} • {student.email || '-'} • {student.rfid_number || '-'}</p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => confirmRestore(student.id)}
                                                    className="ml-4 shrink-0 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent/90"
                                                >
                                                    Restore
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
