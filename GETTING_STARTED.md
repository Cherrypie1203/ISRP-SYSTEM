# ISRP System — Getting Started

## What this is

A working faculty promotion/ranking system for MSU-Marawi: the full
ISRP scoring engine (all 7 official criteria, weights, base points, rank
scheme), an 8-stage approval workflow (Faculty → Chairperson → Dean →
OVCAA → CAPP → APC/USAPP → BOR), document upload with per-criterion
linking and reviewer verification/flagging, role-scoped dashboards and
queues, reports with CSV export, an audit trail, and an automated test
suite. It runs self-contained on `localStorage` by default, with an
optional Supabase backend for real multi-user deployment.

## History: what this replaced

If you're reading old commits, docs, or a diff from before this project
was cleaned up, you may see references to an earlier scaffold (Bootstrap
UI, a `FacultyDashboard.jsx`/`EvaluatorDashboard.jsx`/`AdminDashboard.jsx`
split, 8 separate service classes, sign-up-with-role-selection). That
scaffold was **superseded** by a rewrite, and its unused files have
since been deleted. Everything under `src/` today is live and wired into
`App.jsx`'s routing.

## First things to do

### 1. Run it

```bash
npm install
npm run dev
```

Opens at `http://localhost:3000` in local/demo mode — no configuration
needed. Log in with any account from `README.md`'s demo accounts table
(password `demo1234`), or use "Quick demo login" on the login screen.

### 2. See the workflow actually work

Follow `README.md`'s "A concrete walkthrough" — it uses applications
that are already seeded at different pipeline stages, so you can see a
Chair endorsement, an OVCAA-flagged document, a CAPP scoring session,
and a fully approved application without creating any data yourself.

### 3. Run the tests

```bash
npm test
```

76 tests covering the scoring engine, the role/workflow rules, and a
full application lifecycle. Useful as a live reference for how the core
logic is supposed to behave — reading `src/lib/workflow.test.js` is
often faster than reading `workflow.js` itself if you just want to know
"what happens when a chair tries to act on another department's
application."

### 4. Decide if you need Supabase mode

Most development and any capstone demo can stay in local mode
indefinitely. Only set up Supabase (`README.md`'s "Local vs Supabase
mode") if you need real multi-device/multi-user persistence.

## Where to go next

| Question | Read |
|---|---|
| "How do I run this / what accounts exist?" | `README.md` |
| "How do I add a page / change scoring / add a test?" | `DEVELOPMENT_GUIDE.md` |
| "How do the pieces fit together?" | `ARCHITECTURE.md` |
| "What files exist and what does each do?" | `PROJECT_MANIFEST.md`, `FILE_TREE.md` |
