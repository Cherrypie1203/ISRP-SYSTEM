# ISRP System — Quick Start

Full detail lives in `README.md`; this is the condensed version.

## 1. Install

```bash
npm install
```

## 2. Run — local/demo mode (default, no setup needed)

```bash
npm run dev
```

Opens `http://localhost:3000`. Data lives in your browser's
`localStorage`, pre-seeded with demo accounts and sample applications —
nothing else to configure.

**Log in** with any account below (password `demo1234`), or click a role
under "Quick demo login" on the login screen:

| Role | Email |
|---|---|
| Faculty | `cherrymaelandia720@gmail.com` |
| Faculty (approved sample) | `jogie.vistal@msumarawi.edu.ph` |
| Faculty (flagged-document sample) | `amina.dimaporo@msumarawi.edu.ph` |
| Department Chairperson | `chair.is@msumarawi.edu.ph` |
| College Dean | `dean.cics@msumarawi.edu.ph` |
| OVCAA Staff | `ovcaa.staff@msumarawi.edu.ph` |
| CAPP Evaluator | `capp.chair@msumarawi.edu.ph` |
| APC / USAPP | `apc.usapp@msumarawi.edu.ph` |
| BOR Secretary | `bor.secretary@msumarawi.edu.ph` |
| Administrator | `admin@msumarawi.edu.ph` |

See `README.md`'s "A concrete walkthrough" for a step-by-step tour of the
full approval pipeline using these accounts.

## 3. Run — Supabase mode (optional, real backend)

Only needed if you want a real multi-user Postgres backend instead of
per-browser `localStorage`.

```bash
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
# and make sure VITE_DATA_MODE is NOT set to "local"
```

Apply `supabase/migrations/001` through `005`, in order, via the
Supabase SQL Editor or CLI — migration 005 also creates the required
Storage bucket, so there's no manual bucket setup step anymore.

```bash
npm run dev
```

Full mechanics (what changes, how to switch back to local mode without
losing your `.env`) are in `README.md`'s "Local vs Supabase mode".

## 4. Build / test

```bash
npm run build   # production build → /dist
npm test        # run the automated test suite
```

## Common issues

| Problem | Check |
|---|---|
| Blank page after login (Supabase mode) | `.env` values correct? Supabase project active? Console (F12) for errors. |
| "Database connection error" (Supabase mode) | Did you run all 5 migrations, in order? |
| Changes to an application aren't sticking | Are you calling `saveApplication()`/`updateApplication()` from `src/lib/db.js`, or just mutating local component state? |

## Next steps

Read `DEVELOPMENT_GUIDE.md` for how to add a page, add a workflow stage/role,
or change the scoring formula.
