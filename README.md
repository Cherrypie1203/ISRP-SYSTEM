# MSU–Marawi ISRP System

**Web-Based Integrated Scheme for Ranking and Promotion (ISRP) System for the Faculty Members of Mindanao State University – Marawi City.**

A centralized, transparent platform that digitizes the full faculty promotion process — electronic submission, automated ISRP scoring across the seven official criteria, multi-level routing (Department → OVCAA → CAPP → APC/USAPP → BOR), real-time status tracking, consolidated ranking reports, and a complete audit trail.

The app runs in two modes behind one identical UI (`src/lib/db.js` is the switch — see [Local vs Supabase mode](#local-vs-supabase-mode) below):

- **Local / demo mode** (default) — runs entirely in the browser, no backend or internet required, pre-seeded with demo accounts and sample applications. Ideal for a capstone demo or defense.
- **Supabase mode** (optional) — a real Postgres backend with authentication, row-level security, and file storage, for when the system needs to run for real, multi-device use.

---

## How to run

You only need [Node.js](https://nodejs.org) (version 16 or newer).

```bash
npm install      # install dependencies (first time only)
npm run dev      # start the app — opens http://localhost:3000
```

To create a production build:

```bash
npm run build    # output goes to /dist
npm run preview  # preview the built app
```

To run the automated test suite (see [Testing](#testing) below):

```bash
npm test
```

### Local vs Supabase mode

**Local mode is the default** — with no `.env` file at all, the app stores everything in the browser's `localStorage`, seeded automatically on first load (`src/data/seed.js`). Nothing to configure; just `npm run dev`.

**Supabase mode** turns on when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in a `.env` file (copy `.env.example`) *and* `VITE_DATA_MODE` is **not** set to `local`:

1. Create a Supabase project and copy its Project URL + anon/public key into `.env`.
2. Apply the migrations in `supabase/migrations/` **in order** (001 → 005) via the Supabase SQL Editor or the Supabase CLI. Migration 005 also creates the `promotion_documents` Storage bucket and its policies — earlier setup guides that told you to create that bucket by hand are stale; you don't need to anymore.
3. `npm run dev`. On first sign-in the app bootstraps its in-memory cache from Supabase (`src/lib/remoteDb.js`'s `fetchAll`) instead of `localStorage`; every mutation is then written through to Postgres in the background.

**To force local mode even with Supabase credentials present** (e.g. you're demoing offline but don't want to lose your `.env`), set `VITE_DATA_MODE=local`. This is exactly the situation the project is in as of this writing — a real Supabase project is configured, but local mode is explicitly forced on, so treat "Supabase is configured" and "the app is talking to Supabase" as two different questions.

Everything else — pages, roles, the scoring engine, the workflow — behaves identically in both modes; only where the data lives changes.

---

## Demo accounts

All accounts use the password: **`demo1234`**

Sign in with any email below — the role is assigned by the backend, so there is no role selector at login (by design).

| Role | Email | What they can do |
|------|-------|------------------|
| Faculty | `cherrymaelandia720@gmail.com` | Own application sits at Dept Chair endorsement — a good starting point to submit/edit and watch it move |
| Faculty | `jogie.vistal@msumarawi.edu.ph` | Approved sample (Associate Professor IV) — every document verified, full history, BOR resolution attached |
| Faculty | `amina.dimaporo@msumarawi.edu.ph` | Application sits at CAPP scoring, with one document already flagged by OVCAA — good for seeing the flagging UI without creating your own |
| Department Chairperson | `chair.is@msumarawi.edu.ph` | Endorse Dept-level applications to the College Dean (scoped to their own department) |
| College Dean | `dean.cics@msumarawi.edu.ph` | Endorse College-level applications to OVCAA (scoped to their own college) |
| OVCAA Staff | `ovcaa.staff@msumarawi.edu.ph` | Full document access — flag missing/invalid documents, mark Qualified |
| CAPP Evaluator | `capp.chair@msumarawi.edu.ph` | Validate & score items against linked documents (read-only on documents) |
| APC / USAPP | `apc.usapp@msumarawi.edu.ph` | Rank & forward to BOR |
| BOR Secretary | `bor.secretary@msumarawi.edu.ph` | Record BOR approval / resolution |
| Administrator | `admin@msumarawi.edu.ph` | User management, access requests, reports, audit log |

Chairpersons and Deans are **dual roles** — they can also apply for their own promotion. Their own submission automatically skips the endorsement level they'd otherwise perform themselves (a chair's own application goes straight to the Dean; a dean's own application goes straight to OVCAA).

### A concrete walkthrough

Rather than creating data from scratch, the seeded applications are already parked at different stages so you can see the whole pipeline without doing any setup:

1. **Sign in as `cherrymaelandia720@gmail.com`** (Faculty) → **My Applications** → open the one application, currently at *Department Endorsement*. This is what a faculty member sees while waiting.
2. **Sign in as `chair.is@msumarawi.edu.ph`** (Chair) → **Endorsement Queue** → open that same application → review its Supporting Documents and criteria → **Endorse to College Dean**.
3. **Sign in as `dean.cics@msumarawi.edu.ph`** (Dean) → endorse it onward to OVCAA the same way.
4. **Sign in as `amina.dimaporo@msumarawi.edu.ph`**'s application instead (already at CAPP scoring) by signing in as `ovcaa.staff@msumarawi.edu.ph` → **Completeness Queue** — notice the Documents column already shows "🚩 1 flagged," from OVCAA having flagged one document earlier. Open it to see the flagged-document badge and the flag reason.
5. **Sign in as `capp.chair@msumarawi.edu.ph`** → **Scoring Queue** → open Amina's application → **Validate & score items** — each claimed item that has a linked document shows a "👁 View Document" link right next to it, so you're validating against evidence, not just trusting the claimed points.
6. **Sign in as `jogie.vistal@msumarawi.edu.ph`** (Faculty) to see the other end of the pipeline: a fully **Approved** application with every document verified and a BOR resolution recorded.

---

## Role workflow & document access

The approval pipeline (`src/lib/workflow.js`) routes an application through eight possible stages:

```
Draft → Dept Chair → College Dean → OVCAA → CAPP → APC/USAPP → BOR → Approved
 (faculty)  (chair)      (dean)    (ovcaa) (capp)    (apc)     (bor)
```

At every stage, exactly one role has an action available (`availableAction(stage, role)`); everyone else is read-only for that application until it reaches their stage. Document access follows a separate, slightly broader rule (`canReviewDocuments`):

| Role | Application visibility | Document access |
|---|---|---|
| Faculty | Own applications only | Upload; view own |
| Chairperson | Own department's applications | View + verify/flag (scoped to their department) |
| Dean | Their whole college's applications | View + verify/flag (scoped to their college) |
| OVCAA | Everything | Full — view + verify/flag any document, any college |
| CAPP / APC / BOR | Everything (their own stage onward) | Read-only |
| Admin | Everything | Full |

A faculty member uploads documents and can optionally tag each one to the specific criterion line item it supports ("Link to accomplishment") — that link is what powers the "👁 View Document" shortcuts reviewers see next to each scored item, instead of having to cross-reference a flat file list. Chairs, Deans and OVCAA can mark a document **Verified** or flag it as **missing/invalid** with a note, which the faculty member sees on their own application. Submitting for endorsement is blocked client-side if a claimed item has no supporting document linked, or if a previously-flagged document hasn't been replaced — see `validateForSubmit` in `src/pages/ApplicationFormPage.jsx`.

---

## Data flow: local vs Supabase

`src/lib/db.js` is a synchronous facade over two backends, so every page only ever calls plain functions like `getApplications()` / `saveApplication(app)` without caring which mode is active:

- **Local mode**: reads/writes go straight to `localStorage`, seeded from `src/data/seed.js` on first load.
- **Supabase mode**: on sign-in, `remoteDb.js`'s `fetchAll()` pulls everything the signed-in user may see into an in-memory cache (so the rest of the app still reads synchronously); every mutation is then pushed to Postgres in the background via `pushRow()`.

One nuance worth knowing if you're extending the document features: an application's `documents` array is stored as a single JSONB column directly on its `promotion_applications` row (the actual source of truth in both modes) — there is a *separate*, mostly independent `promotion_documents` table + Supabase Storage bucket that real file uploads also write to (for the actual file bytes), but that table is not what the UI reads back from. If you add a new document field, add it to the JSONB shape (`src/pages/ApplicationFormPage.jsx`'s upload logic) first; the relational table is a secondary mirror, not the primary store.

---

## Testing

```bash
npm test          # run the suite once
npm run test:watch  # re-run on file changes
```

The suite (Vitest) covers the parts of the app that are pure logic and safe to test without a browser:

- `src/lib/workflow.test.js` — role/stage action rules, department/college scoping, dual-role submission skipping.
- `src/lib/scoring.test.js` — the ISRP grand-total computation, regression-pinned to the seeded Vistal application's official 131.99 figure.
- `src/utils/validators.test.js` — email/password/phone/file validators.
- `src/lib/applicationFlow.integration.test.js` — a full draft → approved lifecycle driven through the real `db.js` + `workflow.js` functions.
- `src/lib/remoteDb.test.js` — Supabase row ↔ app-object mapping round-trips, and local/Supabase mode resolution.

Browser-driven end-to-end tests (Playwright) live in `e2e/` and cover the document upload/review flow and the chair → dean → OVCAA endorsement chain:

```bash
npm run test:e2e     # requires browsers: npx playwright install
```

They are excluded from `npm test` (Vitest) on purpose — the two runners have incompatible test APIs.

Before deploying, confirm both of these are clean — a red test or a build warning that's actually an error is much cheaper to catch here than during a live demo:

```bash
npm test && npm run build
```

---

## Deployment

**For a presentation/defense, deploy in local (demo) mode** — no `.env`, no external dependency, nothing that can go down or rate-limit mid-demo. Everything below applies whether you deploy local or Supabase mode; the only difference is whether you set the Supabase environment variables in step 2.

This is a static single-page app (`npm run build` → `dist/`), so any static host works. Two are pre-configured:

### Netlify

`netlify.toml` (repo root) already sets the build command, publish directory, and the SPA fallback redirect React Router needs (without it, refreshing on a deep link like `/applications/123` 404s instead of loading the app).

1. [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project** → point it at this repo. Netlify reads `netlify.toml` automatically — no manual build settings needed.
   - Or, without connecting a repo: `npm run build` locally, then drag the `dist/` folder onto Netlify's deploy page.
2. *(Supabase mode only)* **Site configuration → Environment variables** → add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Leave `VITE_DATA_MODE` unset (or don't add it) so Supabase mode actually activates — see [Local vs Supabase mode](#local-vs-supabase-mode).
3. Trigger a deploy (push to the connected branch, or **Trigger deploy** manually).

### Vercel

`vercel.json` (repo root) sets the equivalent build command, output directory, and SPA rewrite.

1. [vercel.com/new](https://vercel.com/new) → import this repo. Vercel reads `vercel.json` automatically.
2. *(Supabase mode only)* **Project Settings → Environment Variables** → add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the Production (and Preview, if you want it there too) environment.
3. Deploy.

### A note on environment variables and build time

`VITE_*` variables are baked into the JavaScript bundle **at build time**, not read at runtime — this is standard Vite behavior, not specific to this app. Changing an environment variable in the Netlify/Vercel dashboard does nothing until the next build. If you flip between local and Supabase mode (or rotate a key), you need to **trigger a new deploy**, not just save the settings.

Never put real Supabase credentials in `netlify.toml`/`vercel.json` or commit a `.env` file — `.gitignore` already excludes `.env`/`.env.local`; use each platform's environment-variable UI instead, which is exactly what steps 2 above do.

---

## The ISRP scoring engine

The system implements the official MSU ISRP computation faithfully (encoded from the MSU-Marawi ISRP forms and the Table of Weights / Rank Scheme):

**Seven criteria:** I. Educational Attainment · II. Work Experience · III. Productivity · IV. Teaching Efficiency Rating · V. Professional Growth · VI. Institutional Services / Extra-Academic Activities · VII. Extension Services.

**Computation:** each criterion's validated points are multiplied by the weight for the rank category applied for, summed into a **weighted total**, then **base points** (and any carried-over previous points) are added to give the **grand total**, which converts to an academic rank via the official Rank Scheme.

The seeded sample (Jogie A. Vistal, 2022) reproduces the official figures exactly:
raw **187.74** → weighted **61.99** + base **70** = **131.99 grand total → Associate Professor IV**.

Weights and base points live in `src/data/isrpConfig.js`; the computation is in `src/lib/scoring.js`. Because the study notes that ISRP policy may change, these values can be updated in one place.

---

## Project structure

```
src/
├── data/
│   ├── isrpConfig.js   # Official weights, base points, rank scheme, criteria
│   └── seed.js         # Demo users, departments & sample applications
├── lib/
│   ├── scoring.js      # ISRP computation engine (+ scoring.test.js)
│   ├── workflow.js     # Roles, stages, approval routing (+ workflow.test.js)
│   ├── db.js           # Local/Supabase data facade — see "Data flow" above
│   ├── remoteDb.js     # Supabase row <-> app-object mapping (+ remoteDb.test.js)
│   ├── auth.jsx        # Authentication / sessions
│   ├── applicationFlow.integration.test.js
│   ├── toast.jsx       # Notifications
│   └── format.js       # Formatting helpers
├── services/
│   ├── documentService.js  # Supabase Storage upload + promotion_documents rows
│   ├── emailService.js     # Access-request approval/rejection emails
│   └── supabaseClient.js   # Client used by documentService.js (separate from remoteDb.js's own client)
├── hooks/
│   └── useDocuments.js  # Wraps documentService.js for ApplicationForm/DetailPage
├── utils/
│   └── validators.js    # Email/password/phone/file validators (+ validators.test.js)
├── components/          # Layout (sidebar/topbar) + shared UI
├── pages/                # Login, dashboards, application form & detail,
│                         #   queue, reports, profile, users, audit
├── App.jsx               # Routes
└── main.jsx               # Entry point

supabase/migrations/       # 001-005, apply in order for Supabase mode (see above)
```

Every file above is live and wired into `App.jsx`'s routing. An earlier pre-rewrite scaffold (a separate `authService.js`/`userService.js`/etc. service layer, `hooks/useAuth.js`, `SignUpPage.jsx`, `ProtectedRoute.jsx`, `Header.jsx`, `Footer.jsx`, and a few others) was removed after being confirmed unused — if you're looking at an old clone or a diff that still references those, they predate this cleanup.

---

## Key features

- **Faculty portal** — digital profile, application form with all 7 ISRP criteria, document upload (optionally linked to a specific criterion item), live projected-score preview, real-time status tracking.
- **Automated ISRP scoring** — weighted computation, base points, and automatic rank conversion; evaluators validate each item before points are finalized (human judgment stays central).
- **Document verification & flagging** — Chairs, Deans and OVCAA can mark a document Verified or flag it as missing/invalid with a note; CAPP/APC/BOR get read-only access; per-item "View Document" links keep evaluators looking at evidence, not just claimed numbers.
- **Digital workflow routing** — applications move through the official MSU approval hierarchy (now with a distinct Chairperson and Dean stage) with a visual progress stepper, return-for-revision, and per-stage actions.
- **Role-based dashboards & queues** — every role sees exactly what awaits their action, with a plain-language hint on what that action involves.
- **Client-side validation** — required fields, at least one supporting document, and no unresolved flagged documents are enforced before submission.
- **Reports** — consolidated master list / ranking by grand total, with CSV export and print.
- **Audit trail & notifications** — every action is logged for accountability and traceability (aligned with the Data Privacy Act of 2012, RA 10173).
- **Automated tests** — `npm test` covers the scoring engine, role/workflow rules, and a full application lifecycle (see [Testing](#testing)).

---

## Resetting the demo data

**Local mode:** the app stores data in the browser. To wipe everything back to the seeded demo state, open your browser's developer console on the app and run:

```js
localStorage.clear(); location.reload()
```

Or use the **↺ Reset demo data** button on the Administrator Dashboard (local mode only) — it restores the seeded state in one click, which is handy right before or during a live demo.

**Supabase mode:** re-seeding is intentionally a local-only feature (`resetDatabase()` is a no-op when Supabase mode is active) — reset by re-running the migrations against a fresh project, or writing your own seed script against the Supabase tables directly.

---

*Developed as a Capstone Project — College of Information and Computing Sciences, MSU.*
