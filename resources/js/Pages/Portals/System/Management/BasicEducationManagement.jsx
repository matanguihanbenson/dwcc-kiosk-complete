import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

const LEVEL_CODE_LABELS = {
    elementary: 'Elementary',
    junior_high: 'Junior High School',
    senior_high: 'Senior High School',
    sections: 'Sections',
};

const OPTION_TYPE_LABELS = {
    grade_level: 'Grade Level',
    strand: 'Strand',
    section: 'Section',
};

const GRADE_LEVEL_SORT_ORDER = {
    kindergarten: 0,
    grade_1: 1,
    grade_2: 2,
    grade_3: 3,
    grade_4: 4,
    grade_5: 5,
    grade_6: 6,
    grade_7: 7,
    grade_8: 8,
    grade_9: 9,
    grade_10: 10,
    grade_11: 11,
    grade_12: 12,
};

const getGradeLevelSortValue = (name = '') => {
    const normalized = name.trim().toLowerCase();

    if (normalized === 'kindergarten') {
        return GRADE_LEVEL_SORT_ORDER.kindergarten;
    }

    const gradeMatch = normalized.match(/grade\s*(\d{1,2})/i);

    if (gradeMatch) {
        const gradeNumber = Number.parseInt(gradeMatch[1], 10);

        if (!Number.isNaN(gradeNumber)) {
            return GRADE_LEVEL_SORT_ORDER[`grade_${gradeNumber}`] ?? 99;
        }
    }

    return 99;
};

export default function BasicEducationManagement() {
    const { levels = [], options = [], flash } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState('elementary');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState(null);
    const [editingOptionId, setEditingOptionId] = useState(null);
    const [modalData, setModalData] = useState({
        name: '',
        code_name: '',
        grade_level_option_id: '',
        strand_option_id: '',
    });
    const [modalError, setModalError] = useState('');
    const [seniorType, setSeniorType] = useState('grade_level');
    const [sectionLevelFilter, setSectionLevelFilter] = useState('');
    const [sectionGradeFilter, setSectionGradeFilter] = useState('');
    const [sectionStrandFilter, setSectionStrandFilter] = useState('');
    const [sectionStatusFilter, setSectionStatusFilter] = useState('');

    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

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

    const levelByCode = useMemo(() => {
        const map = {};

        levels.forEach((level) => {
            map[level.code] = level;
        });

        return map;
    }, [levels]);

    const gradeLevelOptions = useMemo(
        () => options.filter((option) => option.option_type === 'grade_level'),
        [options],
    );

    const strandOptions = useMemo(
        () => options.filter((option) => option.option_type === 'strand'),
        [options],
    );

    const sectionOptions = useMemo(
        () => options.filter((option) => option.option_type === 'section'),
        [options],
    );

    const selectedSectionGradeOption = useMemo(
        () => gradeLevelOptions.find((option) => option.id === Number.parseInt(modalData.grade_level_option_id || '', 10)),
        [gradeLevelOptions, modalData.grade_level_option_id],
    );

    const requiresStrandForSelectedSection = selectedSectionGradeOption?.education_level_code === 'senior_high';

    const sectionGradeChoices = useMemo(
        () => gradeLevelOptions
            .filter((option) => ['elementary', 'junior_high', 'senior_high'].includes(option.education_level_code))
            .filter((option) => option.is_active)
            .sort((a, b) => {
                const orderA = getGradeLevelSortValue(a.name);
                const orderB = getGradeLevelSortValue(b.name);

                if (orderA !== orderB) {
                    return orderA - orderB;
                }

                return a.name.localeCompare(b.name);
            })
            .map((option) => ({
                id: option.id,
                label: option.name,
                education_level_code: option.education_level_code,
            })),
        [gradeLevelOptions],
    );

    const sectionGradeFilterChoices = useMemo(() => {
        if (!sectionLevelFilter) {
            return sectionGradeChoices;
        }

        return sectionGradeChoices.filter((choice) => choice.education_level_code === sectionLevelFilter);
    }, [sectionGradeChoices, sectionLevelFilter]);

    const selectedSectionGradeForFilter = useMemo(
        () => gradeLevelOptions.find((option) => option.id === Number.parseInt(sectionGradeFilter || '', 10)),
        [gradeLevelOptions, sectionGradeFilter],
    );

    const sectionStrandFilterChoices = useMemo(() => {
        if (selectedSectionGradeForFilter?.education_level_code === 'senior_high') {
            return strandOptions.filter((strand) => strand.education_level_code === 'senior_high');
        }

        if (sectionLevelFilter === 'senior_high') {
            return strandOptions.filter((strand) => strand.education_level_code === 'senior_high');
        }

        return [];
    }, [selectedSectionGradeForFilter, sectionLevelFilter, strandOptions]);

    const strandChoicesForSelectedGrade = useMemo(() => {
        if (!selectedSectionGradeOption || selectedSectionGradeOption.education_level_code !== 'senior_high') {
            return [];
        }

        return strandOptions.filter((strand) => strand.education_level_code === 'senior_high');
    }, [selectedSectionGradeOption, strandOptions]);

    const filteredRows = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        let rows = [];

        if (activeTab === 'sections') {
            rows = sectionOptions;

            if (sectionLevelFilter) {
                rows = rows.filter((row) => row.education_level_code === sectionLevelFilter);
            }

            if (sectionGradeFilter) {
                rows = rows.filter((row) => String(row.grade_level_option_id ?? '') === sectionGradeFilter);
            }

            if (sectionStrandFilter) {
                rows = rows.filter((row) => String(row.strand_option_id ?? '') === sectionStrandFilter);
            }

            if (sectionStatusFilter === 'active') {
                rows = rows.filter((row) => row.is_active);
            }

            if (sectionStatusFilter === 'inactive') {
                rows = rows.filter((row) => !row.is_active);
            }
        } else if (activeTab === 'senior_high') {
            rows = options.filter((option) => option.education_level_code === 'senior_high' && option.option_type === seniorType);
        } else {
            rows = options.filter((option) => option.education_level_code === activeTab && option.option_type === 'grade_level');
        }

        if (!keyword) {
            return rows;
        }

        return rows.filter((row) => {
            const rowText = [
                row.name,
                row.code_name,
                OPTION_TYPE_LABELS[row.option_type],
                row.education_level_name,
                row.grade_level_name,
                row.strand_name,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return rowText.includes(keyword);
        });
    }, [
        activeTab,
        options,
        sectionOptions,
        seniorType,
        search,
        sectionLevelFilter,
        sectionGradeFilter,
        sectionStrandFilter,
        sectionStatusFilter,
    ]);

    useEffect(() => {
        if (sectionGradeFilter && !sectionGradeFilterChoices.some((choice) => String(choice.id) === sectionGradeFilter)) {
            setSectionGradeFilter('');
            setSectionStrandFilter('');
        }
    }, [sectionGradeFilter, sectionGradeFilterChoices]);

    useEffect(() => {
        if (sectionStrandFilter && !sectionStrandFilterChoices.some((choice) => String(choice.id) === sectionStrandFilter)) {
            setSectionStrandFilter('');
        }
    }, [sectionStrandFilter, sectionStrandFilterChoices]);

    const closeModal = () => {
        setIsModalOpen(false);
        setModalMode(null);
        setEditingOptionId(null);
        setModalData({
            name: '',
            code_name: '',
            grade_level_option_id: '',
            strand_option_id: '',
        });
        setModalError('');
    };

    const openCreateModal = () => {
        setModalMode('create');
        setEditingOptionId(null);
        setModalError('');

        if (activeTab === 'sections') {
            setModalData({
                name: '',
                code_name: '',
                grade_level_option_id: '',
                strand_option_id: '',
            });
        } else {
            setModalData({
                name: '',
                code_name: '',
                grade_level_option_id: '',
                strand_option_id: '',
            });
        }

        setIsModalOpen(true);
    };

    const openEditModal = (row) => {
        setModalMode('edit');
        setEditingOptionId(row.id);
        setModalData({
            name: row.name ?? '',
            code_name: row.code_name ?? '',
            grade_level_option_id: row.grade_level_option_id ? String(row.grade_level_option_id) : '',
            strand_option_id: row.strand_option_id ? String(row.strand_option_id) : '',
        });
        setModalError('');
        setIsModalOpen(true);
    };

    const submitModal = (event) => {
        event.preventDefault();

        const trimmedName = modalData.name.trim();
        const trimmedCodeName = modalData.code_name.trim();

        if (!trimmedName) {
            setModalError('Name is required.');
            return;
        }

        if (modalMode === 'edit') {
            if (activeTab === 'sections') {
                if (!modalData.grade_level_option_id) {
                    setModalError('Grade level is required.');
                    return;
                }

                if (requiresStrandForSelectedSection && !modalData.strand_option_id) {
                    setModalError('Strand is required for Senior High sections.');
                    return;
                }
            }

            router.put(route('system.management.basic-education.options.update', editingOptionId), {
                name: trimmedName,
                code_name: activeTab === 'senior_high' && seniorType === 'strand' ? (trimmedCodeName || null) : null,
                grade_level_option_id: activeTab === 'sections' ? (modalData.grade_level_option_id || null) : null,
                strand_option_id: activeTab === 'sections' ? (modalData.strand_option_id || null) : null,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });
            return;
        }

        if (activeTab === 'sections') {
            if (!modalData.grade_level_option_id) {
                setModalError('Grade level is required.');
                return;
            }

            if (requiresStrandForSelectedSection && !modalData.strand_option_id) {
                setModalError('Strand is required for Senior High sections.');
                return;
            }

            const selectedGrade = gradeLevelOptions.find((option) => option.id === Number.parseInt(modalData.grade_level_option_id, 10));

            router.post(route('system.management.basic-education.options.store'), {
                education_level_id: selectedGrade?.education_level_id,
                option_type: 'section',
                grade_level_option_id: modalData.grade_level_option_id,
                strand_option_id: modalData.strand_option_id || null,
                name: trimmedName,
            }, {
                preserveScroll: true,
                onSuccess: closeModal,
            });

            return;
        }

        const selectedLevel = levelByCode[activeTab];
        const optionType = activeTab === 'senior_high' ? seniorType : 'grade_level';

        router.post(route('system.management.basic-education.options.store'), {
            education_level_id: selectedLevel?.id,
            option_type: optionType,
            name: trimmedName,
            code_name: optionType === 'strand' ? (trimmedCodeName || null) : null,
        }, {
            preserveScroll: true,
            onSuccess: closeModal,
        });
    };

    const toggleOption = async (option) => {
        const isDeactivating = option.is_active;
        const actionText = isDeactivating ? 'Deactivate' : 'Activate';
        const routeName = isDeactivating
            ? 'system.management.basic-education.options.deactivate'
            : 'system.management.basic-education.options.activate';

        const result = await Swal.fire({
            title: `${actionText} option?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: `Yes, ${actionText.toLowerCase()}`,
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            router.post(route(routeName, option.id), {}, { preserveScroll: true });
        }
    };

    const getCreateLabel = () => {
        if (activeTab === 'sections') {
            return 'Create Section';
        }

        if (activeTab === 'senior_high') {
            return seniorType === 'grade_level' ? 'Create Grade Level' : 'Create Strand';
        }

        return 'Create Grade Level';
    };

    return (
        <>
            <Head title="Basic Education Management" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav isCollapsed={isSideNavCollapsed} onToggleCollapse={toggleSideNav} />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Basic Education Management"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Educational Management' },
                            { label: 'Basic Education' },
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
                            {[...levels.map((level) => level.code), 'sections'].map((tabCode) => (
                                <button
                                    key={tabCode}
                                    type="button"
                                    onClick={() => setActiveTab(tabCode)}
                                    className={`rounded-md px-3 py-2 text-sm font-medium ${activeTab === tabCode ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                >
                                    {LEVEL_CODE_LABELS[tabCode] ?? tabCode}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                            <div className="w-full max-w-md">
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder={activeTab === 'sections' ? 'Search section, grade level, or strand' : 'Search option name'}
                                />
                            </div>

                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/20"
                            >
                                <i className="fa-solid fa-plus" aria-hidden="true" />
                                <span>{getCreateLabel()}</span>
                            </button>
                        </div>

                        {activeTab === 'senior_high' ? (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSeniorType('grade_level')}
                                    className={`rounded-md px-3 py-2 text-sm font-medium ${seniorType === 'grade_level' ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                >
                                    Grade Levels
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSeniorType('strand')}
                                    className={`rounded-md px-3 py-2 text-sm font-medium ${seniorType === 'strand' ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                >
                                    Strands
                                </button>
                            </div>
                        ) : null}

                        {activeTab === 'sections' ? (
                            <div className="mb-3 grid gap-3 md:grid-cols-4">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Educational Level</label>
                                    <select
                                        value={sectionLevelFilter}
                                        onChange={(event) => {
                                            setSectionLevelFilter(event.target.value);
                                            setSectionGradeFilter('');
                                            setSectionStrandFilter('');
                                        }}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        <option value="elementary">Elementary</option>
                                        <option value="junior_high">Junior High School</option>
                                        <option value="senior_high">Senior High School</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Grade Level</label>
                                    <select
                                        value={sectionGradeFilter}
                                        onChange={(event) => {
                                            setSectionGradeFilter(event.target.value);
                                            setSectionStrandFilter('');
                                        }}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        {sectionGradeFilterChoices.map((grade) => (
                                            <option key={grade.id} value={grade.id}>{grade.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Strand</label>
                                    <select
                                        value={sectionStrandFilter}
                                        onChange={(event) => setSectionStrandFilter(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        disabled={sectionStrandFilterChoices.length === 0}
                                    >
                                        <option value="">All</option>
                                        {sectionStrandFilterChoices.map((strand) => (
                                            <option key={strand.id} value={strand.id}>{strand.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Status</label>
                                    <select
                                        value={sectionStatusFilter}
                                        onChange={(event) => setSectionStatusFilter(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    >
                                        <option value="">All</option>
                                        <option value="active">Active</option>
                                        <option value="inactive">Deactivated</option>
                                    </select>
                                </div>
                            </div>
                        ) : null}

                        <div className="overflow-x-auto rounded-md border border-gray-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {activeTab === 'sections' ? (
                                            <>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Education Level</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Grade Level</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Strand</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Section</th>
                                            </>
                                        ) : (
                                            <>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Type</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                                                {activeTab === 'senior_high' && seniorType === 'strand' ? (
                                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Code Name</th>
                                                ) : null}
                                            </>
                                        )}
                                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                        <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={activeTab === 'sections' ? 6 : (activeTab === 'senior_high' && seniorType === 'strand' ? 5 : 4)} className="px-4 py-8 text-center text-gray-500">No options found.</td>
                                        </tr>
                                    ) : filteredRows.map((row) => (
                                        <tr key={row.id} className="border-t border-gray-100">
                                            {activeTab === 'sections' ? (
                                                <>
                                                    <td className="px-4 py-3">{LEVEL_CODE_LABELS[row.education_level_code] ?? row.education_level_name}</td>
                                                    <td className="px-4 py-3">{row.grade_level_name || '-'}</td>
                                                    <td className="px-4 py-3">{row.strand_name || '-'}</td>
                                                    <td className="px-4 py-3 font-medium text-gray-900">{row.name}</td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className="px-4 py-3">{OPTION_TYPE_LABELS[row.option_type] ?? row.option_type}</td>
                                                    <td className="px-4 py-3 font-medium text-gray-900">{row.name}</td>
                                                    {activeTab === 'senior_high' && seniorType === 'strand' ? (
                                                        <td className="px-4 py-3 text-gray-700">{row.code_name || '-'}</td>
                                                    ) : null}
                                                </>
                                            )}
                                            <td className="px-4 py-3">
                                                {row.is_active ? (
                                                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Active</span>
                                                ) : (
                                                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Deactivated</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(row)}
                                                        className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                                                    >
                                                        Update
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleOption(row)}
                                                        className={`rounded-md px-2 py-1 text-xs font-medium text-white ${row.is_active ? 'bg-amber-500 hover:bg-amber-600' : 'bg-green-600 hover:bg-green-700'}`}
                                                    >
                                                        {row.is_active ? 'Deactivate' : 'Activate'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {isModalOpen ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
                            <form onSubmit={submitModal}>
                                <div className="border-b border-gray-200 p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="text-base font-semibold text-gray-900">
                                            {modalMode === 'create' ? getCreateLabel() : 'Update Option'}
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
                                    {activeTab === 'sections' ? (
                                        <>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Grade Level</label>
                                                <select
                                                    value={modalData.grade_level_option_id}
                                                    onChange={(event) => {
                                                        setModalError('');
                                                        setModalData((prev) => ({
                                                            ...prev,
                                                            grade_level_option_id: event.target.value,
                                                            strand_option_id: '',
                                                        }));
                                                    }}
                                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                >
                                                    <option value="">Select grade level</option>
                                                    {sectionGradeChoices.map((grade) => (
                                                        <option key={grade.id} value={grade.id}>{grade.label}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            {requiresStrandForSelectedSection ? (
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Strand</label>
                                                    <select
                                                        value={modalData.strand_option_id}
                                                        onChange={(event) => {
                                                            setModalError('');
                                                            setModalData((prev) => ({ ...prev, strand_option_id: event.target.value }));
                                                        }}
                                                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                                    >
                                                        <option value="">Select strand</option>
                                                        {strandChoicesForSelectedGrade.map((strand) => (
                                                            <option key={strand.id} value={strand.id}>{strand.name}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            ) : null}
                                        </>
                                    ) : null}

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Name</label>
                                        <input
                                            type="text"
                                            value={modalData.name}
                                            onChange={(event) => {
                                                setModalError('');
                                                setModalData((prev) => ({ ...prev, name: event.target.value }));
                                            }}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        />
                                    </div>

                                    {activeTab === 'senior_high' && seniorType === 'strand' ? (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Code Name</label>
                                            <input
                                                type="text"
                                                value={modalData.code_name}
                                                onChange={(event) => {
                                                    setModalError('');
                                                    setModalData((prev) => ({ ...prev, code_name: event.target.value }));
                                                }}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm uppercase focus:border-accent focus:outline-none"
                                                placeholder="e.g. STEM"
                                            />
                                        </div>
                                    ) : null}

                                    {modalError ? <p className="text-xs text-red-600">{modalError}</p> : null}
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
                                        {modalMode === 'create' ? 'Create' : 'Update'}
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
