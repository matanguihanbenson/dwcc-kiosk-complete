import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function CollegeManagement() {
    const { colleges = [], programs = [], yearLevels = [], flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [activeTab, setActiveTab] = useState('schools');
    const [schoolSearch, setSchoolSearch] = useState('');
    const [programSearch, setProgramSearch] = useState('');
    const [yearLevelSearch, setYearLevelSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        code_name: '',
        college_id: '',
    });
    const [formError, setFormError] = useState('');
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

    useEffect(() => {
        if (flash?.error) {
            Swal.fire({
                icon: 'error',
                title: 'Failed',
                text: flash.error,
            });
        }
    }, [flash?.error]);

    const filteredSchools = useMemo(() => {
        const keyword = schoolSearch.trim().toLowerCase();

        if (!keyword) {
            return colleges;
        }

        return colleges.filter((school) => [school.name, school.code_name].filter(Boolean).join(' ').toLowerCase().includes(keyword));
    }, [colleges, schoolSearch]);

    const filteredPrograms = useMemo(() => {
        const keyword = programSearch.trim().toLowerCase();

        if (!keyword) {
            return programs;
        }

        return programs.filter((program) => [program.name, program.college_name].filter(Boolean).join(' ').toLowerCase().includes(keyword));
    }, [programs, programSearch]);

    const filteredYearLevels = useMemo(() => {
        const keyword = yearLevelSearch.trim().toLowerCase();

        if (!keyword) {
            return yearLevels;
        }

        return yearLevels.filter((yearLevel) => [yearLevel.name].filter(Boolean).join(' ').toLowerCase().includes(keyword));
    }, [yearLevels, yearLevelSearch]);

    const activeColleges = useMemo(
        () => colleges.filter((college) => college.is_active),
        [colleges],
    );

    const closeModal = () => {
        setIsModalOpen(false);
        setModalMode(null);
        setEditingId(null);
        setFormData({ name: '', code_name: '', college_id: '' });
        setFormError('');
    };

    const openCreateSchoolModal = () => {
        setModalMode('create-school');
        setEditingId(null);
        setFormData({ name: '', code_name: '', college_id: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    const openEditSchoolModal = (school) => {
        setModalMode('edit-school');
        setEditingId(school.id);
        setFormData({ name: school.name ?? '', code_name: school.code_name ?? '', college_id: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    const openCreateProgramModal = () => {
        if (activeColleges.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'No Active Schools',
                text: 'Activate or create a school/college first before creating a program.',
            });
            return;
        }

        setModalMode('create-program');
        setEditingId(null);
        setFormData({
            name: '',
            code_name: '',
            college_id: String(activeColleges[0].id),
        });
        setFormError('');
        setIsModalOpen(true);
    };

    const openEditProgramModal = (program) => {
        setModalMode('edit-program');
        setEditingId(program.id);
        setFormData({
            name: program.name ?? '',
            code_name: program.code_name ?? '',
            college_id: String(program.college_id ?? ''),
        });
        setFormError('');
        setIsModalOpen(true);
    };

    const openCreateYearLevelModal = () => {
        setModalMode('create-year-level');
        setEditingId(null);
        setFormData({ name: '', code_name: '', college_id: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    const openEditYearLevelModal = (yearLevel) => {
        setModalMode('edit-year-level');
        setEditingId(yearLevel.id);
        setFormData({ name: yearLevel.name ?? '', code_name: '', college_id: '' });
        setFormError('');
        setIsModalOpen(true);
    };

    const submitModal = (event) => {
        event.preventDefault();

        const trimmedName = formData.name.trim();
        const trimmedCodeName = formData.code_name.trim();

        if (!trimmedName) {
            setFormError('Name is required.');
            return;
        }

        if (modalMode === 'create-school') {
            router.post(route('system.management.college.schools.store'), {
                name: trimmedName,
                code_name: trimmedCodeName || null,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        if (modalMode === 'edit-school' && editingId) {
            router.put(route('system.management.college.schools.update', editingId), {
                name: trimmedName,
                code_name: trimmedCodeName || null,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        if (modalMode === 'create-program') {
            if (!formData.college_id) {
                setFormError('School/College is required.');
                return;
            }

            router.post(route('system.management.college.programs.store'), {
                college_id: formData.college_id,
                name: trimmedName,
                code_name: trimmedCodeName || null,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        if (modalMode === 'edit-program' && editingId) {
            if (!formData.college_id) {
                setFormError('School/College is required.');
                return;
            }

            router.put(route('system.management.college.programs.update', editingId), {
                college_id: formData.college_id,
                name: trimmedName,
                code_name: trimmedCodeName || null,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        if (modalMode === 'create-year-level') {
            router.post(route('system.management.college.year-levels.store'), {
                name: trimmedName,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        if (modalMode === 'edit-year-level' && editingId) {
            router.put(route('system.management.college.year-levels.update', editingId), {
                name: trimmedName,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        }
    };

    const confirmToggleSchool = async (school) => {
        const isDeactivating = school.is_active;
        const actionText = isDeactivating ? 'Deactivate' : 'Activate';
        const routeName = isDeactivating
            ? 'system.management.college.schools.deactivate'
            : 'system.management.college.schools.activate';

        const result = await Swal.fire({
            title: `${actionText} school/college?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: `Yes, ${actionText.toLowerCase()}`,
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route(routeName, school.id), {}, { preserveScroll: true });
        }
    };

    const confirmToggleProgram = async (program) => {
        const isDeactivating = program.is_active;
        const actionText = isDeactivating ? 'Deactivate' : 'Activate';
        const routeName = isDeactivating
            ? 'system.management.college.programs.deactivate'
            : 'system.management.college.programs.activate';

        const result = await Swal.fire({
            title: `${actionText} program?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: `Yes, ${actionText.toLowerCase()}`,
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route(routeName, program.id), {}, { preserveScroll: true });
        }
    };

    const confirmToggleYearLevel = async (yearLevel) => {
        const isDeactivating = yearLevel.is_active;
        const actionText = isDeactivating ? 'Deactivate' : 'Activate';
        const routeName = isDeactivating
            ? 'system.management.college.year-levels.deactivate'
            : 'system.management.college.year-levels.activate';

        const result = await Swal.fire({
            title: `${actionText} year level?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: `Yes, ${actionText.toLowerCase()}`,
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route(routeName, yearLevel.id), {}, { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title="College Management" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="College Management"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Educational Management' },
                            { label: 'College' },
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
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveTab('schools')}
                                className={`rounded-md px-3 py-2 text-sm font-medium ${activeTab === 'schools' ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                            >
                                Schools
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('programs')}
                                className={`rounded-md px-3 py-2 text-sm font-medium ${activeTab === 'programs' ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                            >
                                Programs
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('year-levels')}
                                className={`rounded-md px-3 py-2 text-sm font-medium ${activeTab === 'year-levels' ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                            >
                                Year Levels
                            </button>
                        </div>
                    </div>

                    {activeTab === 'schools' ? (
                        <div className="rounded-md border border-gray-200 bg-white p-4">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                                <div className="w-full max-w-md">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search Schools</label>
                                    <input
                                        type="text"
                                        value={schoolSearch}
                                        onChange={(event) => setSchoolSearch(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Search school/college name"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={openCreateSchoolModal}
                                    className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/20"
                                >
                                    <i className="fa-solid fa-plus" aria-hidden="true" />
                                    <span>Create School</span>
                                </button>
                            </div>

                            <div className="overflow-x-auto rounded-md border border-gray-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">School/College</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Code Name</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredSchools.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">No schools found.</td>
                                            </tr>
                                        ) : filteredSchools.map((school) => (
                                            <tr key={school.id} className="border-t border-gray-100">
                                                <td className="px-4 py-3 font-medium text-gray-900">{school.name}</td>
                                                <td className="px-4 py-3 text-gray-700">{school.code_name || '-'}</td>
                                                <td className="px-4 py-3">
                                                    {school.is_active ? (
                                                        <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Active</span>
                                                    ) : (
                                                        <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deactivated</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditSchoolModal(school)}
                                                            className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                        >
                                                            Update
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => confirmToggleSchool(school)}
                                                            className={`rounded-md px-2 py-1 text-xs font-medium text-white ${school.is_active ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-600 hover:bg-green-700'}`}
                                                        >
                                                            {school.is_active ? 'Deactivate' : 'Activate'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}

                    {activeTab === 'programs' ? (
                        <div className="rounded-md border border-gray-200 bg-white p-4">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                                <div className="w-full max-w-md">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search Programs</label>
                                    <input
                                        type="text"
                                        value={programSearch}
                                        onChange={(event) => setProgramSearch(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Search program or school/college"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={openCreateProgramModal}
                                    className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/20"
                                >
                                    <i className="fa-solid fa-plus" aria-hidden="true" />
                                    <span>Create Program</span>
                                </button>
                            </div>

                            <div className="overflow-x-auto rounded-md border border-gray-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Program</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Code Name</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">School/College</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredPrograms.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No programs found.</td>
                                            </tr>
                                        ) : filteredPrograms.map((program) => (
                                            <tr key={program.id} className="border-t border-gray-100">
                                                <td className="px-4 py-3 font-medium text-gray-900">{program.name}</td>
                                                <td className="px-4 py-3 text-gray-700">{program.code_name || '-'}</td>
                                                <td className="px-4 py-3 text-gray-700">{program.college_name || '-'}</td>
                                                <td className="px-4 py-3">
                                                    {program.is_active ? (
                                                        <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Active</span>
                                                    ) : (
                                                        <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deactivated</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditProgramModal(program)}
                                                            className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                        >
                                                            Update
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => confirmToggleProgram(program)}
                                                            className={`rounded-md px-2 py-1 text-xs font-medium text-white ${program.is_active ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-600 hover:bg-green-700'}`}
                                                        >
                                                            {program.is_active ? 'Deactivate' : 'Activate'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}

                    {activeTab === 'year-levels' ? (
                        <div className="rounded-md border border-gray-200 bg-white p-4">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                                <div className="w-full max-w-md">
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search Year Levels</label>
                                    <input
                                        type="text"
                                        value={yearLevelSearch}
                                        onChange={(event) => setYearLevelSearch(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        placeholder="Search year level"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={openCreateYearLevelModal}
                                    className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/20"
                                >
                                    <i className="fa-solid fa-plus" aria-hidden="true" />
                                    <span>Create Year Level</span>
                                </button>
                            </div>

                            <div className="overflow-x-auto rounded-md border border-gray-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Year Level</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredYearLevels.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="px-4 py-8 text-center text-gray-500">No year levels found.</td>
                                            </tr>
                                        ) : filteredYearLevels.map((yearLevel) => (
                                            <tr key={yearLevel.id} className="border-t border-gray-100">
                                                <td className="px-4 py-3 font-medium text-gray-900">{yearLevel.name}</td>
                                                <td className="px-4 py-3">
                                                    {yearLevel.is_active ? (
                                                        <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Active</span>
                                                    ) : (
                                                        <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deactivated</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditYearLevelModal(yearLevel)}
                                                            className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                        >
                                                            Update
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => confirmToggleYearLevel(yearLevel)}
                                                            className={`rounded-md px-2 py-1 text-xs font-medium text-white ${yearLevel.is_active ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-600 hover:bg-green-700'}`}
                                                        >
                                                            {yearLevel.is_active ? 'Deactivate' : 'Activate'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}
                </div>

                {isModalOpen ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
                            <form onSubmit={submitModal}>
                                <div className="border-b border-gray-200 p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="text-base font-semibold text-gray-900">
                                            {modalMode === 'create-school' ? 'Create School/College' : null}
                                            {modalMode === 'edit-school' ? 'Update School/College' : null}
                                            {modalMode === 'create-program' ? 'Create Program' : null}
                                            {modalMode === 'edit-program' ? 'Update Program' : null}
                                            {modalMode === 'create-year-level' ? 'Create Year Level' : null}
                                            {modalMode === 'edit-year-level' ? 'Update Year Level' : null}
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={closeModal}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                            aria-label="Close modal"
                                        >
                                            <i className="fa-solid fa-xmark" aria-hidden="true" />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-3 p-4">
                                    {modalMode === 'create-program' || modalMode === 'edit-program' ? (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">School/College</label>
                                            <select
                                                value={formData.college_id}
                                                onChange={(event) => setFormData((prev) => ({ ...prev, college_id: event.target.value }))}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                            >
                                                <option value="">Select school/college</option>
                                                {(modalMode === 'create-program' ? activeColleges : colleges).map((college) => (
                                                    <option key={college.id} value={college.id}>{college.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    ) : null}

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            {modalMode === 'create-program' || modalMode === 'edit-program' ? 'Program Name' : null}
                                            {modalMode === 'create-year-level' || modalMode === 'edit-year-level' ? 'Year Level Name' : null}
                                            {modalMode === 'create-school' || modalMode === 'edit-school' ? 'School/College Name' : null}
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(event) => {
                                                setFormError('');
                                                setFormData((prev) => ({ ...prev, name: event.target.value }));
                                            }}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        />
                                    </div>

                                    {modalMode !== 'create-year-level' && modalMode !== 'edit-year-level' ? (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Code Name (Optional)</label>
                                            <input
                                                type="text"
                                                value={formData.code_name}
                                                onChange={(event) => {
                                                    setFormError('');
                                                    setFormData((prev) => ({ ...prev, code_name: event.target.value }));
                                                }}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm uppercase focus:border-accent focus:outline-none"
                                            />
                                        </div>
                                    ) : null}

                                    {formError ? <p className="text-xs text-red-600">{formError}</p> : null}
                                </div>

                                <div className="flex items-center justify-end gap-2 border-t border-gray-200 p-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent/90"
                                    >
                                        {modalMode?.startsWith('create') ? 'Create' : 'Update'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
