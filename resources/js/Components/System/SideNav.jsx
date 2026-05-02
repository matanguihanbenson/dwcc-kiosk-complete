import { Link, useForm, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';

export default function SideNav({ isCollapsed = false, onToggleCollapse }) {
    const { auth } = usePage().props;
    const role = auth?.system?.role ?? auth?.user?.role ?? '';
    const profileSource = auth?.system ?? auth?.user ?? null;
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
    const profileName = [
        profileSource?.firstname,
        profileSource?.middlename,
        profileSource?.lastname,
        profileSource?.suffix,
    ]
        .filter((part) => typeof part === 'string' && part.trim() !== '')
        .join(' ')
        || profileSource?.name
        || 'User';
    const profileRole = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'System User';
    const appName = import.meta.env.VITE_APP_NAME || 'Laravel';
    const isDashboardActive = route().current('system.home');
    const isAuditLogsActive = route().current('system.audit-logs');
    const isStudentsActive = route().current('system.management.students');
    const isSystemUsersActive = route().current('system.management.system-users');
    const isCollegeManagementActive = route().current('system.management.college');
    const isBasicEducationManagementActive = route().current('system.management.basic-education');
    const isSmartCardManagementActive = route().current('system.smart-card.management');
    const isSmartCardTransactionsActive = route().current('system.smart-card.transactions');
    const isSmartCardLoadingActive = route().current('system.smart-card.loading');
    const isAssessmentActive = route().current('system.assessment');
    const isStudentLedgersActive = route().current('system.student-ledgers') || route().current('system.student-ledgers.show');

    const { data, setData, put, processing, errors } = useForm({
        firstname: profileSource?.firstname ?? '',
        middlename: profileSource?.middlename ?? '',
        lastname: profileSource?.lastname ?? '',
        suffix: profileSource?.suffix ?? '',
        email: profileSource?.email ?? '',
        password: '',
        password_confirmation: '',
    });

    const normalizedRole = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'System User';

    const resetProfileForm = () => {
        setData('firstname', profileSource?.firstname ?? '');
        setData('middlename', profileSource?.middlename ?? '');
        setData('lastname', profileSource?.lastname ?? '');
        setData('suffix', profileSource?.suffix ?? '');
        setData('email', profileSource?.email ?? '');
        setData('password', '');
        setData('password_confirmation', '');
    };

    const openProfileModal = () => {
        resetProfileForm();
        setShowPassword(false);
        setShowPasswordConfirmation(false);
        setIsEditingProfile(false);
        setIsProfileModalOpen(true);
    };

    const closeProfileModal = () => {
        setIsProfileModalOpen(false);
        setIsEditingProfile(false);
        setShowPassword(false);
        setShowPasswordConfirmation(false);
    };

    const submitProfileUpdate = () => {
        if (!isEditingProfile) {
            return;
        }

        put(route('system.profile.update'), {
            preserveScroll: true,
            onSuccess: () => {
                setData('password', '');
                setData('password_confirmation', '');
                setShowPassword(false);
                setShowPasswordConfirmation(false);
                setIsEditingProfile(false);
            },
        });
    };

    const fullNameFromForm = useMemo(() => {
        return [data.firstname, data.middlename, data.lastname, data.suffix]
            .filter((part) => typeof part === 'string' && part.trim() !== '')
            .join(' ') || profileName;
    }, [data.firstname, data.middlename, data.lastname, data.suffix, profileName]);

    return (
        <>
            <aside className={`fixed left-0 top-0 z-30 flex h-screen flex-col bg-white p-4 shadow transition-all duration-200 ${isCollapsed ? 'w-20' : 'w-64'}`}>
            {isCollapsed ? (
                <div className="flex flex-col items-center">
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label="Expand sidebar"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100"
                    >
                        <i className="fa-solid fa-bars" aria-hidden="true" />
                    </button>
                    <img src="/assets/images/dwcc-logo.png" alt="DWCC Logo" className="mt-4 h-10 w-10 object-contain" />
                </div>
            ) : (
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <img src="/assets/images/dwcc-logo.png" alt="DWCC Logo" className="h-10 w-10 object-contain" />
                        <div className="flex h-10 flex-col justify-center leading-tight">
                            <h2 className="text-base font-semibold text-gray-900">{appName}</h2>
                            <p className="text-xs text-gray-500">System Portal</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label="Collapse sidebar"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100"
                    >
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                    </button>
                </div>
            )}

            <div className="my-4 border-t border-gray-200" />

            <nav className="flex-1 space-y-2 overflow-y-auto">
                {!isCollapsed ? <p className="px-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Main Menu</p> : null}

                <Link
                    href={route('system.home')}
                    className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isDashboardActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                >
                    <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                        <span className="inline-flex h-5 w-6 items-center justify-center">
                            <i className={`fa-solid fa-gauge ${isDashboardActive ? 'text-accent' : ''}`} aria-hidden="true" />
                        </span>
                        {!isCollapsed ? <span className="ml-2">Dashboard</span> : null}
                    </span>
                </Link>

                {['cashier', 'finance'].includes(role) ? (
                    <Link
                        href={route('system.student-ledgers')}
                        className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isStudentLedgersActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                    >
                        <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                            <span className="inline-flex h-5 w-6 items-center justify-center">
                                <i className={`fa-solid fa-book-open ${isStudentLedgersActive ? 'text-accent' : ''}`} aria-hidden="true" />
                            </span>
                            {!isCollapsed ? <span className="ml-2">Student Ledgers</span> : null}
                        </span>
                    </Link>
                ) : null}

                {['admin', 'cashier'].includes(role) ? (
                    <Link
                        href={route('system.audit-logs')}
                        className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isAuditLogsActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                    >
                        <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                            <span className="inline-flex h-5 w-6 items-center justify-center">
                                <i className={`fa-solid fa-clipboard-list ${isAuditLogsActive ? 'text-accent' : ''}`} aria-hidden="true" />
                            </span>
                            {!isCollapsed ? <span className="ml-2">Audit Logs</span> : null}
                        </span>
                    </Link>
                ) : null}

                {['cashier', 'finance'].includes(role) ? (
                    <Link
                        href={route('system.smart-card.transactions')}
                        className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isSmartCardTransactionsActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                    >
                        <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                            <span className="inline-flex h-5 w-6 items-center justify-center">
                                <i className={`fa-solid fa-receipt ${isSmartCardTransactionsActive ? 'text-accent' : ''}`} aria-hidden="true" />
                            </span>
                            {!isCollapsed ? <span className="ml-2">Transactions</span> : null}
                        </span>
                    </Link>
                ) : null}

                {role === 'cashier' ? (
                    <Link
                        href={route('system.assessment')}
                        className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isAssessmentActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                    >
                        <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                            <span className="inline-flex h-5 w-6 items-center justify-center">
                                <i className={`fa-solid fa-file-invoice-dollar ${isAssessmentActive ? 'text-accent' : ''}`} aria-hidden="true" />
                            </span>
                            {!isCollapsed ? <span className="ml-2">Assessment</span> : null}
                        </span>
                    </Link>
                ) : null}

                {role === 'cashier' ? (
                    <div className={isCollapsed ? 'pt-0' : 'pt-2'}>
                        {!isCollapsed ? <p className="px-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Smart Card</p> : null}
                        <div className={`${isCollapsed ? 'mt-0' : 'mt-1'} space-y-1`}>
                            <Link
                                href={route('system.smart-card.management')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isSmartCardManagementActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-address-card ${isSmartCardManagementActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">Management</span> : null}
                                </span>
                            </Link>

                            <Link
                                href={route('system.smart-card.loading')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isSmartCardLoadingActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-wallet ${isSmartCardLoadingActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">Loading</span> : null}
                                </span>
                            </Link>
                        </div>
                    </div>
                ) : null}

                {role === 'admin' ? (
                    <div className={isCollapsed ? 'pt-0' : 'pt-2'}>
                        {!isCollapsed ? <p className="px-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Management</p> : null}
                        <div className={`${isCollapsed ? 'mt-0' : 'mt-1'} space-y-1`}>
                            <Link
                                href={route('system.management.students')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isStudentsActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-user-graduate ${isStudentsActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">Student User</span> : null}
                                </span>
                            </Link>
                            <Link
                                href={route('system.management.system-users')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isSystemUsersActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-users-gear ${isSystemUsersActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">System User</span> : null}
                                </span>
                            </Link>

                            {!isCollapsed ? <p className="px-3 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Educational Management</p> : null}

                            <Link
                                href={route('system.management.college')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isCollegeManagementActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-building-columns ${isCollegeManagementActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">College</span> : null}
                                </span>
                            </Link>

                            <Link
                                href={route('system.management.basic-education')}
                                className={`block rounded-md px-3 py-2 text-sm hover:bg-gray-100 ${isBasicEducationManagementActive ? 'font-bold text-accent' : 'text-gray-700'} ${isCollapsed ? 'text-center' : ''}`}
                            >
                                <span className={`flex items-center ${isCollapsed ? 'justify-center' : ''}`}>
                                    <span className="inline-flex h-5 w-6 items-center justify-center">
                                        <i className={`fa-solid fa-school ${isBasicEducationManagementActive ? 'text-accent' : ''}`} aria-hidden="true" />
                                    </span>
                                    {!isCollapsed ? <span className="ml-2">Basic Education</span> : null}
                                </span>
                            </Link>
                        </div>
                    </div>
                ) : null}
            </nav>

            <div className="mt-4 border-t border-gray-200 pt-3">
                {isCollapsed ? (
                    <div className="flex justify-center">
                        <button
                            type="button"
                            onClick={openProfileModal}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent hover:bg-accent/20"
                            aria-label="Open profile details"
                        >
                            <i className="fa-solid fa-user" aria-hidden="true" />
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={openProfileModal}
                        className="flex w-full items-center gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-left hover:bg-gray-100"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">{profileName}</p>
                            <p className="truncate text-xs text-gray-500">{profileRole}</p>
                        </div>

                        <div className="flex shrink-0 flex-col items-center text-gray-400">
                            <i className="fa-solid fa-chevron-up text-[10px]" aria-hidden="true" />
                            <i className="fa-solid fa-chevron-down text-[10px]" aria-hidden="true" />
                        </div>
                    </button>
                )}
            </div>

            </aside>

            {isProfileModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
                        <div>
                            <div className="border-b border-gray-200 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="text-base font-semibold text-gray-900">Profile Details</h3>
                                    <button
                                        type="button"
                                        onClick={closeProfileModal}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                        aria-label="Close profile modal"
                                    >
                                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-3 p-4">
                                {isEditingProfile ? (
                                    <>
                                        <div className="grid gap-3 md:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">First Name</label>
                                                <input
                                                    type="text"
                                                    value={data.firstname}
                                                    onChange={(event) => setData('firstname', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                />
                                                {errors.firstname ? <p className="mt-1 text-xs text-red-600">{errors.firstname}</p> : null}
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Middle Name</label>
                                                <input
                                                    type="text"
                                                    value={data.middlename}
                                                    onChange={(event) => setData('middlename', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                />
                                                {errors.middlename ? <p className="mt-1 text-xs text-red-600">{errors.middlename}</p> : null}
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Last Name</label>
                                                <input
                                                    type="text"
                                                    value={data.lastname}
                                                    onChange={(event) => setData('lastname', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                />
                                                {errors.lastname ? <p className="mt-1 text-xs text-red-600">{errors.lastname}</p> : null}
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Suffix</label>
                                                <input
                                                    type="text"
                                                    value={data.suffix}
                                                    onChange={(event) => setData('suffix', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                />
                                                {errors.suffix ? <p className="mt-1 text-xs text-red-600">{errors.suffix}</p> : null}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Email</label>
                                            <input
                                                type="email"
                                                value={data.email}
                                                onChange={(event) => setData('email', event.target.value)}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                            />
                                            {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">New Password (Optional)</label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    value={data.password}
                                                    onChange={(event) => setData('password', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-accent focus:outline-none"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((value) => !value)}
                                                    className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-gray-500 hover:text-gray-700"
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                >
                                                    <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                                                </button>
                                            </div>
                                            {errors.password ? <p className="mt-1 text-xs text-red-600">{errors.password}</p> : null}
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Confirm New Password</label>
                                            <div className="relative">
                                                <input
                                                    type={showPasswordConfirmation ? 'text' : 'password'}
                                                    value={data.password_confirmation}
                                                    onChange={(event) => setData('password_confirmation', event.target.value)}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-accent focus:outline-none"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPasswordConfirmation((value) => !value)}
                                                    className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-gray-500 hover:text-gray-700"
                                                    aria-label={showPasswordConfirmation ? 'Hide confirm new password' : 'Show confirm new password'}
                                                >
                                                    <i className={`fa-solid ${showPasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="grid gap-3 md:grid-cols-2">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Full Name</p>
                                            <p className="mt-1 text-sm text-gray-900">{profileName}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Role</p>
                                            <p className="mt-1 text-sm text-gray-900">{normalizedRole}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">ID Number</p>
                                            <p className="mt-1 text-sm text-gray-900">{profileSource?.id_number || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
                                            <p className="mt-1 text-sm text-gray-900">{profileSource?.email || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Status</p>
                                            <p className="mt-1 text-sm text-gray-900">{profileSource?.is_active ? 'Active' : 'Deactivated'}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
                                {isEditingProfile ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                resetProfileForm();
                                                setIsEditingProfile(false);
                                            }}
                                            className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={submitProfileUpdate}
                                            disabled={processing}
                                            className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
                                        >
                                            Save Changes
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => confirmPortalLogout(route('system.logout'))}
                                            className="rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                                        >
                                            Logout
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingProfile(true)}
                                            className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
                                        >
                                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                                            <span>Edit Profile</span>
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
