import React, { useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import PageHeader from '@/Components/System/PageHeader';
import SideNav from '@/Components/System/SideNav';
import SystemNotificationPopover from '@/Components/System/SystemNotificationPopover';
import { getSystemRoleView } from '@/config/systemRoleViews';
import { useSystemSideNavState } from '@/hooks/useSystemSideNavState';
import { confirmPortalLogout } from '@/utils/confirmPortalLogout';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function SystemHome() {
    const { auth, summary, cashierSummary, recentActivity } = usePage().props;
    const { cashierTrend, recentTransactions } = usePage().props;
    const role = (auth?.system?.role ?? auth?.user?.role ?? 'cashier').toString().trim().toLowerCase();
    const { isSideNavCollapsed, toggleSideNav } = useSystemSideNavState();
    const headerIconButtonClass =
        'inline-flex h-10 w-10 min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100';
    const roleView = getSystemRoleView(role);
    const [cashierTrendFilter, setCashierTrendFilter] = useState('day');

    const selectedTrend = useMemo(() => {
        return cashierTrend?.[cashierTrendFilter] ?? { labels: [], data: [] };
    }, [cashierTrend, cashierTrendFilter]);

    const cashierTrendChartData = useMemo(() => {
        return {
            labels: selectedTrend.labels,
            datasets: [
                {
                    label: 'Transactions',
                    data: selectedTrend.data,
                    borderColor: '#00712D',
                    backgroundColor: 'rgba(0, 113, 45, 0.18)',
                    fill: true,
                    tension: 0.32,
                    pointRadius: 3,
                    pointHoverRadius: 4,
                },
            ],
        };
    }, [selectedTrend]);

    const cashierTrendChartOptions = useMemo(() => {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false,
                },
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        stepSize: 1,
                    },
                    grid: {
                        color: 'rgba(2, 6, 23, 0.08)',
                    },
                },
                x: {
                    grid: {
                        display: false,
                    },
                },
            },
        };
    }, []);

    const formatTimeAgo = (timestamp) => {
        if (!timestamp) {
            return 'Just now';
        }

        const date = new Date(timestamp);
        const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

        if (Number.isNaN(date.getTime()) || seconds < 60) {
            return 'Just now';
        }

        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) {
            return `${minutes}m ago`;
        }

        const hours = Math.floor(minutes / 60);
        if (hours < 24) {
            return `${hours}h ago`;
        }

        const days = Math.floor(hours / 24);
        if (days < 30) {
            return `${days}d ago`;
        }

        const months = Math.floor(days / 30);
        if (months < 12) {
            return `${months}mo ago`;
        }

        const years = Math.floor(months / 12);
        return `${years}y ago`;
    };

    return (
        <>
            <Head title="System Portal" />

            <div className={`min-h-screen bg-gray-100 transition-all duration-200 ${isSideNavCollapsed ? 'pl-20' : 'pl-64'}`}>
                <SideNav
                    isCollapsed={isSideNavCollapsed}
                    onToggleCollapse={toggleSideNav}
                />

                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <PageHeader
                        title={roleView.title}
                        breadcrumbs={[
                            { label: 'System Portal', href: route('system.home') },
                            { label: 'Dashboard' },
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

                <div className="px-6 py-6">
                    {role === 'admin' ? (
                        <section className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Total System Users</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">{summary?.totalSystemUsers ?? 0}</p>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Registered Students</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">{summary?.registeredStudents ?? 0}</p>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Recent Activity</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">{summary?.recentActivityCount ?? 0}</p>
                                </div>
                            </div>

                            <div className="grid gap-4 lg:grid-cols-3">
                                <div className="rounded-md border border-gray-200 p-4 lg:col-span-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Recent Activity</h2>
                                        <a
                                            href={route('system.audit-logs')}
                                            className="text-sm font-medium text-accent underline hover:text-accent/80"
                                        >
                                            View All
                                        </a>
                                    </div>
                                    <div className="mt-3 space-y-2">
                                        {(recentActivity ?? []).length === 0 ? (
                                            <p className="text-sm text-gray-500">No recent activity.</p>
                                        ) : (
                                            recentActivity.map((item, index) => (
                                                <div key={`${item?.timestamp}-${index}`} className="flex items-center justify-between gap-4 rounded-md bg-gray-50 p-3">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">{item?.title}</p>
                                                        <p className="text-sm text-gray-600">{item?.description}</p>
                                                    </div>
                                                    <p className="shrink-0 text-xs font-medium text-gray-500">{formatTimeAgo(item?.timestamp)}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 p-4">
                                    <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Quick Action</h2>
                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                        <a
                                            href={route('system.management.system-users.create')}
                                            className="flex min-h-24 flex-col items-center justify-center rounded-md bg-accent px-3 py-2 text-white hover:bg-accent/90"
                                        >
                                            <i className="fa-solid fa-user-plus text-lg" aria-hidden="true" />
                                            <span className="mt-2 text-center text-xs font-medium">Create System User</span>
                                        </a>
                                        <a
                                            href={route('system.management.students.create')}
                                            className="flex min-h-24 flex-col items-center justify-center rounded-md bg-gray-900 px-3 py-2 text-white hover:bg-black"
                                        >
                                            <i className="fa-solid fa-id-card text-lg" aria-hidden="true" />
                                            <span className="mt-2 text-center text-xs font-medium">Register Student</span>
                                        </a>
                                    </div>
                                </div>
                            </div>

                        </section>
                    ) : ['cashier', 'finance'].includes(role) ? (
                        <section>
                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Today's Transaction</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">
                                        ₱{Number(cashierSummary?.todaysTransaction ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Total Loaded Today</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">
                                        ₱{Number(cashierSummary?.totalLoadedToday ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
                                    <p className="text-xs uppercase tracking-wide text-gray-500">Total Transactions Today</p>
                                    <p className="mt-2 text-3xl font-semibold text-accent">{cashierSummary?.totalTransactionsToday ?? 0}</p>
                                </div>
                            </div>
                            {cashierSummary && (
                                <div className="mt-8 grid gap-4 md:grid-cols-3">
                                    <div className="rounded-xl border border-slate-200 bg-white p-4 md:col-span-2">
                                        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                                            <h3 className="text-lg font-semibold text-gray-900">Transaction Trends</h3>
                                            <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
                                                {[
                                                    { key: 'day', label: 'This Day' },
                                                    { key: 'week', label: 'This Week' },
                                                    { key: 'month', label: 'This Month' },
                                                    { key: 'year', label: 'This Year' },
                                                ].map((option) => (
                                                    <button
                                                        type="button"
                                                        key={option.key}
                                                        onClick={() => setCashierTrendFilter(option.key)}
                                                        className={`px-3 py-2 text-sm font-medium transition-colors ${
                                                            cashierTrendFilter === option.key
                                                                ? 'bg-accent text-white'
                                                                : 'bg-white text-gray-600 hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        {option.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="h-72 rounded-xl border border-slate-200 bg-white p-4">
                                            <Line data={cashierTrendChartData} options={cashierTrendChartOptions} />
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                                        <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
                                        <div className="mt-4 space-y-2">
                                            {(recentTransactions ?? []).length === 0 ? (
                                                <div className="flex h-72 flex-col items-center justify-center rounded-md border border-dashed border-gray-300 bg-gray-50 text-center">
                                                    <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-500 shadow-sm">
                                                        <i className="fa-solid fa-receipt text-base" aria-hidden="true" />
                                                    </div>
                                                    <p className="text-sm font-medium text-gray-600">No recent transactions.</p>
                                                </div>
                                            ) : (
                                                recentTransactions.map((item, index) => (
                                                    <div key={`${item?.createdAt}-${index}`} className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-sm font-medium text-gray-900 capitalize">{item?.type ?? 'Transaction'}</p>
                                                            <p className="text-sm font-semibold text-accent">
                                                                ₱{Number(item?.amount ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                            </p>
                                                        </div>
                                                        <p className="mt-1 text-xs text-gray-600">{item?.reference || 'No reference number'}</p>
                                                        <p className="mt-1 text-xs text-gray-500">{formatTimeAgo(item?.createdAt)}</p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>
                    ) : null}
                </div>
            </div>
        </>
    );
}
