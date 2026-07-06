# ISRP System — Development Guide

This guide covers how the codebase actually fits together today. If you've
read an earlier version of this file (or `QUICKSTART.md` / `GETTING_STARTED.md`
/ `ARCHITECTURE.md` / `PROJECT_MANIFEST.md`), be aware those described an
**earlier Bootstrap + service-layer scaffold that was replaced** — this
system is React + Vite with no Bootstrap. The unused files from that
scaffold (a separate `authService.js`-style service layer, `hooks/useAuth.js`,
`SignUpPage.jsx`, `ProtectedRoute.jsx`, `Header.jsx`, `Footer.jsx`, and a
few others) have since been deleted after being confirmed unused by grep
against `App.jsx`'s actual routing — everything under `src/` today is
live. Start from `README.md` and this file.

## Understanding the structure

```
src/
├── data/        # Static config (isrpConfig.js) + demo seed data (seed.js)
├── lib/         # Core logic: db.js (data facade), workflow.js (roles/stages),
│                #   scoring.js (ISRP computation), auth.jsx, remoteDb.js
├── services/    # documentService.js (Supabase Storage) + emailService.js
├── hooks/       # useDocuments.js, useDocumentUpload.js, useDocumentVerification.js
├── utils/       # validators.js
├── components/  # Layout (sidebar/topbar), reusable UI (ui.jsx),
│                #   application-form/ and application-detail/ (see below)
├── pages/       # One component per route
├── App.jsx      # All routing lives here
└── main.jsx     # Entry point
```

`ApplicationFormPage.jsx` and `ApplicationDetailPage.jsx` are split
orchestrator/presentation, since they're the most complex pages in the
app: the page file owns state, access-control guards, and the functions
that call `saveApplication()`/`persist()`; everything it renders is
composed from `components/application-form/*.jsx` (or
`application-detail/*.jsx`) — plain presentational components that take
props and don't touch `db.js` directly — plus a hook
(`useDocumentUpload.js` / `useDocumentVerification.js`) that owns the
upload/verify business logic. If you're adding a field or a button to
either page, find the specific sub-component first rather than editing
the (now much shorter) page file directly; if you're adding new upload
or verification behavior, it likely belongs in the hook.

Everything is plain React function components + hooks. No Redux, no
Context beyond `auth.jsx`/`toast.jsx`. No Bootstrap — all styling is one
hand-written stylesheet, `src/index.css`.

## How data flows

1. **User action** → button click / form submit in a page component.
2. **Page calls `src/lib/db.js` directly** — `getApplications()`,
   `saveApplication(app)`, etc. There is no service-class layer for this;
   pages import `db.js` functions straight.
3. **`db.js` picks a backend** based on `REMOTE` (computed once from
   `remoteDb.js`'s `isRemote()`): local mode reads/writes `localStorage`
   synchronously; Supabase mode reads from an in-memory cache that's
   bootstrapped from Postgres on login, and writes go through in the
   background (`pushRow`). Either way, the calling page never awaits
   anything or branches on which mode is active — `db.js` hides that.
4. **`setState`** in the page with the returned/updated object.
5. **Re-render.**

Full local-vs-Supabase mechanics are in `README.md`'s "Data flow" section
— read that before touching `db.js` or `remoteDb.js`.

## Common tasks

### Add a new page

```jsx
// src/pages/MyNewPage.jsx
import { useAuth } from '../lib/auth.jsx'

export default function MyNewPage() {
  const { user } = useAuth()
  return <div className="card card-pad"><h1>Hello, {user.name}</h1></div>
}
```

```jsx
// src/App.jsx — add inside <Routes>, wrapped the same way every other page is
<Route path="/my-page" element={<Protected><MyNewPage /></Protected>} />
```

`Protected` (defined right in `App.jsx`) only checks that someone is
logged in — it does **not** check role. If the page should be
role-restricted, do it inside the page itself, placed **after every hook
call** (React's rules of hooks — see `UsersPage.jsx`/`AuditPage.jsx` for
the pattern: `if (user.role !== 'admin') return <div>Administrators
only.</div>`). If you also want it in the sidebar, add an entry to the
`NAV` map in `src/components/Layout.jsx`, keyed by role.

### Add a new workflow stage or role

Everything about the approval pipeline lives in `src/lib/workflow.js`:
`ROLES`, `STAGES` (ordered, each with the role that acts on it),
`availableAction()` (stage → role → what action, if any), `scopeFilter()`
(chair/dean department/college scoping), `canReviewDocuments()`. Adding a
stage means inserting it into `STAGES` in the right position and adding
its entry to the `map` inside `availableAction()`. Run
`npm test -- workflow` afterward — the existing tests assert the full
stage ordering and role→action mapping, so a mistake here usually shows
up immediately as a failing assertion rather than a silent UI bug.

If you add a role, also check: `NAV` in `Layout.jsx` (sidebar), `TITLES`/
`QUEUE_HINTS` in `QueuePage.jsx`, `ACTION_HINTS` in
`ApplicationDetailPage.jsx`, and — if it should touch Supabase — the RLS
policies in `supabase/migrations/005_document_permissions.sql` (roles
aren't just a client-side concept in Supabase mode; the database enforces
its own copy of these rules).

### Change the ISRP scoring formula or weights

Weights, base points, and the rank scheme are all data in
`src/data/isrpConfig.js` — not hardcoded in the computation. The
computation itself is `computeEvaluation()` in `src/lib/scoring.js`. If
you change either, re-run `npm test -- scoring`: there's a regression
test pinned to the seeded Vistal application's official 131.99 grand
total, specifically so a weight-table typo or a rounding-rule change
gets caught immediately instead of silently drifting the numbers a
capstone committee will actually check by hand.

### Add a test

Tests are colocated as `*.test.js` next to the file they cover (Vitest,
`jsdom` environment — see `vite.config.js`'s `test` block). Pure logic
(`workflow.js`, `scoring.js`, `validators.js`) needs no setup. Anything
touching `db.js` needs `resetDatabase()` in a `beforeEach` for
isolation — see `applicationFlow.integration.test.js` for the pattern.
There's no component-rendering test setup (no React Testing Library
installed) and no browser-driven E2E tooling in this environment; the
integration test is the closest practical substitute for "does the whole
flow work," exercising real persistence and stage transitions without a
UI.

## Debugging tips

- **Console (F12) first**, as always — but also check which mode you're
  in: `localStorage.getItem('isrp_db_v2')` in local mode should show the
  full seeded/mutated database; in Supabase mode it'll be absent/stale
  and you should check the Network tab for the Postgres REST calls
  instead.
- **"My change to an application isn't showing up"** — check whether
  you're editing the in-memory `app` state in the page or actually
  calling `saveApplication()`/`updateApplication()`; `db.js` doesn't
  auto-persist local component state.
- **Role-gating not working as expected** — remember gating happens in
  up to three independent places that can drift out of sync: the page
  component (`if (user.role !== ...) return ...`), `workflow.js`'s
  `availableAction`/`canReviewDocuments` (what the UI *offers*), and — in
  Supabase mode only — the RLS policies (what the database actually
  *allows*, migration 005). A bug where "the button doesn't show but the
  action isn't blocked" almost always means the page-level check and the
  `workflow.js` check disagree.
- **Document not showing where you expect** — see the "Data flow" note
  in `README.md` about the JSONB `documents` array being the source of
  truth vs. the secondary `promotion_documents` table.

## Deployment

```bash
npm test && npm run build    # output in /dist — run both before deploying
```

`netlify.toml` and `vercel.json` in the repo root are pre-configured
(build command, output dir, and the SPA fallback rewrite React Router
needs). Full step-by-step instructions, plus the local-vs-Supabase
environment variable setup, are in `README.md`'s "Deployment" section —
this file won't duplicate them.
