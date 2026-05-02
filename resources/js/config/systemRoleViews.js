export const SYSTEM_ROLE_VIEWS = {
    finance: {
        title: 'Finance Dashboard',
    },
    admin: {
        title: 'Admin Dashboard',
    },
    cashier: {
        title: 'Cashier Dashboard',
    },
};

export function getSystemRoleView(role) {
    const normalizedRole = (role ?? '').toString().trim().toLowerCase();

    return SYSTEM_ROLE_VIEWS[normalizedRole] ?? {
        title: 'System Dashboard',
    };
}
