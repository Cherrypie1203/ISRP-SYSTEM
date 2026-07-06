# Project Manifest — MSU–Marawi ISRP System

Reflects the current codebase. An earlier pre-rewrite scaffold (a
separate service-class layer, a second `useAuth` hook, etc.) was removed
after being confirmed unused — everything listed below is live.

## Root configuration

| File | Purpose |
|---|---|
| `package.json` | Dependencies + `dev`/`build`/`test`/`test:watch`/`server` scripts |
| `vite.config.js` | Vite build config + Vitest `test` block (jsdom environment) |
| `.env.example` | Environment template — Supabase creds + `VITE_DATA_MODE` |
| `netlify.toml` | Netlify build config + SPA fallback redirect (see README.md "Deployment") |
| `vercel.json` | Vercel build config + SPA fallback rewrite (see README.md "Deployment") |
| `server.js` | Small Express relay used only for outbound email (access-request notifications) |
| `scripts/seedSupabase.mjs` | Creates the demo accounts as real Supabase Auth users (Supabase mode only) — **predates the chair/dean role split**, still creates the dean account with the legacy `role: 'dept'` and doesn't create a `chair.is@msumarawi.edu.ph` account at all; update it before relying on it |
| `.gitignore` | Git ignore rules |

## Documentation

| File | Purpose |
|---|---|
| `README.md` | Setup, demo accounts/walkthrough, role workflow, data flow, testing |
| `QUICKSTART.md` | Condensed setup |
| `GETTING_STARTED.md` | Orientation — what's built, what's legacy, where to go next |
| `DEVELOPMENT_GUIDE.md` | How to add a page / workflow stage / test |
| `ARCHITECTURE.md` | System diagrams — data flow, document storage, access control layers |
| `PROJECT_MANIFEST.md` | This file |
| `FILE_TREE.md` | Full directory listing |

## `src/` — live code

| Path | Purpose |
|---|---|
| `App.jsx` | All routing |
| `main.jsx` | Entry point |
| `index.css` | The only stylesheet actually loaded |
| `data/isrpConfig.js` | Weights, base points, rank scheme, the 7 criteria |
| `data/seed.js` | Demo users, departments, sample applications |
| `data/colleges.js` | MSU Main's 18 colleges (self-registration) |
| `lib/db.js` | Local/Supabase data facade |
| `lib/remoteDb.js` (+`.test.js`) | Supabase client + row↔app-object mapping |
| `lib/workflow.js` (+`.test.js`) | Roles, stages, `availableAction`, `scopeFilter`, `canReviewDocuments`, `canVerifyDocuments`, `canViewApplication`, `canComment` — every cross-cutting permission rule lives here, not inline in a page |
| `lib/scoring.js` (+`.test.js`) | ISRP grand-total computation |
| `lib/auth.jsx` | The authentication context actually used by `App.jsx` |
| `lib/toast.jsx` | Toast notifications |
| `lib/format.js` | Date/number formatting helpers |
| `lib/applicationFlow.integration.test.js` | Full draft→approved lifecycle test |
| `lib/applicationFormValidation.js` (+`.test.js`) | Submit-blocking validation rules + upload-error messages for the application form |
| `services/documentService.js` | Supabase Storage upload + `promotion_documents` rows. `uploadAndRecordDocument()` does both as one call with rollback if the DB insert fails after the Storage upload succeeds; `getSignedUrl()` is available (not yet used by default) for if the Storage bucket is ever switched from public to private |
| `services/emailService.js` | Calls `server.js` to send access-request emails |
| `services/supabaseClient.js` | Supabase client used by `documentService.js` |
| `hooks/useDocuments.js` | Stateless wrapper over `documentService.js` — no internal document list; callers read `app.documents` |
| `hooks/useDocumentUpload.js` | Upload/delete logic for `ApplicationFormPage.jsx` (built on `useDocuments.js`) |
| `hooks/useDocumentVerification.js` | Verify/flag logic for `ApplicationDetailPage.jsx` (built on `useDocuments.js`) |
| `utils/validators.js` (+`.test.js`) | Email/password/phone/file validators |
| `components/Layout.jsx` | Sidebar + topbar shell, role-scoped nav |
| `components/ui.jsx` | `Badge`, `StageBadge`, `Stepper`, `Stat`, `Progress`, `Avatar`, `Empty` |
| `components/Icons.jsx` | Inline SVG icon set |
| `components/Seal.jsx` | MSU seal image component |
| `components/application-form/*.jsx` | `BasicInfoSection`, `CriteriaSection`, `DocumentsSection`, `ScorePreviewPanel`, `SubmitConfirmModal` — presentational pieces of `ApplicationFormPage.jsx` |
| `components/application-detail/*.jsx` | `ActionBanner`, `CriteriaScoring`, `DocumentsPanel`, `CommentsPanel`, `EvaluationSummaryPanel`, `WorkflowHistoryPanel` — presentational pieces of `ApplicationDetailPage.jsx` |
| `pages/LandingPage.jsx`, `LearnMorePage.jsx`, `MissionVisionPage.jsx`\* | Public marketing pages |
| `pages/LoginPage.jsx`, `RequestAccessPage.jsx`, `AccessRequestsPage.jsx` | Auth + self-registration |
| `pages/DashboardPage.jsx` | Role-branching dashboard (Faculty/Chair-Dean/reviewer/Admin) |
| `pages/ApplicationsPage.jsx` | Application list |
| `pages/ApplicationFormPage.jsx` | Create/edit orchestrator — state, access control, `persist()`; composes `components/application-form/*` and `hooks/useDocumentUpload.js` |
| `pages/ApplicationDetailPage.jsx` | Review/score orchestrator — state, access control, `advance()`/`doReturn()`; composes `components/application-detail/*` and `hooks/useDocumentVerification.js` |
| `pages/QueuePage.jsx` | Per-role work queue |
| `pages/ReportsPage.jsx` | Ranking/master list, CSV export |
| `pages/ProfilePage.jsx` | Own profile + password change |
| `pages/UsersPage.jsx`, `AuditPage.jsx` | Admin-only user management + audit log |

\* `MissionVisionPage.jsx` is defined but not currently linked from any
route — kept as it's harmless and may be wired up later, unlike the
scaffold files removed in the cleanup noted above.

## `supabase/migrations/` — live (Supabase mode only)

| File | Adds |
|---|---|
| `001_initial_schema.sql` | Base 11-table schema (from the original scaffold; still the foundation) |
| `002_isrp_schema.sql` | ISRP-specific tables/criteria reference data |
| `003_seed_isrp_criteria.sql` | 316 criteria items seeded from the official CIT-JOGIE VISTAL 2022 workbook |
| `004_app_integration.sql` | Aligns 001 with this app's actual data shape, auth trigger, RLS on the 001 tables |
| `005_document_permissions.sql` | Per-criterion document columns, Storage bucket creation, chair/dean/OVCAA/CAPP-scoped RLS |

*Developed as a Capstone Project — College of Information and Computing Sciences, MSU.*
