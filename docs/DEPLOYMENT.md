# Deployment

A production deployment has three parts:

| Part | What it is | Hosted on |
|---|---|---|
| Web app | Static build of React (`dist/`) | Netlify, Vercel, or any static host |
| Database, auth, files | Supabase project | Supabase |
| E-mail relay | `server.js` (Node/Express) | Any Node host (Render, Railway, a campus VM) |

Production must run in **Supabase mode**. Local mode keeps data in each user's own browser and has no server-side access control.

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com). Under **Project Settings → API**, copy the **Project URL**, the **publishable (anon) key**, and the **service_role** key.
2. Open **SQL Editor** and run every file in `supabase/migrations/` **in numeric order** (001 → 011). Migration 005 creates the `promotion_documents` Storage bucket, so there is no manual bucket setup.
3. Open **Authentication → Sign In / Up**:
   - Keep **Confirm email** turned on.
   - Under **SMTP Settings**, enter the same mail account the relay uses (see step 3). The built-in Supabase mailer is heavily rate-limited.
4. Create the staff accounts with `node scripts/seedSupabase.mjs`. The script reads the URL and anon key from `.env`.
   - Every account is created with `must_change_password: true`.
   - Each user must confirm their e-mail before they can sign in. Alternatively, confirm them in **Authentication → Users**.
   - Faculty normally join through **Request Access**, and an administrator approves them.

To check that the schema is complete, run this in the SQL Editor:

```sql
select column_name from information_schema.columns
where table_name = 'promotion_applications' and column_name = 'privacy_consent_at';
-- one row = migration 011 applied
```

## 2. Web app

Set these environment variables on the host:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Publishable key |
| `VITE_EMAIL_API_URL` | Public URL of the e-mail relay |
| `VITE_ADMIN_REVIEW_EMAIL` | Inbox for new access requests |

Do **not** set `VITE_DATA_MODE`. Setting it to `local` turns Supabase off.

**Netlify.** Import the repository. `netlify.toml` already sets the build command, the publish folder, and the SPA fallback (without the fallback, deep links like `/applications/123` return 404).

**Vercel.** Import the repository. `vercel.json` provides the same settings.

`VITE_*` values are compiled in at build time. After changing one, **redeploy**.

## 3. E-mail relay (`server.js`)

```bash
npm install --omit=dev   # on the server host
npm run server           # listens on $PORT (default 4000)
```

| Variable | Notes |
|---|---|
| `SMTP_HOST`, `SMTP_PORT` | e.g. `smtp.gmail.com`, `465` |
| `SMTP_USER`, `SMTP_PASS` | For Gmail, `SMTP_PASS` must be a 16-character **App Password** (requires 2-Step Verification), not the account password |
| `MAIL_FROM` | e.g. `ISRP System <no-reply@msumarawi.edu.ph>` |
| `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Needed to execute one-click approvals. The service-role key bypasses RLS, so keep it server-only |
| `ACCESS_REQUEST_ACTION_SECRET` | Random secret that signs approval links: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `SERVER_PUBLIC_URL` | Public base URL of the relay, used inside the e-mailed links |

Health check: `GET /api/health`.

## Pre-release checklist

- [ ] `npm test && npm run build` both pass
- [ ] All 11 migrations applied; the `privacy_consent_at` check above returns one row
- [ ] **Confirm email** is on, and custom SMTP is configured in Supabase
- [ ] `VITE_DATA_MODE` is not set on the web host
- [ ] An administrator account exists and its default password has been changed
- [ ] The relay answers `/api/health`, and a test access request sends an e-mail
- [ ] `.env` and the service-role key do not appear in the repository or in the client bundle
