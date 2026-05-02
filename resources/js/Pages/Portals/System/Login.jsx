import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function SystemLogin({ status }) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        id_number: '',
        password: '',
        remember: false,
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('system.login.store'));
    };

    return (
        <>
            <Head title="System Portal Login" />

            <div className="min-h-screen bg-gray-100 px-4 py-10">
                <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
                    <div className="w-full rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-10">
                        <div className="mb-7 flex flex-col items-center text-center">
                            <img src="/assets/images/eceasypay-logo.png" alt="E-CeasyPay" className="h-14 w-auto" />
                            <h1 className="mt-4 text-2xl font-semibold text-gray-900">System Portal</h1>
                            <p className="mt-1 text-sm text-gray-500">Sign in to manage records and transactions.</p>
                        </div>

                        {status ? <p className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{status}</p> : null}

                        <form className="space-y-4" onSubmit={submit}>
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600" htmlFor="id_number">
                                    ID Number
                                </label>
                                <input
                                    id="id_number"
                                    type="text"
                                    value={data.id_number}
                                    onChange={(event) => setData('id_number', event.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                                    required
                                />
                                {errors.id_number ? <p className="mt-1 text-sm text-red-600">{errors.id_number}</p> : null}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600" htmlFor="password">
                                    Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 pr-10 text-gray-900 placeholder:text-gray-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                                        required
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
                                {errors.password ? <p className="mt-1 text-sm text-red-600">{errors.password}</p> : null}
                            </div>

                            <label className="flex items-center gap-2 text-sm text-gray-700" htmlFor="remember">
                                <input
                                    id="remember"
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="rounded border-gray-300"
                                />
                                Remember me
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing ? 'Signing in...' : 'Sign in'}
                            </button>
                        </form>
                    </div>

                </div>
            </div>
        </>
    );
}
