import { Head, router, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { buildReceiptHtml, printReceiptTemplate } from '@/utils/receiptPrinter';

export default function KioskHome() {
    const { auth, kioskData = {} } = usePage().props;
    const appName = import.meta.env.VITE_APP_NAME || 'DWCC Kiosk';

    const fullName = kioskData?.student_name || [auth?.user?.firstname, auth?.user?.middlename, auth?.user?.lastname, auth?.user?.suffix]
        .filter(Boolean)
        .join(' ') || 'Student';

    const studentId = kioskData?.student_id_number || auth?.user?.id_number || '-';
    const studentEmail = kioskData?.student_email || auth?.user?.email || '-';

    const outstandingBalance = Number(kioskData?.summary?.outstandingBalance ?? 0);
    const totalFees = Number(kioskData?.summary?.totalFees ?? 0);
    const amountPaid = Number(kioskData?.summary?.amountPaid ?? 0);
    const smartCardBalance = Number(kioskData?.summary?.smartCardBalance ?? 0);

    const [activeTab, setActiveTab] = useState('smartcard');
    const [smartCardAmount, setSmartCardAmount] = useState(0);
    const [onlineAmount, setOnlineAmount] = useState(0);
    const [showSmartNumpad, setShowSmartNumpad] = useState(false);
    const [showOnlineNumpad, setShowOnlineNumpad] = useState(false);
    const [isSmartCardProcessing, setIsSmartCardProcessing] = useState(false);
    const [smartCardResult, setSmartCardResult] = useState({
        isOpen: false,
        status: 'success',
        title: '',
        message: '',
        receipt: null,
    });

    const quickAmounts = useMemo(() => [1, 50, 100, 500, 1000], []);

    const peso = (value) => `₱ ${Number(value ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

    const canQuickAddSmart = (value) => smartCardAmount + value <= smartCardBalance;
    const canQuickAddOnline = (value) => onlineAmount + value <= outstandingBalance;

    const appendDigit = (currentValue, digit, maxValue) => {
        const base = currentValue <= 0 ? '' : String(Math.trunc(currentValue));
        const next = Number(`${base}${digit}`);

        if (Number.isNaN(next)) {
            return currentValue;
        }

        if (next > maxValue) {
            return currentValue;
        }

        return next;
    };

    const backspaceValue = (currentValue) => {
        const text = String(Math.trunc(currentValue));

        if (text.length <= 1) {
            return 0;
        }

        return Number(text.slice(0, -1));
    };

    const buildSmartCardReceiptData = ({ receipt, amount, status }) => {
        const receiptTitle = status === 'success' ? 'Smart Card Receipt' : 'Smart Card Payment Status';
        const amountLabel = status === 'success' ? 'Amount Paid' : 'Amount Attempted';
        const balanceLabel = status === 'success' ? 'Balance Left' : 'Balance Left';
        const processedAt = receipt?.processed_at || new Date().toISOString();

        return {
            receiptTitle,
            sections: [
                [
                    { label: 'Reference No', value: receipt?.reference_number || '-' },
                    { label: 'Student', value: receipt?.student_name || fullName || '-' },
                    { label: 'Student ID', value: receipt?.student_id_number || studentId || '-' },
                ],
                [
                    { label: 'Method', value: receipt?.payment_method || 'Smart Card' },
                    { label: amountLabel, value: peso(receipt?.amount_paid ?? amount), emphasis: true },
                    { label: balanceLabel, value: peso(receipt?.balance_left ?? smartCardBalance), emphasis: true },
                ],
                [
                    { label: 'Status', value: status === 'success' ? 'Successful' : 'Failed' },
                    { label: 'Processed At', value: formatDateTime(processedAt) },
                ],
            ],
            footerText: status === 'success'
                ? 'Thank you for your payment.'
                : 'Payment was not completed. Please try again.',
        };
    };

    const openSmartCardResultModal = ({ status, title, message, receipt }) => {
        setSmartCardResult({
            isOpen: true,
            status,
            title,
            message,
            receipt,
        });
    };

    const closeSmartCardResultModal = () => {
        setSmartCardResult((prev) => ({
            ...prev,
            isOpen: false,
        }));
    };

    const handlePrintSmartCardReceipt = () => {
        if (!smartCardResult.receipt) {
            return;
        }

        printReceiptTemplate({
            receiptTitle: smartCardResult.receipt.receiptTitle,
            sections: smartCardResult.receipt.sections,
            footerText: smartCardResult.receipt.footerText,
        });
    };

    const confirmSmartCardPayment = async () => {
        if (isSmartCardProcessing) {
            return;
        }

        const amount = smartCardAmount;

        if (amount <= 0) {
            await Swal.fire({
                icon: 'warning',
                title: 'Invalid Amount',
                text: 'Please enter a valid payment amount',
                confirmButtonColor: '#18392b',
            });
            return;
        }

        if (amount > smartCardBalance) {
            await Swal.fire({
                icon: 'error',
                title: 'Insufficient Balance',
                text: 'Your smart card balance is not enough for this payment',
                confirmButtonColor: '#18392b',
            });
            return;
        }

        const result = await Swal.fire({
            icon: 'question',
            title: 'Confirm Smart Card Payment',
            html: `<p>Proceed with smart card payment of <strong>${peso(amount)}</strong>?</p>`,
            showCancelButton: true,
            confirmButtonText: 'Yes, Proceed',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            confirmButtonColor: '#18392b',
            cancelButtonColor: '#6b7280',
        });

        if (!result.isConfirmed) {
            return;
        }

        setIsSmartCardProcessing(true);

        router.post(route('kiosk.payment.smart-card'), {
            amount,
        }, {
            preserveScroll: true,
            onSuccess: async (page) => {
                const flashError = page?.props?.flash?.error;
                const kioskReceipt = page?.props?.flash?.kiosk_receipt;
                const status = flashError ? 'error' : 'success';
                const receiptData = buildSmartCardReceiptData({
                    receipt: kioskReceipt,
                    amount,
                    status,
                });

                openSmartCardResultModal({
                    status,
                    title: flashError ? 'Payment Failed' : 'Payment Successful',
                    message: flashError
                        || `Payment of ${peso(amount)} has been processed successfully.`,
                    receipt: receiptData,
                });

                if (!flashError) {
                    setSmartCardAmount(0);
                    setShowSmartNumpad(false);
                }
            },
            onError: async (errors) => {
                const message = errors?.amount || 'Unable to process smart card payment.';
                const receiptData = buildSmartCardReceiptData({
                    receipt: null,
                    amount,
                    status: 'error',
                });

                openSmartCardResultModal({
                    status: 'error',
                    title: 'Payment Failed',
                    message,
                    receipt: receiptData,
                });
            },
            onFinish: () => {
                setIsSmartCardProcessing(false);
            },
        });
    };

    const confirmOnlinePayment = async () => {
        if (onlineAmount <= 0) {
            await Swal.fire({
                icon: 'warning',
                title: 'Invalid Amount',
                text: 'Please enter a valid payment amount',
                confirmButtonColor: '#18392b',
            });
            return;
        }

        if (onlineAmount > outstandingBalance) {
            await Swal.fire({
                icon: 'error',
                title: 'Amount Too High',
                text: `Payment amount cannot exceed your outstanding balance of ${peso(outstandingBalance)}`,
                confirmButtonColor: '#18392b',
            });
            return;
        }

        const result = await Swal.fire({
            icon: 'question',
            title: 'Confirm Payment',
            html: `<p>Are you sure you want to pay <strong>${peso(onlineAmount)}</strong> via online payment?</p>`,
            showCancelButton: true,
            reverseButtons: true,
            confirmButtonColor: '#18392b',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, Proceed',
            cancelButtonText: 'Cancel',
        });

        if (!result.isConfirmed) {
            return;
        }

        try {
            const response = await window.axios.post(route('kiosk.payment.online'), {
                amount: onlineAmount,
            });

            const checkoutUrl = response?.data?.checkout_url;

            if (!checkoutUrl) {
                throw new Error('Checkout URL was not returned by the server.');
            }

            setOnlineAmount(0);
            setShowOnlineNumpad(false);

            window.location.href = checkoutUrl;
        } catch (error) {
            const message = error?.response?.data?.message
                || error?.response?.data?.errors?.amount?.[0]
                || error?.message
                || 'Unable to initialize online payment checkout.';

            await Swal.fire({
                icon: 'error',
                title: 'Payment Failed',
                text: message,
                confirmButtonColor: '#18392b',
            });
        }
    };

    const confirmKioskLogout = async () => {
        const result = await Swal.fire({
            title: 'Logout?',
            text: 'Are you sure you want to logout from the kiosk portal?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, logout',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
            confirmButtonColor: '#18392b',
        });

        if (result.isConfirmed) {
            router.post(route('kiosk.logout'));
        }
    };

    return (
        <>
            <Head title="Dashboard" />

            <div className="h-screen w-screen overflow-hidden bg-white">
                <header className="flex items-center justify-between bg-[#18392b] px-4 py-4 text-white">
                    <h1 className="text-xl font-bold">{appName}</h1>
                    <button
                        type="button"
                        onClick={confirmKioskLogout}
                        className="rounded-lg bg-white/10 px-3 py-1.5 text-sm transition-colors hover:bg-white/20"
                    >
                        Logout
                    </button>
                </header>

                <main className="h-[calc(100vh-68px)] overflow-auto bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-4">
                    <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="flex flex-col">
                            <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-gradient-to-br from-[#18392b] to-[#0f2419] text-white shadow-lg">
                                <div className="px-6 pb-5 pt-6">
                                    <h2 className="mb-0.5 text-2xl font-bold">{fullName}</h2>
                                    <p className="text-sm opacity-60">
                                        <span className="font-mono">{studentId}</span>
                                        <span className="mx-2">•</span>
                                        <span>{studentEmail}</span>
                                    </p>
                                </div>

                                <div className="border-y border-white/10 bg-white/5 px-6 py-5">
                                    <p className="mb-2 text-xs uppercase tracking-wider opacity-60">Outstanding Balance</p>
                                    <p className="text-4xl font-bold">{peso(outstandingBalance)}</p>
                                </div>

                                <div className="flex-1 px-6 py-5">
                                    <div className="mb-4 grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="mb-2 text-xs opacity-60">Total Fees</p>
                                            <p className="text-lg font-semibold">{peso(totalFees)}</p>
                                        </div>

                                        <div>
                                            <p className="mb-2 text-xs opacity-60">Amount Paid</p>
                                            <p className="text-lg font-semibold">{peso(amountPaid)}</p>
                                        </div>
                                    </div>

                                    <div className="mt-auto pt-4">
                                        <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/15 p-4">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="mb-1 text-xs opacity-70">Smart Card</p>
                                                    <p className="text-2xl font-bold">{peso(smartCardBalance)}</p>
                                                </div>
                                                <svg className="h-10 w-10 opacity-40" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                    <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="relative flex flex-col">
                            <h2 className="mb-3 text-xl font-bold text-gray-800">Payment</h2>

                            <div className="mb-3 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveTab('smartcard');
                                        setShowOnlineNumpad(false);
                                    }}
                                    className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${activeTab === 'smartcard' ? 'bg-[#18392b] text-white' : 'border-2 border-gray-200 bg-white text-gray-700'}`}
                                >
                                    Smart Card
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setActiveTab('online');
                                        setShowSmartNumpad(false);
                                    }}
                                    className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${activeTab === 'online' ? 'bg-[#18392b] text-white' : 'border-2 border-gray-200 bg-white text-gray-700'}`}
                                >
                                    Pay Online
                                </button>
                            </div>

                            {activeTab === 'smartcard' ? (
                                <div className="relative flex flex-1 flex-col overflow-hidden rounded-xl bg-white p-4 shadow-md">
                                    <div className="flex flex-1 flex-col space-y-3">
                                        <div className="rounded-lg bg-gray-50 p-3">
                                            <p className="mb-1 text-xs text-gray-600">Current Smart Card Balance</p>
                                            <p className="text-xl font-bold text-gray-800">{peso(smartCardBalance)}</p>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-sm font-semibold text-gray-700">Payment Amount</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={smartCardAmount}
                                                    readOnly
                                                    className="w-full rounded-lg border-2 border-gray-300 px-3 py-2 pr-10 text-base focus:border-[#18392b] focus:outline-none"
                                                    placeholder="Enter amount"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowSmartNumpad((value) => !value)}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 transition-colors hover:text-[#18392b]"
                                                >
                                                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <div className="mb-2 flex items-center justify-between">
                                                <p className="text-xs text-gray-600">Quick Add</p>
                                                <button
                                                    type="button"
                                                    onClick={() => setSmartCardAmount((value) => (value >= 50 ? value - 50 : 0))}
                                                    className="rounded border border-red-300 px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                                                >
                                                    - Reduce
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-5 gap-2">
                                                {quickAmounts.map((amount) => (
                                                    <button
                                                        key={`smart-quick-${amount}`}
                                                        type="button"
                                                        disabled={!canQuickAddSmart(amount)}
                                                        onClick={() => setSmartCardAmount((value) => value + amount)}
                                                        className={`rounded-lg border-2 px-2 py-2 text-xs font-semibold transition-colors ${canQuickAddSmart(amount) ? 'border-gray-300 hover:border-[#18392b] hover:bg-[#18392b] hover:text-white' : 'cursor-not-allowed border-gray-300 opacity-50'}`}
                                                    >
                                                        ₱ {amount}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={confirmSmartCardPayment}
                                            disabled={isSmartCardProcessing}
                                            className="mt-auto w-full rounded-lg bg-[#18392b] py-2.5 font-semibold text-white transition-colors hover:bg-[#0f2419] disabled:cursor-not-allowed disabled:opacity-70"
                                        >
                                            {isSmartCardProcessing ? 'Processing...' : 'Confirm Payment'}
                                        </button>
                                    </div>

                                    <div className={`absolute inset-0 rounded-xl bg-white p-4 transition-all duration-300 ease-in-out ${showSmartNumpad ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}>
                                        <div className="flex h-full flex-col">
                                            <div className="mb-3 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold text-gray-800">Enter Amount</h3>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowSmartNumpad(false)}
                                                    className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
                                                >
                                                    ↓ Hide
                                                </button>
                                            </div>

                                            <div className="mb-4">
                                                <div className="rounded-lg border-2 border-gray-300 bg-gray-50 p-4 text-center">
                                                    <p className="mb-1 text-xs text-gray-500">Payment Amount</p>
                                                    <p className="text-3xl font-bold text-gray-800">{peso(smartCardAmount)}</p>
                                                </div>
                                            </div>

                                            <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
                                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                                    <button
                                                        key={`smart-num-${num}`}
                                                        type="button"
                                                        onClick={() => setSmartCardAmount((value) => appendDigit(value, num, smartCardBalance))}
                                                        className="rounded-lg border-2 border-gray-300 px-4 py-3 text-lg font-semibold transition-colors hover:border-[#18392b] hover:bg-[#18392b] hover:text-white"
                                                    >
                                                        {num}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() => setSmartCardAmount(0)}
                                                    className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100"
                                                >
                                                    Clear
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setSmartCardAmount((value) => appendDigit(value, 0, smartCardBalance))}
                                                    className="rounded-lg border-2 border-gray-300 px-4 py-3 text-lg font-semibold transition-colors hover:border-[#18392b] hover:bg-[#18392b] hover:text-white"
                                                >
                                                    0
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setSmartCardAmount((value) => backspaceValue(value))}
                                                    className="rounded-lg border-2 border-yellow-300 bg-yellow-50 px-4 py-3 text-lg font-semibold text-yellow-700 transition-colors hover:bg-yellow-100"
                                                >
                                                    ⌫
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {activeTab === 'online' ? (
                                <div className="relative flex flex-1 flex-col overflow-hidden rounded-xl bg-white p-4 shadow-md">
                                    <div className="flex flex-1 flex-col space-y-3">
                                        <div className="border-b border-gray-200 pb-3 text-center">
                                            <p className="mb-1 text-lg font-bold text-gray-800">Online Payment</p>
                                            <p className="text-sm text-gray-600">Pay using QRPh via PayMongo Checkout</p>
                                        </div>

                                        <div>
                                            <label className="mb-1.5 block text-sm font-semibold text-gray-700">Payment Amount</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={onlineAmount}
                                                    readOnly
                                                    className="w-full rounded-lg border-2 border-gray-300 px-3 py-2 pr-10 text-base focus:border-[#18392b] focus:outline-none"
                                                    placeholder="Enter amount"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowOnlineNumpad((value) => !value)}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 transition-colors hover:text-[#18392b]"
                                                >
                                                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <div className="mb-2 flex items-center justify-between">
                                                <p className="text-xs text-gray-600">Quick Add</p>
                                                <button
                                                    type="button"
                                                    onClick={() => setOnlineAmount((value) => (value >= 50 ? value - 50 : 0))}
                                                    className="rounded border border-red-300 px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                                                >
                                                    - Reduce
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-5 gap-2">
                                                {quickAmounts.map((amount) => (
                                                    <button
                                                        key={`online-quick-${amount}`}
                                                        type="button"
                                                        disabled={!canQuickAddOnline(amount)}
                                                        onClick={() => setOnlineAmount((value) => value + amount)}
                                                        className={`rounded-lg border-2 px-2 py-2 text-xs font-semibold transition-colors ${canQuickAddOnline(amount) ? 'border-gray-300 hover:border-[#18392b] hover:bg-[#18392b] hover:text-white' : 'cursor-not-allowed border-gray-300 opacity-50'}`}
                                                    >
                                                        ₱ {amount}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={confirmOnlinePayment}
                                            className="mt-auto w-full rounded-lg bg-[#18392b] py-2.5 font-semibold text-white transition-colors hover:bg-[#0f2419]"
                                        >
                                            Proceed to Online Payment
                                        </button>
                                    </div>

                                    <div className={`absolute inset-0 rounded-xl bg-white p-4 transition-all duration-300 ease-in-out ${showOnlineNumpad ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}>
                                        <div className="flex h-full flex-col">
                                            <div className="mb-3 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold text-gray-800">Enter Amount</h3>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowOnlineNumpad(false)}
                                                    className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
                                                >
                                                    ↓ Hide
                                                </button>
                                            </div>

                                            <div className="mb-4">
                                                <div className="rounded-lg border-2 border-gray-300 bg-gray-50 p-4 text-center">
                                                    <p className="mb-1 text-xs text-gray-500">Payment Amount</p>
                                                    <p className="text-3xl font-bold text-gray-800">{peso(onlineAmount)}</p>
                                                </div>
                                            </div>

                                            <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
                                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                                    <button
                                                        key={`online-num-${num}`}
                                                        type="button"
                                                        onClick={() => setOnlineAmount((value) => appendDigit(value, num, outstandingBalance))}
                                                        className="rounded-lg border-2 border-gray-300 px-4 py-3 text-lg font-semibold transition-colors hover:border-[#18392b] hover:bg-[#18392b] hover:text-white"
                                                    >
                                                        {num}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() => setOnlineAmount(0)}
                                                    className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100"
                                                >
                                                    Clear
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setOnlineAmount((value) => appendDigit(value, 0, outstandingBalance))}
                                                    className="rounded-lg border-2 border-gray-300 px-4 py-3 text-lg font-semibold transition-colors hover:border-[#18392b] hover:bg-[#18392b] hover:text-white"
                                                >
                                                    0
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setOnlineAmount((value) => backspaceValue(value))}
                                                    className="rounded-lg border-2 border-yellow-300 bg-yellow-50 px-4 py-3 text-lg font-semibold text-yellow-700 transition-colors hover:bg-yellow-100"
                                                >
                                                    ⌫
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </main>
            </div>

            {smartCardResult.isOpen ? (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Smart Card Payment</p>
                                <h3 className="text-lg font-semibold text-gray-900">Receipt Preview</h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeSmartCardResultModal}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 text-gray-600 transition-colors hover:bg-gray-100"
                                aria-label="Close payment result"
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                        </div>

                        <div className="grid gap-0 lg:grid-cols-2">
                            <div className="border-b border-gray-200 bg-gray-50 p-5 lg:border-b-0 lg:border-r">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Receipt Preview</p>
                                <div className="mt-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                                    {smartCardResult.receipt ? (
                                        <iframe
                                            title="Receipt preview"
                                            className="h-[520px] w-full rounded-lg border border-gray-200"
                                            srcDoc={buildReceiptHtml({
                                                receiptTitle: smartCardResult.receipt.receiptTitle,
                                                sections: smartCardResult.receipt.sections,
                                                footerText: smartCardResult.receipt.footerText,
                                                autoPrint: false,
                                            })}
                                        />
                                    ) : (
                                        <div className="flex h-[520px] items-center justify-center rounded-lg border border-dashed border-gray-300 text-sm text-gray-500">
                                            Receipt preview unavailable.
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-6">
                                <span
                                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${smartCardResult.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                                >
                                    {smartCardResult.status === 'success' ? 'Success' : 'Failed'}
                                </span>

                                <h4 className="mt-3 text-xl font-semibold text-gray-900">{smartCardResult.title}</h4>
                                <p className="mt-2 text-sm text-gray-600">{smartCardResult.message}</p>

                                <div className="mt-6 flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={handlePrintSmartCardReceipt}
                                        className="inline-flex items-center gap-2 rounded-lg bg-[#18392b] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0f2419]"
                                    >
                                        <i className="fa-solid fa-print" aria-hidden="true" />
                                        Print Receipt
                                    </button>
                                    <button
                                        type="button"
                                        onClick={closeSmartCardResultModal}
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
