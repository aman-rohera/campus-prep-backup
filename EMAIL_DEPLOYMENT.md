# CampusPrep — Brevo HTTPS Email Deployment Guide

## 1. Architecture Overview
- **Previous (SMTP)**: Used Django `smtp.EmailBackend` over port `587` (`EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`). Blocked on Render Free due to outbound SMTP port restrictions.
- **Current (Brevo HTTPS REST API)**: Uses custom Django `BrevoHTTPSEmailBackend` (`apps/common/email_backend.py`) posting JSON over HTTPS port `443` to `https://api.brevo.com/v3/smtp/email`.
- **Retry & Timeout Policy**: Explicit `BREVO_REQUEST_TIMEOUT` (default `10.0s`). Bounded retries (`BREVO_MAX_RETRIES=2`) apply only to pre-response network errors and HTTP `429`/`5xx`. Timeouts are **not** retried to prevent duplicate emails on ambiguous outcomes.

## 2. Environment Variables (Render & Local)
| Variable | Example / Placeholder | Required |
|---|---|---|
| `BREVO_API_KEY` | `xkeysib-your-restricted-transactional-key` | Yes (for live send) |
| `BREVO_SENDER_EMAIL` | `noreply@dau.ac.in` | Yes |
| `BREVO_SENDER_NAME` | `CampusPrep` | Optional (default `CampusPrep`) |
| `BREVO_REQUEST_TIMEOUT` | `10.0` | Optional |
| `EMAIL_DELIVERY_ENABLED` | `1` | Optional (`0` disables all sends) |
| `SCHEDULER_AUTH_SECRET` | `replace-with-strong-random-secret` | Yes (for HTTP cron) |
| `EMAIL_STAGING_MODE` | `0` (`1` in staging) | Optional |
| `EMAIL_STAGING_ALLOWLIST` | `qa1@dau.ac.in,qa2@dau.ac.in` | Staging only |
| `EMAIL_STAGING_REDIRECT_TO` | `qa-inbox@dau.ac.in` | Staging only |

Obsolete SMTP variables (`EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`) can be removed from Render after migration.

## 3. Brevo Dashboard Configuration
1. **Authorized Sender**: Verify `BREVO_SENDER_EMAIL` under **Senders, Domains & Dedicated IPs -> Senders** in Brevo.
2. **IP Authorization**: Render Free uses shared dynamic outbound IPs. Disable strict IP allowlisting in Brevo **Security -> Authorized IPs** (or add Render's published outbound IPs if using a static-IP plan).

## 4. Automatic Workspace Reminder Scheduler
- **Management Command**: `python manage.py send_task_reminders --dedupe-daily`
- **Protected HTTP Endpoint** (for GitHub Actions / external HTTPS cron on Render Free):
  - `POST https://<render-backend>/api/v1/workspace/reminders/dispatch/`
  - Header: `X-Scheduler-Secret: <SCHEDULER_AUTH_SECRET>`
- **Render Cold-Start Note**: Render Free spins down after 15 minutes of inactivity; the first cron `POST` may take 30–60s to wake the service. Set cron HTTP timeout >= `60s`.

## 5. Smoke-Test Instructions (After Configuring `BREVO_API_KEY`)
1. **Single-recipient test email**:
   ```powershell
   .\.venv\Scripts\python.exe manage.py send_test_email --to your-authorized-email@dau.ac.in
   ```
2. **Workspace reminder command**:
   ```powershell
   .\.venv\Scripts\python.exe manage.py send_task_reminders --dedupe-daily
   ```

## 6. Troubleshooting & Rollback
- **401 Unauthorized**: Check `BREVO_API_KEY` and ensure Transactional Email permission is enabled.
- **400 Sender not valid**: Verify `BREVO_SENDER_EMAIL` in Brevo Senders.
- **Rollback**: Set `EMAIL_DELIVERY_ENABLED=0` in Render to immediately halt outbound email without redeploying.

## 7. Render & Vercel Deployment Configuration

### Render (Backend)
- **Repository**: `aman-rohera/campus-prep-backup`
- **Branch**: `feat/brevo-https-email`
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
- **Health Check Path**: `/api/v1/health/`
- **Required Env Vars**: `SECRET_KEY`, `DATABASE_URL` (Neon), `GOOGLE_CLIENT_ID`, `DJANGO_ALLOWED_HOSTS=campus-prep-backup.onrender.com`, `CSRF_TRUSTED_ORIGINS=https://<your-vercel-domain>.vercel.app,https://campus-prep-backup.onrender.com`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `EMAIL_DELIVERY_ENABLED=1`, `SCHEDULER_AUTH_SECRET`.

### Vercel (Frontend)
- **Repository**: `aman-rohera/campus-prep-backup`
- **Branch**: `feat/brevo-https-email`
- **Framework Preset**: `Vite`
- **Root Directory**: `frontend`
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Env Vars**: `VITE_GOOGLE_CLIENT_ID` (no backend secrets in `VITE_*`)
- **Backend Proxy**: Configured in `frontend/vercel.json` (`/api/(.*)` -> `https://campus-prep-backup.onrender.com/api/$1`, before SPA fallback).

### Google OAuth
- **Authorized JavaScript Origins**: `https://<your-vercel-domain>.vercel.app` (and `http://localhost:5173` for local dev).
