import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function SystemUsersCreate() {
    const { flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [isEmailManuallyEdited, setIsEmailManuallyEdited] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const { data, setData, post, processing, errors } = useForm({
        firstname: '',
        middlename: '',
        lastname: '',
        suffix: '',
        id_number: '',
        email: '',
        role: 'cashier',
        password: '',
        password_confirmation: '',
        is_active: true,
    });

    const submit = (event) => {
        event.preventDefault();

        post(route('system.management.system-users.store'), {
            onError: () => {
                Swal.fire({
                    icon: 'error',
                    title: 'Creation Failed',
                    text: 'Please check the form fields and try again.',
                });
            },
        });
    };

    useEffect(() => {
        if (flash?.error) {
            Swal.fire({
                icon: 'error',
                title: 'Creation Failed',
                text: flash.error,
            });
        }
    }, [flash?.error]);

    const sanitizeNamePart = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

    const buildAutoEmail = (firstname, lastname) => {
        const first = sanitizeNamePart(firstname);
        const last = sanitizeNamePart(lastname);
        const local = `${first}${last}`;

        return local ? `${local}@dwcc.edu.ph` : '';
    };

    const updateNameAndEmail = (field, value) => {
        const nextFirstName = field === 'firstname' ? value : data.firstname;
        const nextLastName = field === 'lastname' ? value : data.lastname;

        setData(field, value);

        if (!isEmailManuallyEdited) {
            setData('email', buildAutoEmail(nextFirstName, nextLastName));
        }
    };

    return (
        <>
            <Head title="Create System User" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Create System User"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Management' },
                            { label: 'System Users', href: route('system.management.system-users') },
                            { label: 'Create' },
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
                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <Link
                            href={route('system.management.system-users')}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                            <span>Go back to System Users</span>
                        </Link>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">First Name <span className="text-red-600">*</span></label>
                                <input
                                    type="text"
                                    value={data.firstname}
                                    onChange={(event) => updateNameAndEmail('firstname', event.target.value)}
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
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Last Name <span className="text-red-600">*</span></label>
                                <input
                                    type="text"
                                    value={data.lastname}
                                    onChange={(event) => updateNameAndEmail('lastname', event.target.value)}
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

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">ID Number <span className="text-red-600">*</span></label>
                                <input
                                    type="text"
                                    value={data.id_number}
                                    onChange={(event) => setData('id_number', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                />
                                {errors.id_number ? <p className="mt-1 text-xs text-red-600">{errors.id_number}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Email <span className="text-red-600">*</span></label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(event) => {
                                        setIsEmailManuallyEdited(true);
                                        setData('email', event.target.value);
                                    }}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                />
                                {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Role <span className="text-red-600">*</span></label>
                                <select
                                    value={data.role}
                                    onChange={(event) => setData('role', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="finance">Finance</option>
                                    <option value="cashier">Cashier</option>
                                </select>
                                {errors.role ? <p className="mt-1 text-xs text-red-600">{errors.role}</p> : null}
                            </div>

                            <div className="flex items-center gap-2 pt-6">
                                <input
                                    id="is_active"
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(event) => setData('is_active', event.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-accent focus:ring-accent"
                                />
                                <label htmlFor="is_active" className="text-sm text-gray-700">Active account</label>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Password <span className="text-red-600">*</span></label>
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
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Confirm Password <span className="text-red-600">*</span></label>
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
                                        aria-label={showPasswordConfirmation ? 'Hide confirm password' : 'Show confirm password'}
                                    >
                                        <i className={`fa-solid ${showPasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="md:col-span-2">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
                                >
                                    Create System User
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
