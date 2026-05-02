import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';

export default function AuditLogs() {
    const { filters, logs, actionOptions } = usePage().props;
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const [selectedLog, setSelectedLog] = useState(null);
    const logsData = logs?.data ?? [];
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';

    const { data, setData } = useForm({
        search: filters?.search ?? '',
        action: filters?.action ?? '',
        date_from: filters?.date_from ?? '',
        date_to: filters?.date_to ?? '',
        per_page: String(filters?.per_page ?? 10),
    });

    const updateFilters = (field, value) => {
        const nextFilters = {
            ...data,
            [field]: value,
            page: 1,
        };

        setData(field, value);

        router.get(route('system.audit-logs'), nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const formatDateTimeParts = (value) => {
        if (!value) {
            return { date: '-', time: '-' };
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return { date: '-', time: '-' };
        }

        return {
            date: date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            }),
            time: date.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
            }),
        };
    };

    return (
        <>
            <Head title="Audit Logs" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title="Audit Logs"
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Main Menu' },
                            { label: 'Audit Logs' },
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
                    <div className="grid gap-3 rounded-md border border-gray-200 bg-white p-4 md:grid-cols-6">
                        <div className="md:col-span-2">
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search</label>
                            <input
                                type="text"
                                value={data.search}
                                onChange={(event) => updateFilters('search', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                placeholder="Performed by, target name/ID, action, or IP"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Action</label>
                            <select
                                value={data.action}
                                onChange={(event) => updateFilters('action', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            >
                                <option value="">All</option>
                                {actionOptions.map((action) => (
                                    <option key={action} value={action}>{action}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">From</label>
                            <input
                                type="date"
                                value={data.date_from}
                                onChange={(event) => updateFilters('date_from', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">To</label>
                            <input
                                type="date"
                                value={data.date_to}
                                onChange={(event) => updateFilters('date_to', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Per Page</label>
                            <select
                                value={data.per_page}
                                onChange={(event) => updateFilters('per_page', event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                            >
                                <option value="10">10</option>
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Date/Time</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Performed By</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Action</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Target</th>
                                    <th className="px-4 py-3 text-left font-semibold text-gray-700">IP</th>
                                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logsData.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                            No audit records found.
                                        </td>
                                    </tr>
                                ) : (
                                    logsData.map((log) => (
                                        <tr key={log.id} className="border-t border-gray-100 align-top">
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                <p className="font-medium text-gray-900">{formatDateTimeParts(log.created_at).date}</p>
                                                <p className="text-xs text-gray-500">{formatDateTimeParts(log.created_at).time}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-gray-900">{log.admin_name || 'System User'}</p>
                                                <p className="text-xs uppercase text-gray-500">{log.admin_role || '-'}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="rounded-md bg-accent/10 px-2 py-1 text-xs font-semibold text-accent">
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-gray-700">
                                                <p className="font-medium text-gray-900">{log.target_name || '-'}</p>
                                                {log.target_subtext ? <p className="text-xs text-gray-500">{log.target_subtext}</p> : null}
                                            </td>
                                            <td className="px-4 py-3 text-gray-700">{log.ip_address || '-'}</td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedLog(log)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                                    aria-label="View audit log details"
                                                >
                                                    <i className="fa-solid fa-eye" aria-hidden="true" />
                                                    <span>View</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-4 py-3 text-sm">
                        <p className="text-gray-600">
                            Page {logs?.current_page ?? 1} of {logs?.last_page ?? 1}
                        </p>

                        <div className="flex items-center gap-2">
                            {logs?.links?.map((link, index) => (
                                <button
                                    key={`${link.label}-${index}`}
                                    type="button"
                                    disabled={!link.url || link.active}
                                    onClick={() => {
                                        if (link.url) {
                                            router.visit(link.url, {
                                                preserveState: true,
                                                preserveScroll: true,
                                            });
                                        }
                                    }}
                                    className={`rounded-md border px-3 py-1.5 ${link.active ? 'border-accent bg-accent/10 text-accent' : 'border-gray-300 text-gray-700 hover:bg-gray-100'} disabled:cursor-not-allowed disabled:opacity-60`}
                                >
                                    {link.label === '&laquo; Previous' ? 'Previous' : link.label === 'Next &raquo;' ? 'Next' : link.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {selectedLog ? (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                        <div className="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                                <h3 className="text-base font-semibold text-gray-900">Audit Log Details</h3>
                                <button
                                    type="button"
                                    onClick={() => setSelectedLog(null)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                    aria-label="Close audit log details"
                                >
                                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                                </button>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
                                <div className="grid gap-3 md:grid-cols-2">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Date/Time</p>
                                        <p className="mt-1 text-sm font-medium text-gray-900">{formatDateTimeParts(selectedLog.created_at).date}</p>
                                        <p className="text-xs text-gray-500">{formatDateTimeParts(selectedLog.created_at).time}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Performed By</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedLog.admin_name || 'System User'} ({selectedLog.admin_role || '-'})</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Action</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedLog.action}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Target</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedLog.target_display || '-'}</p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Description</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedLog.description}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">IP Address</p>
                                        <p className="mt-1 text-sm text-gray-900">{selectedLog.ip_address || '-'}</p>
                                    </div>
                                </div>

                                {selectedLog.metadata ? (
                                    <div className="mt-4 space-y-4">
                                        <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Metadata</p>
                                            <pre className="mt-2 overflow-x-auto text-xs text-gray-800">{JSON.stringify(selectedLog.metadata, null, 2)}</pre>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
