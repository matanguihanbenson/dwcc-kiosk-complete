import { router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function SystemNotificationPopover({ buttonClassName = '', notifications = [], unreadCount = 0, markReadRouteName = '' }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isAllModalOpen, setIsAllModalOpen] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState(null);
    const [localNotifications, setLocalNotifications] = useState(Array.isArray(notifications) ? notifications : []);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const containerRef = useRef(null);

    useEffect(() => {
        setLocalNotifications(Array.isArray(notifications) ? notifications : []);
    }, [notifications]);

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

    const formatMoney = (value) => {
        const numeric = Number(value ?? 0);

        return `₱${numeric.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const formatTimeAgo = (value) => {
        if (!value) {
            return '-';
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return '-';
        }

        const diffMs = Date.now() - date.getTime();
        if (diffMs < 60 * 1000) {
            return 'Just now';
        }

        const minutes = Math.floor(diffMs / (60 * 1000));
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

    const openNotificationDetails = (notification) => {
        if (!notification) {
            return;
        }

        if (!notification?.is_read && notification?.id) {
            const readAt = new Date().toISOString();

            setLocalNotifications((previous) => previous.map((item) => {
                if (item?.id === notification.id) {
                    return {
                        ...item,
                        is_read: true,
                        read_at: readAt,
                    };
                }

                return item;
            }));

            setSelectedNotification({
                ...notification,
                is_read: true,
                read_at: readAt,
            });

            if (markReadRouteName) {
                router.post(route(markReadRouteName, notification.id), {}, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                });
            }

            return;
        }

        setSelectedNotification(notification);
    };

    const filteredNotifications = useMemo(() => {
        let rows = localNotifications;

        if (statusFilter === 'read') {
            rows = rows.filter((item) => item?.is_read);
        }

        if (statusFilter === 'unread') {
            rows = rows.filter((item) => !item?.is_read);
        }

        const keyword = search.trim().toLowerCase();

        if (!keyword) {
            return rows;
        }

        return rows.filter((item) => {
            const content = [item?.title, item?.description].filter(Boolean).join(' ').toLowerCase();

            return content.includes(keyword);
        });
    }, [localNotifications, search, statusFilter]);

    const unreadBadgeCount = useMemo(() => {
        const localUnread = localNotifications.filter((item) => !item?.is_read).length;

        if (localUnread > 0 || !unreadCount) {
            return localUnread;
        }

        return Number(unreadCount);
    }, [localNotifications, unreadCount]);

    useEffect(() => {
        if (!isOpen) {
            return undefined;
        }

        const handleOutsideClick = (event) => {
            if (!containerRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    const openAllNotifications = () => {
        setIsOpen(false);
        setIsAllModalOpen(true);
    };

    return (
        <>
            <div ref={containerRef} className="relative">
                <button
                    type="button"
                    className={buttonClassName}
                    aria-label="Notifications"
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen((value) => !value)}
                >
                    <span className="inline-flex h-5 w-5 items-center justify-center leading-none">
                        <i className="fa-solid fa-bell text-base leading-none" aria-hidden="true" />
                    </span>

                    {unreadBadgeCount > 0 ? (
                        <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
                            {unreadBadgeCount > 99 ? '99+' : unreadBadgeCount}
                        </span>
                    ) : null}
                </button>

                {isOpen ? (
                    <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                            <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                            <button
                                type="button"
                                onClick={openAllNotifications}
                                className="text-xs font-medium text-accent underline hover:text-accent/80"
                            >
                                View All
                            </button>
                        </div>

                        {localNotifications.length === 0 ? (
                            <div className="px-4 py-8 text-center">
                                <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                                    <i className="fa-regular fa-bell text-lg" aria-hidden="true" />
                                </div>
                                <p className="text-sm font-medium text-gray-700">No notifications yet</p>
                                <p className="mt-1 text-xs text-gray-500">You’re all caught up for now.</p>
                            </div>
                        ) : (
                            <div className="max-h-80 space-y-2 overflow-y-auto p-3">
                                {localNotifications.slice(0, 5).map((item, index) => (
                                    <button
                                        key={`${item?.id ?? 'notification'}-${index}`}
                                        type="button"
                                        onClick={() => openNotificationDetails(item)}
                                        className="w-full rounded-md border border-gray-200 bg-gray-50 p-3 text-left hover:bg-gray-100"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900">{item?.title || 'Notification'}</p>
                                                <p className="mt-1 text-xs text-gray-600">{item?.description || '-'}</p>
                                            </div>
                                            <div className="text-right">
                                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${item?.is_read ? 'bg-gray-200 text-gray-700' : 'bg-accent/10 text-accent'}`}>
                                                    {item?.is_read ? 'Read' : 'Unread'}
                                                </span>
                                                <p className="mt-1 text-[10px] text-gray-500">{formatTimeAgo(item?.created_at)}</p>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                ) : null}
            </div>

            {isAllModalOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                            <h3 className="text-base font-semibold text-gray-900">All Notifications</h3>
                            <button
                                type="button"
                                onClick={() => setIsAllModalOpen(false)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                aria-label="Close notifications modal"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="space-y-3 border-b border-gray-100 px-4 py-3">
                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
                                placeholder="Search notifications"
                            />

                            <div className="flex flex-wrap items-center gap-2">
                                {[
                                    { value: 'all', label: 'All' },
                                    { value: 'read', label: 'Read' },
                                    { value: 'unread', label: 'Unread' },
                                ].map((filter) => (
                                    <button
                                        key={filter.value}
                                        type="button"
                                        onClick={() => setStatusFilter(filter.value)}
                                        className={`rounded-md px-3 py-1.5 text-xs font-medium ${statusFilter === filter.value ? 'bg-accent text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                    >
                                        {filter.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-4">
                            {filteredNotifications.length === 0 ? (
                                <div className="py-8 text-center">
                                    <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                                        <i className="fa-regular fa-bell text-lg" aria-hidden="true" />
                                    </div>
                                    <p className="text-sm font-medium text-gray-700">No notifications found</p>
                                    <p className="mt-1 text-xs text-gray-500">Try adjusting your search or filter.</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {filteredNotifications.map((item, index) => (
                                        <button
                                            key={`${item?.id ?? 'notification'}-${index}`}
                                            type="button"
                                            onClick={() => openNotificationDetails(item)}
                                            className="w-full rounded-md border border-gray-200 bg-gray-50 p-3 text-left hover:bg-gray-100"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900">{item?.title || 'Notification'}</p>
                                                    <p className="mt-1 text-xs text-gray-600">{item?.description || '-'}</p>
                                                </div>
                                                <div className="text-right">
                                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${item?.is_read ? 'bg-gray-200 text-gray-700' : 'bg-accent/10 text-accent'}`}>
                                                        {item?.is_read ? 'Read' : 'Unread'}
                                                    </span>
                                                    <p className="mt-1 text-[10px] text-gray-500">{formatTimeAgo(item?.created_at)}</p>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : null}

            {selectedNotification ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                            <h3 className="text-base font-semibold text-gray-900">Notification Details</h3>
                            <button
                                type="button"
                                onClick={() => setSelectedNotification(null)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100"
                                aria-label="Close notification details"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-4">
                            <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">{selectedNotification?.title || 'Notification'}</p>
                                        <p className="mt-1 text-xs text-gray-600">{selectedNotification?.description || '-'}</p>
                                    </div>
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${selectedNotification?.is_read ? 'bg-gray-200 text-gray-700' : 'bg-accent/10 text-accent'}`}>
                                        {selectedNotification?.is_read ? 'Read' : 'Unread'}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Created At</p>
                                    <p className="mt-1 text-sm text-gray-900">{formatDateTime(selectedNotification?.created_at)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Read At</p>
                                    <p className="mt-1 text-sm text-gray-900">{formatDateTime(selectedNotification?.read_at)}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Reference No.</p>
                                    <p className="mt-1 text-sm font-semibold text-gray-900">{selectedNotification?.reference_number || '-'}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Amount</p>
                                    <p className="mt-1 text-sm font-semibold text-accent">{selectedNotification?.amount !== null && selectedNotification?.amount !== undefined ? formatMoney(selectedNotification?.amount) : '-'}</p>
                                </div>

                                <div className="rounded-md border border-gray-200 p-3 md:col-span-2">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Processed By</p>
                                    <p className="mt-1 text-sm text-gray-900">{selectedNotification?.cashier_name || '-'}</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end border-t border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={() => setSelectedNotification(null)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                <i className="fa-solid fa-check" aria-hidden="true" />
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
