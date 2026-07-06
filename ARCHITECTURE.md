# ISRP System — Architecture

## System overview

```
┌──────────────────────────────────────────────────────────────────┐
│                      Client (React + Vite)                       │
│                                                                    │
│  Pages (src/pages/*.jsx)                                          │
│  Login · Dashboard · Applications (list/form/detail) · Queue ·    │
│  Reports · Profile · Users · Access Requests · Audit               │
│         │                                                          │
│         ▼                                                          │
│  src/lib/workflow.js  ── roles, stages, availableAction(),         │
│                           scopeFilter(), canReviewDocuments()      │
│         │                                                          │
│         ▼                                                          │
│  src/lib/db.js  ── synchronous data facade (see below)             │
│         │                                                          │
│    ┌────┴────┐                                                     │
│    ▼         ▼                                                     │
│ localStorage  src/lib/remoteDb.js ── Supabase client + row<->app   │
│ (local mode)   object mapping (Supabase mode)                      │
└──────────────────────────────────────────────────────────────────┘
                              │  (Supabase mode only)
                              ▼
              ┌───────────────────────────────┐
              │  Supabase (Postgres + Auth +   │
              │  Storage), schema in           │
              │  supabase/migrations/001-005   │
              └───────────────────────────────┘
```

There is no custom backend server for this app's own data — `server.js`
in the repo root is a separate small Express service used only to relay
outbound email (`src/services/emailService.js` calls it for access-request
approval/rejection notifications); it is not involved in reading or
writing applications, users, or documents.

## The local/Supabase split

`src/lib/db.js` exposes one synchronous API (`getApplications()`,
`saveApplication()`, `addUser()`, etc.) regardless of backend. Which
backend is active is decided once, at import time, by `REMOTE =
isRemote()` in `src/lib/remoteDb.js`:

```js
export const isRemote = () => !!supabase && MODE !== 'local'
```

- `supabase` is non-null only when both `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` are set.
- `MODE` is `VITE_DATA_MODE` — setting it to `local` forces local mode
  even with valid Supabase credentials present.

**Local mode**: `db.js` reads/writes a single `localStorage` key
(`isrp_db_v2`) synchronously, seeded from `src/data/seed.js` on first
load.

**Supabase mode**: on sign-in, `remoteDb.js`'s `fetchAll(profile)` loads
everything the signed-in user may see into an in-memory cache — `db.js`
still serves reads from that cache synchronously, so page components
don't need to change between modes. Every mutation calls `pushRow()`,
which upserts to the matching Postgres table in the background
(fire-and-forget from the caller's perspective).

## Document storage — two mechanisms, one source of truth

This is the one place where the two modes aren't simply "same shape,
different backend," so it's worth its own diagram:

```
Faculty uploads a file
        │
        ├─→ (always) file metadata — name, size, optional dataURL preview,
        │    optional itemId linking it to a specific criterion,
        │    optional isVerified/verificationNotes from a reviewer —
        │    appended to app.documents[] and saved with the rest of the
        │    application via saveApplication(). This array, stored as a
        │    JSONB column on promotion_applications, IS what every page
        │    reads back. Works identically in both modes.
        │
        └─→ (Supabase mode + real file upload only) the actual file bytes
             go to Supabase Storage (documentService.js), and a mirror
             row is inserted into the promotion_documents table. This is
             a secondary/audit trail — fetchAll() never reads it back
             into the app, so don't add a feature that depends on
             reading from promotion_documents; extend the JSONB shape in
             app.documents instead.
```

## Access control — three layers, must stay in sync

1. **Page-level gate** — e.g. `if (user.role !== 'admin') return
   <div>Administrators only.</div>` in `UsersPage.jsx`/`AuditPage.jsx`,
   or the ownership/stage/role checks in `ApplicationFormPage.jsx`
   (placed after all hooks, per React's rules of hooks).
2. **`workflow.js`** — `availableAction()` decides which role sees which
   action button at which stage; `scopeFilter()`/`canReviewDocuments()`
   decide chair/dean department/college scoping and document
   read/write access.
3. **Supabase RLS** (Supabase mode only) —
   `supabase/migrations/005_document_permissions.sql` re-implements the
   same chair→department / dean→college / OVCAA→full / CAPP-APC-BOR→
   read-only rules as actual Postgres row-level security policies, so
   the database enforces access even if a client bypassed the UI
   entirely. Local mode has no equivalent enforcement layer — it trusts
   the browser, which is acceptable for an offline single-user demo but
   not for a real deployment.

If you change a permission rule, change it in all three places that
apply, or you'll get a UI that hides a button while the underlying data
is still reachable another way (or vice versa).

## Testing architecture

No component-rendering or browser-driven E2E layer — see
`README.md`'s "Testing" section for what's covered (pure logic +
integration-through-`db.js`) and why (no browser automation tooling
available in this development environment).

## Related documents

- `README.md` — setup, demo walkthrough, features.
- `DEVELOPMENT_GUIDE.md` — how to make common changes.
- `PROJECT_MANIFEST.md` / `FILE_TREE.md` — full file inventory, including
  which files are dead scaffold code.
