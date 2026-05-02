# DWCC Payment Kiosk - Defense Brief

Purpose: This document is a talk track for client defense. It explains the system in clear, separate concerns.

## 1) System Overview
- The system provides three portals: Student, Kiosk, and System (Admin/Cashier/Finance).
- Students can view balances, transactions, and print receipts.
- The kiosk handles RFID login and payment (smart card or online via PayMongo).
- The system portal handles assessment, smart card loading, student management, and audit logs.

## 2) High-Level Architecture
- Backend: Laravel 12 (PHP 8.2) with MVC and Inertia.
- Frontend: React + Inertia + Vite + Tailwind CSS.
- Database: MySQL (default in production) with migrations.
- External API: PayMongo (online payments).
- Notifications: Laravel notifications for kiosk receipts (email).

## 3) Core Portals and Roles
- Student Portal (guard: student)
  - Views balances, transactions, and can print receipts.
- Kiosk Portal (guard: student)
  - RFID login.
  - Smart card payment.
  - Online payment via PayMongo checkout.
- System Portal (guard: web)
  - Role-based access (admin, cashier, finance).
  - Smart card loading, assessment, audit logs, and student management.

## 4) Key Data Flow - Smart Card Payment (Kiosk)
1) Student logs in via RFID and password.
2) Kiosk submits smart card payment request.
3) Backend creates transaction and ledger entries.
4) Receipt data is returned to the kiosk.
5) Kiosk displays a receipt preview modal.
6) Kiosk can print the receipt and close the modal.
7) Email receipt is sent if student email is available.

## 5) Key Data Flow - Online Payment (Kiosk)
1) Kiosk submits online payment amount.
2) Backend creates PayMongo checkout session.
3) Kiosk redirects to PayMongo checkout URL.
4) User finishes payment.
5) Backend syncs payment status and updates transaction.
6) Receipt data is generated for kiosk/system view.
7) Email receipt is sent if available.

## 6) Receipts and Printing
- Receipts are rendered from a shared HTML template.
- The receipt printer utility builds HTML, prints, and can generate a PDF.
- Font and weight are standardized for readability.
- The kiosk shows a preview before printing.

## 7) Notifications and Email
- Kiosk payment receipts are sent via Laravel notifications (email channel).
- If the student has no email, sending is skipped.
- Failures are logged for debugging.

## 8) Audit and Tracking
- System actions (student management, smart card actions, assessments) are logged.
- Audit logs are visible in the system portal for accountability.

## 9) Security and Access Control
- Separate guards for students and system users.
- Middleware enforces portal access rules.
- Session handling includes logout and token regeneration.
- Input validation via Form Requests.

## 10) Deployment and Environment
- Requires PHP 8.2 and Node.js for asset builds.
- Database and mail settings are controlled via .env.
- Production should have config caching enabled.
- Mail delivery depends on valid SMTP settings.

## 11) Troubleshooting Cheatsheet
- Email not sending:
  - Check SMTP host, port, encryption, and from address.
  - Clear config cache and check logs.
- Payment errors:
  - Verify PayMongo keys and base URL.
- Kiosk printing:
  - Ensure receipt HTML loads and browser print is allowed.

## 12) Defense Talking Points (Short Script)
- We separated concerns into three portals to reduce risk and simplify access control.
- Payments are transaction-based and logged, with receipts on-screen and via email.
- We use a shared receipt template to keep output consistent across portals.
- External payments are handled by PayMongo, while internal smart card payments are processed locally.
- Audit logs provide traceability for administrative actions.

## 13) Future Improvements (Optional)
- Add queue-based email sending for higher reliability.
- Add kiosk silent printing using kiosk-mode settings.
- Enhance monitoring and alerting for payment failures.

---

If you want a shorter one-page version, or if you want slides, tell me and I can generate them.