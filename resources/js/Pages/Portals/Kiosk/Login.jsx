import { Head, useForm } from '@inertiajs/react';
import { useMemo, useRef, useState } from 'react';
import Swal from 'sweetalert2';

export default function KioskLogin() {
    const { data, setData, post, processing, errors } = useForm({
        rfid_number: '',
        password: '',
    });
    const [step, setStep] = useState('rfid');
    const [verifiedStudentName, setVerifiedStudentName] = useState('');
    const [isShiftEnabled, setIsShiftEnabled] = useState(true);
    const [isCapsLockEnabled, setIsCapsLockEnabled] = useState(false);
    const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const lastKeyPressRef = useRef({ key: '', timestamp: 0 });
    const isPasswordStep = step === 'password';
    const isKeyboardOpen = isPasswordStep && isKeyboardVisible;

    const keyboardRows = useMemo(() => ([
        [
            { key: '`', shifted: '~', flex: 1 },
            { key: '1', shifted: '!', flex: 1 },
            { key: '2', shifted: '@', flex: 1 },
            { key: '3', shifted: '#', flex: 1 },
            { key: '4', shifted: '$', flex: 1 },
            { key: '5', shifted: '%', flex: 1 },
            { key: '6', shifted: '^', flex: 1 },
            { key: '7', shifted: '&', flex: 1 },
            { key: '8', shifted: '*', flex: 1 },
            { key: '9', shifted: '(', flex: 1 },
            { key: '0', shifted: ')', flex: 1 },
            { key: '-', shifted: '_', flex: 1 },
            { key: '=', shifted: '+', flex: 1 },
            { key: 'backspace', label: 'Backspace', isAction: true, flex: 2 },
        ],
        [
            { key: 'tab', label: 'Tab', isAction: true, flex: 1.5 },
            { key: 'q', flex: 1 },
            { key: 'w', flex: 1 },
            { key: 'e', flex: 1 },
            { key: 'r', flex: 1 },
            { key: 't', flex: 1 },
            { key: 'y', flex: 1 },
            { key: 'u', flex: 1 },
            { key: 'i', flex: 1 },
            { key: 'o', flex: 1 },
            { key: 'p', flex: 1 },
            { key: '[', shifted: '{', flex: 1 },
            { key: ']', shifted: '}', flex: 1 },
            { key: '\\', shifted: '|', flex: 1.5 },
        ],
        [
            { key: 'caps', label: 'Caps', isAction: true, flex: 1.6 },
            { key: 'a', flex: 1 },
            { key: 's', flex: 1 },
            { key: 'd', flex: 1 },
            { key: 'f', flex: 1 },
            { key: 'g', flex: 1 },
            { key: 'h', flex: 1 },
            { key: 'j', flex: 1 },
            { key: 'k', flex: 1 },
            { key: 'l', flex: 1 },
            { key: ';', shifted: ':', flex: 1 },
            { key: "'", shifted: '"', flex: 1 },
            { key: 'enter', label: 'Enter', isAction: true, flex: 2 },
        ],
        [
            { key: 'shift', label: 'Shift', isAction: true, flex: 1.6 },
            { key: 'z', flex: 1 },
            { key: 'x', flex: 1 },
            { key: 'c', flex: 1 },
            { key: 'v', flex: 1 },
            { key: 'b', flex: 1 },
            { key: 'n', flex: 1 },
            { key: 'm', flex: 1 },
            { key: ',', shifted: '<', flex: 1 },
            { key: '.', shifted: '>', flex: 1 },
            { key: '/', shifted: '?', flex: 1 },
            { key: 'clear', label: 'Clear', isAction: true, flex: 1.6 },
        ],
        [
            { key: 'space', label: 'Space', isAction: true, flex: 8 },
            { key: '.', label: '.', flex: 1 },
            { key: '@', label: '@', flex: 1 },
            { key: '_', label: '_', flex: 1 },
            { key: '-', label: '-', flex: 1 },
            { key: '+', label: '+', flex: 1 },
            { key: '/', label: '/', flex: 1 },
            { key: '?', label: '?', flex: 1 },
        ],
    ]), []);

    const appendPasswordCharacter = (value) => {
        setData('password', `${data.password || ''}${value}`);
    };

    const removePasswordCharacter = () => {
        const value = String(data.password || '');
        setData('password', value.length > 0 ? value.slice(0, -1) : '');
    };

    const clearPassword = () => {
        setData('password', '');
    };

    const resolveKeyboardCharacter = (keyData) => {
        const baseKey = String(keyData?.key || '');

        if (!baseKey) {
            return '';
        }

        const shiftForSymbol = Boolean(isShiftEnabled && keyData?.shifted);
        const targetValue = shiftForSymbol ? keyData.shifted : baseKey;

        if (/^[A-Za-z]$/.test(targetValue)) {
            const shouldUppercase = isShiftEnabled || isCapsLockEnabled;
            return shouldUppercase ? targetValue.toUpperCase() : targetValue.toLowerCase();
        }

        return targetValue;
    };

    const shouldIgnoreKeyPress = (key) => {
        const now = Date.now();
        const lastKey = lastKeyPressRef.current.key;
        const lastTimestamp = lastKeyPressRef.current.timestamp;

        if (key === lastKey && now - lastTimestamp < 80) {
            return true;
        }

        lastKeyPressRef.current = { key, timestamp: now };
        return false;
    };

    const handleKeyboardKeyPress = (keyData) => {
        const key = String(keyData?.key || '');

        if (!key || shouldIgnoreKeyPress(key)) {
            return;
        }

        if (key === 'shift') {
            setIsShiftEnabled((value) => !value);
            return;
        }

        if (key === 'caps') {
            setIsCapsLockEnabled((value) => !value);
            return;
        }

        if (key === 'backspace') {
            removePasswordCharacter();
            return;
        }

        if (key === 'space') {
            appendPasswordCharacter(' ');
            return;
        }

        if (key === 'tab') {
            appendPasswordCharacter('    ');
            return;
        }

        if (key === 'enter') {
            return;
        }

        if (key === 'clear') {
            clearPassword();
            return;
        }

        const value = resolveKeyboardCharacter(keyData);

        if (value) {
            appendPasswordCharacter(value);

            if (isShiftEnabled) {
                setIsShiftEnabled(false);
            }
        }
    };

    const showRfidAlert = async (formErrors = {}) => {
        const alertCode = String(formErrors?.rfid_alert_code || '').toLowerCase();
        const message = formErrors?.rfid_number || formErrors?.password || formErrors?.message || 'Unable to login via RFID. Please try again.';

        const alertConfig = {
            blocked: {
                icon: 'error',
                title: 'Smart Card Blocked',
            },
            lost: {
                icon: 'warning',
                title: 'Smart Card Lost',
            },
            deactivated: {
                icon: 'info',
                title: 'Smart Card Deactivated',
            },
            unrecognized: {
                icon: 'error',
                title: 'Unrecognized RFID',
            },
        };

        const config = alertConfig[alertCode] || {
            icon: 'error',
            title: 'Login Failed',
        };

        await Swal.fire({
            icon: config.icon,
            title: config.title,
            text: message,
            confirmButtonColor: '#18392b',
        });
    };

    const verifyRfid = async (event) => {
        event.preventDefault();

        try {
            const response = await window.axios.post(route('kiosk.rfid.check', {}, false), {
                rfid_number: data.rfid_number,
            });

            setVerifiedStudentName(String(response?.data?.student_name || ''));
            setIsShiftEnabled(true);
            setIsCapsLockEnabled(false);
            setIsKeyboardVisible(false);
            setShowPassword(false);
            setStep('password');
        } catch (error) {
            await showRfidAlert({
                ...error?.response?.data,
                rfid_number: error?.response?.data?.message || error?.response?.data?.errors?.rfid_number?.[0],
            });
        }
    };

    const submit = (event) => {
        event.preventDefault();

        post(route('kiosk.login.store', {}, false), {
            onSuccess: () => {
                setData('rfid_number', '');
                setData('password', '');
                setStep('rfid');
                setVerifiedStudentName('');
                setIsShiftEnabled(true);
                setIsCapsLockEnabled(false);
                setIsKeyboardVisible(false);
                setShowPassword(false);
            },
            onError: async (formErrors) => {
                await showRfidAlert(formErrors);
            },
        });
    };

    return (
        <>
            <Head title="Kiosk RFID Login" />

            <div className={`min-h-screen bg-gray-100 px-3 py-8 sm:px-4 sm:py-10 ${isKeyboardOpen ? 'pb-[29rem] sm:pb-[32rem]' : isPasswordStep ? 'pb-20' : ''}`}>
                <div className={`mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-2xl justify-center sm:min-h-[calc(100vh-5rem)] ${isKeyboardOpen ? 'items-start pt-4 sm:pt-6' : 'items-center'}`}>
                    <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
                        <div className="mb-7 flex flex-col items-center text-center">
                            <img src="/assets/images/eceasypay-logo.png" alt="E-CeasyPay" className="h-14 w-auto" />
                            <h1 className="mt-4 text-2xl font-semibold text-gray-900">Kiosk Login</h1>
                        </div>

                        {step === 'rfid' ? (
                            <form className="mx-auto w-full max-w-md space-y-4" onSubmit={verifyRfid}>
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600" htmlFor="rfid_number">
                                        RFID Input
                                    </label>
                                    <input
                                        id="rfid_number"
                                        type="text"
                                        autoFocus
                                        value={data.rfid_number}
                                        onChange={(event) => setData('rfid_number', event.target.value)}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                                        required
                                    />
                                    {errors.rfid_number ? <p className="mt-1 text-sm text-red-600">{errors.rfid_number}</p> : null}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? 'Checking RFID...' : 'Check RFID'}
                                </button>
                            </form>
                        ) : null}

                        {isPasswordStep ? (
                            <form className="space-y-4" onSubmit={submit}>
                                <div className="mx-auto w-full max-w-md">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-600" htmlFor="password">
                                            Student Portal Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoFocus
                                                value={data.password}
                                                onChange={(event) => setData('password', event.target.value)}
                                                className="w-full rounded-lg border border-gray-300 px-3 py-3 pr-12 text-base text-gray-900 placeholder:text-gray-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((value) => !value)}
                                                className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-gray-500 transition-colors hover:text-gray-700"
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
                                            </button>
                                        </div>
                                        {errors.password ? <p className="mt-1 text-sm text-red-600">{errors.password}</p> : null}
                                    </div>
                                </div>

                                <div className="mx-auto w-full max-w-md">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {processing ? 'Verifying...' : 'Continue to Kiosk'}
                                    </button>
                                </div>

                                <div className="mx-auto w-full max-w-md">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStep('rfid');
                                            setData('password', '');
                                            setVerifiedStudentName('');
                                            setIsShiftEnabled(true);
                                            setIsCapsLockEnabled(false);
                                            setIsKeyboardVisible(false);
                                            setShowPassword(false);
                                        }}
                                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                                    >
                                        Use a different RFID
                                    </button>
                                </div>
                            </form>
                        ) : null}
                    </div>
                </div>

                {isPasswordStep && !isKeyboardVisible ? (
                    <div className="fixed inset-x-0 bottom-0 z-[120] w-screen px-0 pb-0">
                        <button
                            type="button"
                            onClick={() => setIsKeyboardVisible(true)}
                            className="block w-full rounded-none bg-accent px-4 py-3 text-base font-semibold text-white shadow-lg transition-colors hover:bg-accent/90"
                        >
                            Show Keyboard
                        </button>
                    </div>
                ) : null}

                {isPasswordStep ? (
                    <div className={`fixed left-0 right-0 bottom-0 z-[110] w-screen transform px-0 transition-transform duration-300 ease-in-out ${isKeyboardVisible ? 'translate-y-0' : 'translate-y-full'}`}>
                        <div className="w-screen rounded-t-2xl border border-gray-200 bg-white p-2 pb-3 shadow-2xl sm:p-4">
                            <div className="mb-3">
                                <button
                                    type="button"
                                    onClick={() => setIsKeyboardVisible(false)}
                                    className="block w-full rounded-lg bg-accent px-4 py-3 text-base font-semibold text-white shadow-lg transition-colors hover:bg-accent/90"
                                >
                                    Hide Keyboard
                                </button>
                            </div>

                            <div className="space-y-2">
                                {keyboardRows.map((row, rowIndex) => (
                                    <div key={`fixed-keyboard-row-${rowIndex}`} className="flex w-screen gap-1 sm:gap-2">
                                        {row.map((keyData, keyIndex) => (
                                            <button
                                                key={`fixed-keyboard-key-${rowIndex}-${keyIndex}-${keyData.key}`}
                                                type="button"
                                                onPointerDown={(event) => {
                                                    event.preventDefault();
                                                    handleKeyboardKeyPress(keyData);
                                                }}
                                                onClick={() => handleKeyboardKeyPress(keyData)}
                                                style={{ flex: keyData.flex || 1 }}
                                                className={`min-h-12 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors sm:min-h-14 sm:text-sm ${(keyData.key === 'shift' && isShiftEnabled) || (keyData.key === 'caps' && isCapsLockEnabled) ? 'border-accent bg-accent/10 text-accent' : 'border-gray-300 bg-gray-50 text-gray-800 hover:border-accent hover:text-accent'}`}
                                            >
                                                {keyData.label || (resolveKeyboardCharacter(keyData) || keyData.key)}
                                            </button>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
