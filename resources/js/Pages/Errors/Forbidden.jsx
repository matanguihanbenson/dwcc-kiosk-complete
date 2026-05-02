import { Head, Link, usePage } from '@inertiajs/react';

export default function Forbidden({ message }) {
    const { auth } = usePage().props;
    const role = auth?.system?.role ?? auth?.user?.role ?? '';
    const isSystemRole = role !== '';

    return (
        <>
            <Head title="403 Forbidden" />

            <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10">
                <div className="w-full max-w-xl rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">Error 403</p>
                    <h1 className="mt-2 text-3xl font-bold text-gray-900">Access Forbidden</h1>
                    <p className="mt-3 text-sm text-gray-600">
                        {message || 'You are not allowed to access this page with your current role permissions.'}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href={isSystemRole ? route('system.home') : route('student.login')}
                            className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent/90"
                        >
                            {isSystemRole ? 'Back to Dashboard' : 'Go to Login'}
                        </Link>

                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Go Back
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
