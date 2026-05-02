# System Turnover - Essentials Checklist

Use this checklist during handover to ensure the system is safe, operational, and maintainable.

## 1) Access and Ownership
- Transfer domain registrar access and DNS records.
- Transfer hosting control panel access.
- Provide admin credentials for the System portal.
- Rotate any shared passwords after handover.

## 2) Environment and Secrets
- Update production `.env` values:
  - `APP_ENV=production`, `APP_DEBUG=false`, correct `APP_URL`.
  - Database credentials.
  - Mail SMTP credentials.
  - PayMongo keys.
- Clear and rebuild config cache:
  - `php artisan config:clear`
  - `php artisan config:cache`

## 3) Database and Backups
- Verify database connection and migrations.
- Ensure automated backups are configured (daily recommended).
- Provide restore instructions and backup location.

## 4) Mail Delivery
- Confirm SMTP host/port/encryption.
- Use a valid From address on the same domain if required by SMTP.
- Test delivery with `/test-email?email=...&token=...`.
- Check logs if delivery fails.

## 5) Payment Integration
- PayMongo keys set in `.env`.
- Verify PayMongo webhook/checkout URLs if used.
- Test online payment flow on production.

## 6) Kiosk Printing
- Confirm receipt template prints correctly.
- If using kiosk mode, document browser flags and printer settings.

## 7) Build and Deploy
- Run `npm run build` for production assets.
- Ensure `public/build` is deployed.
- Verify file permissions for `storage/` and `bootstrap/cache/`.

## 8) Queue and Jobs
- If queues are enabled, confirm the worker is running.
- Verify `QUEUE_CONNECTION` and job tables if database-backed.

## 9) Logs and Monitoring
- Confirm log location and rotation policy.
- Enable alerting for payment failures or mail errors if possible.

## 10) Security
- Enforce HTTPS and valid SSL certificates.
- Disable debug in production (`APP_DEBUG=false`).
- Rotate all exposed credentials and API keys.
- Ensure least-privilege access for system users.

## 11) User Training
- Provide a short guide for admin/cashier operations.
- Document common error handling steps (mail, payment, login).

## 12) Support Contacts
- List technical contact persons for hosting, domain, and payments.
- Document escalation steps for downtime or payment issues.

---

Keep this checklist with the deployment notes and update it after changes.