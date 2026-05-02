import { useEffect, useState } from 'react';

const SIDENAV_STATE_KEY = 'dwcc:system-sidenav-collapsed';

export function useSystemSideNavState() {
    const [isSideNavCollapsed, setIsSideNavCollapsed] = useState(() => {
        if (typeof window === 'undefined') {
            return false;
        }

        try {
            return window.localStorage.getItem(SIDENAV_STATE_KEY) === 'true';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(SIDENAV_STATE_KEY, String(isSideNavCollapsed));
        } catch {
            // no-op when localStorage is unavailable
        }
    }, [isSideNavCollapsed]);

    return {
        isSideNavCollapsed,
        toggleSideNav: () => setIsSideNavCollapsed((previous) => !previous),
    };
}
