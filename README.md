# MSU–Marawi ISRP System

**Web-Based Integrated Scheme for Ranking and Promotion (ISRP) System for the Faculty Members of Mindanao State University – Marawi City**

The ISRP System digitizes the faculty ranking and promotion process at MSU–Marawi. Faculty submit applications online. The system computes ISRP scores from the official weights and rank scheme, and routes each application through the university's approval hierarchy. Every action is recorded in an audit trail.

| | |
|---|---|
| **Stack** | React 18 · Vite 8 · React Router 6 · Supabase (Postgres, Auth, Storage) · Express (e-mail relay) |
| **Tests** | 110 unit and integration tests (Vitest) · end-to-end tests (Playwright) |
| **Status** | v2.1: 46 of 50 functional requirements implemented (see `Deliverables/`) |

---

## Contents

1. [Features](#features)
2. [Quick start](#quick-start)
3. [Demo accounts](#demo-accounts)
4. [Configuration](#configuration)
5. [Approval workflow](#approval-workflow)
6. [ISRP scoring engine](#isrp-scoring-engine)
7. [Testing](#testing)
8. [Project structure](#project-structure)
9. [Documentation](#documentation)

---

## Features

**For faculty**
- Online application form covering all seven ISRP criteria, with a live projected-score preview
- Upload supporting documents and link each one to the criterion item it proves
- Track an application's status in real time with a stage-by-stage progress stepper
- Data Privacy Act (RA 10173) consent is required before submission and is time-stamped on the record

**For evaluators** (Chairperson, Dean, OVCAA, CAPP, APC/USAPP, BOR)
- Role-specific work queues and dashboards, each scoped to the user's department or college
- Document verification and flagging, with notes the applicant can see
- Item-by-item validation against linked evidence before points are finalized
- Return-for-revision at any stage, with comments and full history

**For administrators**
- User management, self-registration access requests, and one-click e-mail approval
- Consolidated ranking reports with CSV export and print layouts
- System-wide audit log

**Platform**
- Two data modes behind one UI: **local** (browser storage, no backend) and **Supabase** (production)
- Row-level security in Postgres mirrors the client-side permission rules
- Responsive layout that works from 390 px mobile up to wide desktop

---

## Quick start

**Requirements:** Node.js 20.19 or newer (LTS recommended).

```bash
npm install        # first time only
npm run dev        # http://localhost:3000
```

With no `.env` file, the app runs in **local mode**. Data lives in the browser's `localStorage` and is seeded with demo accounts and sample applications, so there is nothing else to set up.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run server` | Start the e-mail relay (`server.js`, port 4000) |
| `npm test` | Run the Vitest suite once |
| `npm run test:e2e` | Run the Playwright suite (run `npx playwright install` first) |

---

## Demo accounts

These accounts are available in local mode. Every account uses the password **`demo1234`**. Roles are assigned by the system, so there is no role selector at login.

| Role | Email | Seeded state |
|---|---|---|
| Faculty | `cherrymaelandia720@gmail.com` | Application awaiting Chairperson endorsement |
| Faculty | `jogie.vistal@msumarawi.edu.ph` | Approved application (Associate Professor IV) |
| Faculty | `amina.dimaporo@msumarawi.edu.ph` | At CAPP scoring, one document flagged by OVCAA |
| Department Chairperson | `chair.is@msumarawi.edu.ph` | Information Sciences Department |
| College Dean | `dean.cics@msumarawi.edu.ph` | College of Information and Computing Sciences |
| OVCAA Staff | `ovcaa.staff@msumarawi.edu.ph` | University-wide completeness check |
| CAPP Evaluator | `capp.chair@msumarawi.edu.ph` | Validation and scoring |
| APC / USAPP | `apc.usapp@msumarawi.edu.ph` | Ranking and BOR endorsement |
| BOR Secretary | `bor.secretary@msumarawi.edu.ph` | Final approval and resolution |
| Administrator | `admin@msumarawi.edu.ph` | Users, access requests, reports, audit |

To restore the seeded data, use **Reset demo data** on the Administrator Dashboard (local mode only).

---

## Configuration

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`; it is already in `.gitignore`.

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Browser | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Browser | Supabase publishable (anon) key |
| `VITE_DATA_MODE` | Browser | Set to `local` to force local mode even when Supabase keys are present |
| `VITE_EMAIL_API_URL` | Browser | URL of the e-mail relay (default `http://localhost:4000`) |
| `VITE_ADMIN_REVIEW_EMAIL` | Browser | Inbox that receives new access requests |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | `server.js` | Outgoing mail. For Gmail, `SMTP_PASS` must be an App Password |
| `ACCESS_REQUEST_ACTION_SECRET` | `server.js` | Signs the one-click approval links |
| `SUPABASE_SERVICE_ROLE_KEY` | `server.js` | Lets the server execute approvals. Server-only: never add a `VITE_` prefix |
| `SERVER_PUBLIC_URL` | `server.js` | Public base URL used in approval links |

**Data mode.** Supabase mode activates when both Supabase variables are set and `VITE_DATA_MODE` is not `local`. Tests always run in local mode because `.env.test` pins `VITE_DATA_MODE=local`.

**Supabase setup.** Apply `supabase/migrations/001` through `011` in order, using the Supabase SQL Editor or CLI. Then create the staff accounts with `node scripts/seedSupabase.mjs`. The full procedure, including hosting and the e-mail relay, is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

> `VITE_*` values are compiled into the bundle at build time. After changing them on a hosting platform, trigger a new deploy.

---

## Approval workflow

```
Draft → Dept Chair → College Dean → OVCAA → CAPP → APC/USAPP → BOR → Approved
```

At each stage exactly one role can act; every other role has read-only access. Chairpersons and Deans can also apply for promotion. Their own applications skip the level they would otherwise endorse themselves.

| Role | Sees | Documents |
|---|---|---|
| Faculty | Own applications | Upload, view own |
| Chairperson | Own department | View, verify, flag |
| Dean | Own college | View, verify, flag |
| OVCAA | All | View, verify, flag |
| CAPP, APC/USAPP, BOR | All, from their stage onward | Read-only |
| Administrator | All | Full |

These rules are defined once in `src/lib/workflow.js` and enforced again in the database by the RLS policies in migrations 005 and 007.

---

## ISRP scoring engine

The scoring engine follows the official MSU ISRP forms, Table of Weights, and Rank Scheme. Each criterion's validated points are multiplied by the weight for the rank category applied for. The weighted totals are summed, then base points are added. The resulting grand total converts to an academic rank.

The seven criteria are:
- Educational Attainment
- Work Experience
- Productivity
- Teaching Efficiency Rating
- Professional Growth
- Institutional Services
- Extension Services

The seeded reference case reproduces the official computation exactly, and a regression test pins it:

> Vistal (2022): raw **187.74** → weighted **61.99** + base **70** = **131.99** → **Associate Professor IV**

Weights and the rank scheme live in `src/data/isrpConfig.js`. The computation is in `src/lib/scoring.js`. If policy changes, update the values in that one file.

---

## Testing

```bash
npm test                 # 110 tests
npm test && npm run build  # recommended before every deploy
```

| Suite | Covers |
|---|---|
| `lib/workflow.test.js` | Stage/role actions, department and college scoping, dual-role routing |
| `lib/scoring.test.js` | ISRP computation, pinned to the official 131.99 reference |
| `lib/applicationFlow.integration.test.js` | Full draft-to-approved lifecycle through the real data layer |
| `lib/applicationFormValidation.test.js` | Submission-blocking rules |
| `lib/remoteDb.test.js` | Supabase row mapping and data-mode resolution |
| `utils/validators.test.js` | Input validators |
| `e2e/*.spec.ts` (Playwright) | Document upload and review; Chair → Dean → OVCAA endorsement chain |

---

## Project structure

```
src/
  pages/          One component per route
  components/     Layout, shared UI, icons; application-form/, application-detail/, dashboard/
  hooks/          Application-form state, document upload and verification
  lib/            Core logic: data facade (db.js), Supabase mapping, workflow, scoring, auth
  services/       Supabase Storage and e-mail relay clients
  data/           ISRP configuration, college list, demo seed
supabase/migrations/   Database schema, RLS, and storage policies (001–011)
scripts/               Supabase account seeding
e2e/                   Playwright specs
server.js              E-mail relay and one-click approval endpoint
Deliverables/          Requirements document and presentation deck
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full file inventory.

---

## Documentation

| Document | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, data flow, access-control layers, file inventory |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Conventions and how-tos: pages, roles, scoring, tests, debugging |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Supabase setup, hosting on Netlify or Vercel, e-mail relay |
| `Deliverables/` | Requirements document (Elicitation → Validation) and summary deck |

---

## Data privacy

The system processes personal information under the **Data Privacy Act of 2012 (RA 10173)**:

- Applicants give explicit consent at submission, and the consent is time-stamped.
- Database access is restricted by role through row-level security.
- Stored documents are readable only by signed-in users.
- Every workflow action is audit-logged.

---

*Capstone project, College of Information and Computing Sciences, Mindanao State University – Marawi City.*
