# Development Guide

Read [ARCHITECTURE.md](ARCHITECTURE.md) first for how the pieces fit together.

## Conventions

- **Function components and hooks only.** The only shared state is in `auth.jsx` and `toast.jsx` contexts. There is no Redux.
- **Pages orchestrate; components present.** `ApplicationFormPage` and `ApplicationDetailPage` own state, guards and persistence. Everything they render comes from `components/application-form/*` or `components/application-detail/*`, which take props and never import `db.js`. Upload and verification logic lives in hooks.
- **Pages call `db.js` directly.** There is no service-class layer for application data.
- **Permission rules belong in `workflow.js`**, not inline in a page.
- **Styling** is one hand-written stylesheet, `src/index.css`. Use the existing tokens (`--maroon`, `--gold`, `--line`, `--muted`, …) and classes (`card`, `card-pad`, `btn btn-primary`, `badge b-green`, `stat`, `tbl`). Responsive overrides go *after* the base rules they override.
- **Icons** come from `components/Icons.jsx`. Do not use emoji in the UI. Add new icons with the `make(paths)` factory:
  ```jsx
  export const StarIcon = make(<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>)
  // usage: <StarIcon size={16} />  — aria-hidden unless a title prop is given
  ```
- **Hooks before guards.** Role checks that return early must come after every hook call (React's rules of hooks).

## Common tasks

### Add a page

```jsx
// src/pages/MyPage.jsx
import { useAuth } from '../lib/auth.jsx'
export default function MyPage() {
  const { user } = useAuth()
  if (user.role !== 'admin') return <div className="card card-pad">Administrators only.</div>
  return <div className="card card-pad">…</div>
}
```

```jsx
// src/App.jsx, inside <Routes>
<Route path="/my-page" element={<Protected><MyPage /></Protected>} />
```

`Protected` checks only that a user is signed in. Enforce roles inside the page. To show the page in the sidebar, add an entry to `NAV` in `components/Layout.jsx`, keyed by role.

### Add a workflow stage or role

1. Edit `STAGES` and the action map in `availableAction()` in `src/lib/workflow.js`.
2. Run `npm test -- workflow`. The suite asserts the full stage order and the role → action mapping.
3. For a new role, also update:
   - `NAV` in `Layout.jsx`
   - `TITLES` and `QUEUE_HINTS` in `QueuePage.jsx`
   - `ACTION_HINTS` in `components/application-detail/ActionBanner.jsx`
   - `STAGE_ICON` in `ui.jsx`
   - The RLS policies, in a **new** migration (never edit an applied one)

### Change scoring weights or the rank scheme

Edit `src/data/isrpConfig.js`. The computation is `computeEvaluation()` in `src/lib/scoring.js`. Run `npm test -- scoring`. The suite is pinned to the official 131.99 reference, so a typo in the weight table fails immediately.

### Change the database schema

1. Add `supabase/migrations/0NN_description.sql`. Write it idempotently (`IF NOT EXISTS`) so it is safe to re-run.
2. Map the new column in `rowToApp` / `appToRow` (or the equivalent) in `remoteDb.js`.
3. Add a round-trip test in `remoteDb.test.js`.
4. Apply the migration with the Supabase SQL Editor or CLI.

### Add a test

Tests sit next to the code they cover as `*.test.js` and run under Vitest with jsdom. Pure logic needs no setup. Anything that touches `db.js` should call `resetDatabase()` in `beforeEach`; see `applicationFlow.integration.test.js`. Browser-level flows go in `e2e/*.spec.ts` (Playwright). Vitest does not run those.

## Debugging

| Symptom | Check |
|---|---|
| Unsure which mode is active | Local: `localStorage.getItem('isrp_db_v2')` contains data. Supabase: watch the Network tab for `/rest/v1/` calls |
| Change does not persist | Are you calling `saveApplication()` / `updateApplication()`, or only updating component state? |
| Button hidden but action still possible (or vice versa) | The page guard, `workflow.js` and RLS disagree; see the access-control layers in ARCHITECTURE.md |
| Column error `42703` in Supabase mode | A migration has not been applied. Compare `supabase/migrations/` with the database |
| Supabase writes silently missing | Check the console for `pushRow` errors. RLS denials surface there, not in the UI |
| Tests behave differently on your machine | A shell-level `VITE_DATA_MODE` overrides `.env.test`. Unset it |

## Before committing

```bash
npm test && npm run build
```

Do not commit `.env` or `.claude/settings.local.json`.
