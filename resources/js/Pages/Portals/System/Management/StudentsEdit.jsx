import { Head, Link, useForm, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function StudentsEdit() {
    const { student, flash, educationConfig } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
    const [isEmailManuallyEdited, setIsEmailManuallyEdited] = useState(Boolean((student.email ?? '').trim()));
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const { data, setData, put, processing, errors } = useForm({
        firstname: student.firstname ?? '',
        middlename: student.middlename ?? '',
        lastname: student.lastname ?? '',
        suffix: student.suffix ?? '',
        id_number: student.id_number ?? '',
        email: student.email ?? '',
        rfid_number: student.rfid_number ?? '',
        education_level_id: student.education_level_id ? String(student.education_level_id) : '',
        college_id: student.college_id ? String(student.college_id) : '',
        program_id: student.program_id ? String(student.program_id) : '',
        year_level_option_id: student.year_level_option_id ? String(student.year_level_option_id) : '',
        grade_level_option_id: student.grade_level_option_id ? String(student.grade_level_option_id) : '',
        strand_option_id: student.strand_option_id ? String(student.strand_option_id) : '',
        section_option_id: student.section_option_id ? String(student.section_option_id) : '',
        password: '',
        password_confirmation: '',
        is_active: Boolean(student.is_active),
    });

    const educationLevels = educationConfig?.educationLevels ?? [];
    const colleges = educationConfig?.colleges ?? [];
    const programs = educationConfig?.programs ?? [];
    const yearLevels = educationConfig?.yearLevels ?? [];
    const gradeLevels = educationConfig?.gradeLevels ?? [];
    const strands = educationConfig?.strands ?? [];
    const sections = educationConfig?.sections ?? [];

    const toNullableInt = (value) => {
        const parsed = Number.parseInt(String(value ?? '').trim(), 10);

        return Number.isNaN(parsed) ? null : parsed;
    };

    const selectedEducationLevelId = toNullableInt(data.education_level_id);
    const selectedCollegeId = toNullableInt(data.college_id);
    const selectedGradeLevelOptionId = toNullableInt(data.grade_level_option_id);
    const selectedStrandOptionId = toNullableInt(data.strand_option_id);

    const selectedEducationLevelCode = useMemo(() => {
        const selectedLevel = educationLevels.find((item) => toNullableInt(item.id) === selectedEducationLevelId);

        return selectedLevel?.code ?? null;
    }, [educationLevels, selectedEducationLevelId]);

    const filteredPrograms = useMemo(() => {
        if (!selectedCollegeId) {
            return [];
        }

        return programs.filter((item) => toNullableInt(item.college_id) === selectedCollegeId);
    }, [programs, selectedCollegeId]);

    const filteredYearLevels = useMemo(
        () => yearLevels.filter((item) => toNullableInt(item.education_level_id) === selectedEducationLevelId),
        [yearLevels, selectedEducationLevelId],
    );

    const filteredGradeLevels = useMemo(
        () => gradeLevels.filter((item) => toNullableInt(item.education_level_id) === selectedEducationLevelId),
        [gradeLevels, selectedEducationLevelId],
    );

    const filteredStrands = useMemo(
        () => strands.filter((item) => toNullableInt(item.education_level_id) === selectedEducationLevelId),
        [strands, selectedEducationLevelId],
    );

    const filteredSections = useMemo(
        () => sections.filter((item) => {
            if (toNullableInt(item.education_level_id) !== selectedEducationLevelId) {
                return false;
            }

            if (selectedGradeLevelOptionId && toNullableInt(item.grade_level_option_id) !== selectedGradeLevelOptionId) {
                return false;
            }

            if (selectedEducationLevelCode === 'senior_high') {
                if (!selectedStrandOptionId) {
                    return false;
                }

                return toNullableInt(item.strand_option_id) === selectedStrandOptionId;
            }

            return true;
        }),
        [sections, selectedEducationLevelId, selectedGradeLevelOptionId, selectedStrandOptionId, selectedEducationLevelCode],
    );

    const isCollege = selectedEducationLevelCode === 'college';
    const isElementary = selectedEducationLevelCode === 'elementary';
    const isJuniorHigh = selectedEducationLevelCode === 'junior_high';
    const isSeniorHigh = selectedEducationLevelCode === 'senior_high';
    const isBasicEducation = isElementary || isJuniorHigh || isSeniorHigh;

    const generatedEmailPreview = useMemo(() => {
        const sanitize = (value) => (value || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');

        const firstname = sanitize(data.firstname);
        const lastname = sanitize(data.lastname);
        const localPart = `${firstname}.${lastname}`.replace(/^\.+|\.+$/g, '') || 'student';

        return `${localPart}@dwcc.edu.ph`;
    }, [data.firstname, data.lastname]);

    useEffect(() => {
        const hasNameInput = data.firstname.trim() !== '' || data.lastname.trim() !== '';

        if (!isEmailManuallyEdited && hasNameInput && data.email !== generatedEmailPreview) {
            setData('email', generatedEmailPreview);
        }
    }, [data.firstname, data.lastname, data.email, generatedEmailPreview, isEmailManuallyEdited, setData]);

    useEffect(() => {
        if (!isCollege) {
            if (data.college_id !== '') {
                setData('college_id', '');
            }

            if (data.program_id !== '') {
                setData('program_id', '');
            }

            if (data.year_level_option_id !== '') {
                setData('year_level_option_id', '');
            }
        }

        if (!isBasicEducation) {
            if (data.grade_level_option_id !== '') {
                setData('grade_level_option_id', '');
            }

            if (data.section_option_id !== '') {
                setData('section_option_id', '');
            }
        }

        if (!isSeniorHigh && data.strand_option_id !== '') {
            setData('strand_option_id', '');
        }

        if (isBasicEducation && data.section_option_id !== '' && !filteredSections.some((option) => toNullableInt(option.id) === toNullableInt(data.section_option_id))) {
            setData('section_option_id', '');
        }
    }, [
        isCollege,
        isBasicEducation,
        isSeniorHigh,
        data.college_id,
        data.program_id,
        data.year_level_option_id,
        data.grade_level_option_id,
        data.section_option_id,
        data.strand_option_id,
        filteredSections,
        setData,
    ]);

    useEffect(() => {
        if (!selectedCollegeId && data.program_id !== '') {
            setData('program_id', '');
            return;
        }

        if (selectedCollegeId && data.program_id !== '') {
            const programStillValid = filteredPrograms.some((item) => toNullableInt(item.id) === toNullableInt(data.program_id));

            if (!programStillValid) {
                setData('program_id', '');
            }
        }
    }, [selectedCollegeId, filteredPrograms, data.program_id, setData]);

    useEffect(() => {
        if (flash?.error) {
            Swal.fire({
                icon: 'error',
                title: 'Update Failed',
                text: flash.error,
            });
        }
    }, [flash?.error]);

    const submit = (event) => {
        event.preventDefault();

        put(route('system.management.students.update', student.id), {
            onError: () => {
                Swal.fire({
                    icon: 'error',
                    title: 'Update Failed',
                    text: 'Please check the form fields and try again.',
                });
            },
        });
    };

    return (
        <>
            <Head title="Edit Student" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Edit Student"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Management' },
                            { label: 'Students', href: route('system.management.students') },
                            { label: student.id_number ?? 'Edit' },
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
                            href={route('system.management.students.show', student.id)}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                            <span>Go back to View Account</span>
                        </Link>
                    </div>

                    <div className="rounded-md border border-gray-200 bg-white p-4">
                        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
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

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">ID Number</label>
                                <input
                                    type="text"
                                    value={data.id_number}
                                    onChange={(event) => setData('id_number', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                />
                                {errors.id_number ? <p className="mt-1 text-xs text-red-600">{errors.id_number}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">RFID Number</label>
                                <input
                                    type="text"
                                    value={data.rfid_number}
                                    onChange={(event) => setData('rfid_number', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                />
                                {errors.rfid_number ? <p className="mt-1 text-xs text-red-600">{errors.rfid_number}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Email</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(event) => {
                                        setIsEmailManuallyEdited(true);
                                        setData('email', event.target.value);
                                    }}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                    placeholder="Email"
                                />
                                {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Education Level</label>
                                <select
                                    value={data.education_level_id}
                                    onChange={(event) => setData('education_level_id', event.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                >
                                    <option value="">Select education level</option>
                                    {educationLevels.map((level) => (
                                        <option key={level.id} value={level.id}>{level.name}</option>
                                    ))}
                                </select>
                                {errors.education_level_id ? <p className="mt-1 text-xs text-red-600">{errors.education_level_id}</p> : null}
                            </div>

                            {isCollege ? (
                                <>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">School/College</label>
                                        <select
                                            value={data.college_id}
                                            onChange={(event) => setData('college_id', event.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        >
                                            <option value="">Select school/college</option>
                                            {colleges.map((college) => (
                                                <option key={college.id} value={college.id}>{college.name}</option>
                                            ))}
                                        </select>
                                        {errors.college_id ? <p className="mt-1 text-xs text-red-600">{errors.college_id}</p> : null}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Program</label>
                                        <select
                                            value={data.program_id}
                                            onChange={(event) => setData('program_id', event.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        >
                                            <option value="">Select program</option>
                                            {filteredPrograms.map((program) => (
                                                <option key={program.id} value={program.id}>{program.name}</option>
                                            ))}
                                        </select>
                                        {errors.program_id ? <p className="mt-1 text-xs text-red-600">{errors.program_id}</p> : null}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Year Level</label>
                                        <select
                                            value={data.year_level_option_id}
                                            onChange={(event) => setData('year_level_option_id', event.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        >
                                            <option value="">Select year level</option>
                                            {filteredYearLevels.map((option) => (
                                                <option key={option.id} value={option.id}>{option.name}</option>
                                            ))}
                                        </select>
                                        {errors.year_level_option_id ? <p className="mt-1 text-xs text-red-600">{errors.year_level_option_id}</p> : null}
                                    </div>
                                </>
                            ) : null}

                            {isBasicEducation ? (
                                <>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Grade Level</label>
                                        <select
                                            value={data.grade_level_option_id}
                                            onChange={(event) => setData('grade_level_option_id', event.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        >
                                            <option value="">Select grade level</option>
                                            {filteredGradeLevels.map((option) => (
                                                <option key={option.id} value={option.id}>{option.name}</option>
                                            ))}
                                        </select>
                                        {errors.grade_level_option_id ? <p className="mt-1 text-xs text-red-600">{errors.grade_level_option_id}</p> : null}
                                    </div>

                                    {isSeniorHigh ? (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Strand</label>
                                            <select
                                                value={data.strand_option_id}
                                                onChange={(event) => setData('strand_option_id', event.target.value)}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                            >
                                                <option value="">Select strand</option>
                                                {filteredStrands.map((option) => (
                                                    <option key={option.id} value={option.id}>{option.name}</option>
                                                ))}
                                            </select>
                                            {errors.strand_option_id ? <p className="mt-1 text-xs text-red-600">{errors.strand_option_id}</p> : null}
                                        </div>
                                    ) : null}

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Section</label>
                                        <select
                                            value={data.section_option_id}
                                            onChange={(event) => setData('section_option_id', event.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                        >
                                            <option value="">Select section</option>
                                            {filteredSections.map((option) => (
                                                <option key={option.id} value={option.id}>{option.name}</option>
                                            ))}
                                        </select>
                                        {errors.section_option_id ? <p className="mt-1 text-xs text-red-600">{errors.section_option_id}</p> : null}
                                    </div>
                                </>
                            ) : null}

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
                                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">New Password (optional)</label>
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
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
