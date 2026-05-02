import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';

export async function confirmPortalLogout(logoutRoute, options = {}) {
    const result = await Swal.fire({
        title: options.title ?? 'Logout?',
        text: options.text ?? 'Are you sure you want to logout?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: options.confirmButtonText ?? 'Yes, logout',
        cancelButtonText: options.cancelButtonText ?? 'Cancel',
        reverseButtons: true,
    });

    if (result.isConfirmed) {
        router.post(logoutRoute);
        return true;
    }

    return false;
}
