# Architecture

## System overview

```
┌───────────────────────────── Browser (React + Vite) ─────────────────────────────┐
│                                                                                   │
│  Pages (src/pages)  ──►  workflow.js          roles, stages, availableAction(),   │
│        │                                      scopeFilter(), canReviewDocuments() │
│        │                 scoring.js           ISRP weighted computation           │
│        ▼                                                                          │
│  db.js  — one synchronous data API for every page                                 │
│        │                                                                          │
│   ┌────┴──────────────┐                                                           │
│   ▼                   ▼                                                           │
│ localStorage       remoteDb.js  — single Supabase client, row ↔ object mapping    │
│ (local mode)       (Supabase mode)                                                │
└───────────────────────┬──────────────────────────────────────┬────────────────────┘
                        │                                      │
                        ▼                                      ▼
          ┌───────────────────────────┐          ┌───────────────────────────┐
          │ Supabase                  │          │ server.js (Express)       │
          │ Postgres + RLS · Auth ·   │◄─────────│ e-mail relay, one-click   │
          │ Storage (migrations 001–  │ service  │ access-request approval   │
          │ 011)                      │ role     │                           │
          └───────────────────────────┘          └───────────────────────────┘
```

`server.js` never reads or writes application data for the UI. It sends e-mail and executes signed approval links, using the service-role key.

## Data modes

`src/lib/db.js` exposes one synchronous API (`getApplications()`, `saveApplication()`, `addUser()`, …). Which backend it uses is decided once, at import time:

```js
// src/lib/remoteDb.js
export const isRemote = () => !!supabase && MODE !== 'local'
```

| Mode | Reads | Writes |
|---|---|---|
| **Local** | `localStorage` key `isrp_db_v2`, seeded from `src/data/seed.js` | Synchronous, same key |
| **Supabase** | In-memory cache filled by `fetchAll(profile)` on sign-in, limited to what RLS allows the user to see | `pushRow()` upserts to Postgres in the background |

Because the cache is synchronous, page components behave the same in both modes.

The app creates exactly **one** Supabase client, in `remoteDb.js`. `services/supabaseClient.js` re-exports it. A second, isolated client (`storageKey: 'isrp-admin-signup'`) is created only when an administrator creates an account, so the admin's own session is not replaced.

## Documents: one source of truth

```
Faculty uploads a file
   ├─► metadata (name, size, itemId link, verification status/notes)
   │      appended to app.documents[]  →  JSONB column on promotion_applications
   │      THIS is what every page reads, in both modes.
   │
   └─► Supabase mode only: file bytes → Storage bucket "promotion_documents",
          plus a mirror row in the promotion_documents table (audit only;
          never read back by the UI).
```

To add a document field, extend the JSONB shape. Do not add features that read from the `promotion_documents` table.

## Access control: three layers

| Layer | Where | Purpose |
|---|---|---|
| Page guard | e.g. `UsersPage.jsx`, `ApplicationFormPage.jsx` (placed after all hooks) | Hide pages the role cannot use |
| Workflow rules | `src/lib/workflow.js` | Which role may act at which stage; department and college scoping; document permissions |
| Row-level security | migrations 004, 005, 007, 009, 010 | The database enforces the same rules even if a client bypasses the UI |

**If you change a permission rule, change every layer that applies.** Local mode has no database layer. That is acceptable for demos, but it is the reason production must run in Supabase mode.

## Database migrations

| File | Adds |
|---|---|
| `001_initial_schema.sql` | Base schema |
| `002_isrp_schema.sql` | ISRP tables and criteria reference structure |
| `003_seed_isrp_criteria.sql` | 316 criterion items from the official ISRP workbook |
| `004_app_integration.sql` | Aligns the schema with the app, auth trigger, base RLS |
| `005_document_permissions.sql` | Per-criterion document columns, Storage bucket, role-scoped RLS |
| `006_access_requests.sql` | Self-registration requests, reviewed by an administrator |
| `007_departments_and_college_scoping.sql` | All 18 colleges' departments; college-level scoping fix |
| `008_departments_public_read.sql` | Pre-login read of departments (request-access form) |
| `009_storage_read_authenticated.sql` | Storage reads limited to signed-in users |
| `010_prelogin_email_checks.sql` | Narrow anon-callable duplicate-account checks |
| `011_privacy_consent.sql` | `privacy_consent_at` timestamp (RA 10173, FR-2.9) |

## File inventory

### Root

| File | Purpose |
|---|---|
| `package.json` | Dependencies and scripts |
| `vite.config.js` | Build config and Vitest `test` block (jsdom) |
| `playwright.config.ts` | End-to-end test config |
| `.env.example` / `.env.test` | Environment template / test-mode override (forces local mode) |
| `netlify.toml`, `vercel.json` | Hosting config with SPA fallback |
| `server.js` | E-mail relay: `/api/health`, `/api/send-email`, `/api/access-requests/:id/mint-approve-link`, `/actions/approve/:id` |
| `scripts/seedSupabase.mjs` | Creates staff accounts as Supabase Auth users |

### `src/`

| Path | Purpose |
|---|---|
| `App.jsx`, `main.jsx` | Routes; entry point |
| `index.css` | The single stylesheet (design tokens, layout, components, print) |
| `data/isrpConfig.js` | Criteria, weights, base points, rank scheme |
| `data/colleges.js` | MSU Main's 18 colleges |
| `data/seed.js` | Demo users, departments, sample applications |
| `lib/db.js` | Data facade (local / Supabase) |
| `lib/remoteDb.js` | Supabase client, `fetchAll`, `pushRow`, row mapping |
| `lib/workflow.js` | Roles, stages, every cross-cutting permission rule |
| `lib/scoring.js` | ISRP computation |
| `lib/applicationFormValidation.js` | Submission-blocking rules, upload error messages |
| `lib/auth.jsx`, `lib/toast.jsx`, `lib/format.js` | Auth context; toasts; formatting |
| `services/documentService.js` | Storage upload plus mirror row, with rollback |
| `services/emailService.js` | Client for `server.js` |
| `services/supabaseClient.js` | Re-export of the single client |
| `hooks/useApplicationForm.js` | Form state, scoring preview, `persist()` including the consent check |
| `hooks/useDocuments.js`, `useDocumentUpload.js`, `useDocumentVerification.js` | Document upload and verification logic |
| `utils/validators.js` | Input validators |
| `components/Layout.jsx` | Sidebar, top bar, notifications, mobile drawer |
| `components/ui.jsx` | `Badge`, `StageBadge`, `Stepper`, `Stat`, `Progress`, `Avatar`, `Empty` |
| `components/Icons.jsx` | Inline SVG line-icon set |
| `components/Seal.jsx` | University seal |
| `components/application-form/` | Presentational sections of the application form |
| `components/application-detail/` | Presentational panels of the review page |
| `components/dashboard/` | Faculty, Chair/Dean, reviewer and Admin dashboards |
| `pages/` | `Landing`, `LearnMore`, `MissionVision`, `Login`, `RequestAccess`, `Dashboard`, `Applications`, `ApplicationForm`, `ApplicationDetail`, `Queue`, `Reports`, `Profile`, `Users`, `AccessRequests`, `Audit` |
