import { Head, Link, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { useEffect } from 'react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function StudentsView() {
    const { student, flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    useEffect(() => {
        if (flash?.success) {
            Swal.fire({
                icon: 'success',
                title: 'Success',
                text: flash.success,
            });
        }
    }, [flash?.success]);

    return (
        <>
            <Head title="View Student" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="View Student"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Management' },
                            { label: 'Students', href: route('system.management.students') },
                            { label: student?.name ?? 'View' },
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
                            href={route('system.management.students')}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                            <span>Go back to Students</span>
                        </Link>

                        <Link
                            href={route('system.management.students.edit', student.id)}
                            className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
                        >
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                            <span>Edit Account</span>
                        </Link>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">First Name</p>
                                <p className="mt-1 text-sm text-gray-900">{student.firstname || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Middle Name</p>
                                <p className="mt-1 text-sm text-gray-900">{student.middlename || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Last Name</p>
                                <p className="mt-1 text-sm text-gray-900">{student.lastname || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Suffix</p>
                                <p className="mt-1 text-sm text-gray-900">{student.suffix || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">ID Number</p>
                                <p className="mt-1 text-sm text-gray-900">{student.id_number || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                                <p className="mt-1 text-sm text-gray-900">{student.email || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">RFID Number</p>
                                <p className="mt-1 text-sm text-gray-900">{student.rfid_number || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Education Level</p>
                                <p className="mt-1 text-sm text-gray-900">{student.education_level_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">School/College</p>
                                <p className="mt-1 text-sm text-gray-900">
                                    {student.college_name
                                        ? `${student.college_name}${student.college_code_name ? ` (${student.college_code_name})` : ''}`
                                        : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Program</p>
                                <p className="mt-1 text-sm text-gray-900">
                                    {student.program_name
                                        ? `${student.program_name}${student.program_code_name ? ` (${student.program_code_name})` : ''}`
                                        : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Year Level</p>
                                <p className="mt-1 text-sm text-gray-900">{student.year_level_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Grade Level</p>
                                <p className="mt-1 text-sm text-gray-900">{student.grade_level_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Strand</p>
                                <p className="mt-1 text-sm text-gray-900">
                                    {student.strand_name
                                        ? `${student.strand_name}${student.strand_code_name ? ` (${student.strand_code_name})` : ''}`
                                        : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Section</p>
                                <p className="mt-1 text-sm text-gray-900">{student.section_name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p>
                                <p className="mt-1 text-sm text-gray-900">{student.is_active ? 'Active' : 'Deactivated'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Created At</p>
                                <p className="mt-1 text-sm text-gray-900">{student.created_at || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Updated At</p>
                                <p className="mt-1 text-sm text-gray-900">{student.updated_at || '-'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
