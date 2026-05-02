<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $appName }} Payment Receipt</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background: #f3f4f6;
            font-family: Arial, Helvetica, sans-serif;
            color: #111827;
        }
        .wrapper {
            width: 100%;
            background: #f3f4f6;
            padding: 24px 12px;
        }
        .container {
            width: 100%;
            max-width: 640px;
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 14px;
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #18392b 0%, #0f2419 100%);
            padding: 22px 24px;
        }
        .header-kicker {
            margin: 0;
            font-size: 12px;
            line-height: 1.2;
            color: #d1fae5;
            text-transform: uppercase;
            letter-spacing: 0.8px;
        }
        .header-title {
            margin: 4px 0 0;
            font-size: 20px;
            line-height: 1.2;
            color: #ffffff;
            font-weight: 700;
        }
        .header-subtitle {
            margin: 4px 0 0;
            font-size: 13px;
            line-height: 1.35;
            color: #d1fae5;
        }
        .content-pad {
            padding-left: 24px;
            padding-right: 24px;
        }
        .intro {
            padding-top: 22px;
            padding-bottom: 10px;
        }
        .intro p {
            margin: 0;
            font-size: 14px;
            line-height: 1.6;
            color: #374151;
        }
        .intro p + p {
            margin-top: 6px;
        }
        .summary {
            padding-top: 12px;
        }
        .summary-col {
            width: 50%;
            vertical-align: top;
            padding-bottom: 10px;
        }
        .summary-col.left {
            padding-right: 6px;
        }
        .summary-col.right {
            padding-left: 6px;
        }
        .summary-card {
            border: 1px solid #bbf7d0;
            border-radius: 10px;
            background: #f0fdf4;
        }
        .summary-card.alt {
            border-color: #c7f0d5;
            background: #ecfdf3;
        }
        .summary-body {
            padding: 12px;
        }
        .summary-label {
            margin: 0;
            font-size: 11px;
            color: #14532d;
            text-transform: uppercase;
            letter-spacing: 0.6px;
        }
        .summary-value {
            margin: 6px 0 0;
            font-size: 22px;
            color: #18392b;
            font-weight: 700;
            line-height: 1.2;
            word-break: break-word;
        }
        .block {
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            overflow: hidden;
        }
        .block-title {
            padding: 12px 14px;
            background: #f9fafb;
            border-bottom: 1px solid #e5e7eb;
            font-size: 12px;
            font-weight: 700;
            color: #374151;
            text-transform: uppercase;
            letter-spacing: 0.7px;
        }
        .block-body {
            padding: 14px;
        }
        .field-label {
            width: 42%;
            padding: 4px 0;
            font-size: 13px;
            color: #6b7280;
            vertical-align: top;
        }
        .field-value {
            padding: 4px 0;
            font-size: 13px;
            color: #111827;
            vertical-align: top;
            word-break: break-word;
        }
        .field-value.strong {
            font-weight: 700;
        }
        .notice {
            padding-top: 18px;
            padding-bottom: 22px;
        }
        .notice p {
            margin: 0;
            font-size: 12px;
            line-height: 1.6;
            color: #6b7280;
        }
        .footer {
            padding: 14px 24px;
            background: #f9fafb;
            border-top: 1px solid #e5e7eb;
        }
        .footer p {
            margin: 0;
            font-size: 12px;
            color: #6b7280;
        }

        @media only screen and (max-width: 600px) {
            .wrapper {
                padding: 10px 6px !important;
            }
            .header {
                padding: 16px !important;
            }
            .content-pad {
                padding-left: 16px !important;
                padding-right: 16px !important;
            }
            .footer {
                padding: 12px 16px !important;
            }
            .header-title {
                font-size: 18px !important;
            }
            .header-subtitle,
            .intro p,
            .field-label,
            .field-value {
                font-size: 13px !important;
            }
            .summary-col,
            .summary-col.left,
            .summary-col.right {
                display: block !important;
                width: 100% !important;
                padding-left: 0 !important;
                padding-right: 0 !important;
            }
            .summary-value {
                font-size: 20px !important;
            }
            .field-label,
            .field-value {
                display: block !important;
                width: 100% !important;
                padding: 2px 0 !important;
            }
            .field-value {
                padding-bottom: 8px !important;
            }
        }
    </style>
</head>
<body>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="wrapper">
    <tr>
        <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="container">
                <tr>
                    <td class="header">
                        <p class="header-kicker">{{ $portalLabel }}</p>
                        <h1 class="header-title">Payment Receipt</h1>
                        <p class="header-subtitle">{{ $appName }}</p>
                    </td>
                </tr>

                <tr>
                    <td class="content-pad intro">
                        <p>Hello {{ $studentName ?: 'Student' }},</p>
                        <p>Your payment has been successfully posted. Please keep this email as your official kiosk transaction receipt.</p>
                    </td>
                </tr>

                <tr>
                    <td class="content-pad summary">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                            <tr>
                                <td class="summary-col left">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="summary-card">
                                        <tr>
                                            <td class="summary-body">
                                                <p class="summary-label">Amount Paid</p>
                                                <p class="summary-value">₱{{ $amountPaid }}</p>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                                <td class="summary-col right">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="summary-card alt">
                                        <tr>
                                            <td class="summary-body">
                                                <p class="summary-label">Remaining Balance</p>
                                                <p class="summary-value">₱{{ $balanceLeft }}</p>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <tr>
                    <td class="content-pad" style="padding-top:8px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="block">
                            <tr>
                                <td class="block-title">Transaction Details</td>
                            </tr>
                            <tr>
                                <td class="block-body">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                        <tr>
                                            <td class="field-label">Reference Number</td>
                                            <td class="field-value strong">{{ $referenceNumber }}</td>
                                        </tr>
                                        <tr>
                                            <td class="field-label">Payment Method</td>
                                            <td class="field-value">{{ $paymentMethod }}</td>
                                        </tr>
                                        <tr>
                                            <td class="field-label">Paid At</td>
                                            <td class="field-value">{{ $paidAt }}</td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <tr>
                    <td class="content-pad" style="padding-top:12px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="block">
                            <tr>
                                <td class="block-title">Student Details</td>
                            </tr>
                            <tr>
                                <td class="block-body">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                        <tr>
                                            <td class="field-label">Student Name</td>
                                            <td class="field-value">{{ $studentName ?: '-' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="field-label">Student ID</td>
                                            <td class="field-value">{{ $studentIdNumber ?: '-' }}</td>
                                        </tr>
                                        <tr>
                                            <td class="field-label">Email</td>
                                            <td class="field-value">{{ $studentEmail ?: '-' }}</td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <tr>
                    <td class="content-pad notice">
                        <p>If you did not initiate this payment, please contact the cashier or system administrator immediately.</p>
                    </td>
                </tr>

                <tr>
                    <td class="footer">
                        <p>© {{ now()->year }} {{ $appName }}. All rights reserved.</p>
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
