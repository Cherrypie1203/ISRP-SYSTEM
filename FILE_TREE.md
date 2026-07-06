# Complete File Tree — MSU–Marawi ISRP System

Every file below is live. An earlier pre-rewrite scaffold (a separate
service-class layer, a second `useAuth` hook, `SignUpPage.jsx`,
`ProtectedRoute.jsx`, `Header.jsx`/`Footer.jsx`, unused stylesheets) was
removed after being confirmed unused by grep against `App.jsx`'s actual
routing.

```
ISRP SYSTEM/
│
├── 📄 Configuration
│   ├── package.json              (dependencies, dev/build/test scripts)
│   ├── vite.config.js             (Vite build config + Vitest test block)
│   ├── .env.example                (Supabase creds template + VITE_DATA_MODE)
│   ├── netlify.toml                (Netlify build + SPA redirect)
│   ├── vercel.json                 (Vercel build + SPA rewrite)
│   ├── .gitignore
│   └── index.html                  (Vite HTML entry)
│
├── 📚 Documentation
│   ├── README.md                    (start here — setup, roles, data flow, testing)
│   ├── QUICKSTART.md                 (condensed setup)
│   ├── GETTING_STARTED.md             (orientation)
│   ├── DEVELOPMENT_GUIDE.md            (how to add a page/stage/test)
│   ├── ARCHITECTURE.md                  (system + data-flow + access-control diagrams)
│   ├── PROJECT_MANIFEST.md               (this listing, with purpose per file)
│   ├── FILE_TREE.md                       (this file)
│   ├── ISRP-2005.pdf                       (source policy document)
│   ├── CIT-JOGIE VISTAL 2022 (18).xlsx      (source workbook the seed data / migration 003 was encoded from)
│   └── .github/copilot-instructions.md
│
├── server.js                        (Express relay — outbound email only, not app data)
│
├── scripts/
│   └── seedSupabase.mjs             (creates demo accounts as real Supabase Auth users — predates the chair/dean split, see PROJECT_MANIFEST.md)
│
├── public/
│   ├── index.html
│   ├── favicon.svg
│   ├── msu-seal.webp
│   └── campus-bg.jpg
│
├── supabase/migrations/             (Supabase mode only — apply in order)
│   ├── 001_initial_schema.sql
│   ├── 002_isrp_schema.sql
│   ├── 003_seed_isrp_criteria.sql
│   ├── 004_app_integration.sql
│   └── 005_document_permissions.sql
│
└── src/
    ├── App.jsx                      (all routing)
    ├── main.jsx                     (entry point)
    ├── index.css                    (the one stylesheet)
    │
    ├── data/
    │   ├── isrpConfig.js            (weights, base points, rank scheme, 7 criteria)
    │   ├── seed.js                  (demo users, departments, sample applications)
    │   └── colleges.js              (18 MSU Main colleges — self-registration)
    │
    ├── lib/
    │   ├── db.js                    (local/Supabase data facade)
    │   ├── remoteDb.js              (Supabase client, row↔app-object mapping)
    │   ├── remoteDb.test.js
    │   ├── workflow.js              (roles, stages, action/scope/verify rules)
    │   ├── workflow.test.js
    │   ├── scoring.js               (ISRP grand-total computation)
    │   ├── scoring.test.js
    │   ├── applicationFlow.integration.test.js
    │   ├── applicationFormValidation.js   (submit-blocking rules + upload-error messages)
    │   ├── applicationFormValidation.test.js
    │   ├── auth.jsx                 (authentication context)
    │   ├── toast.jsx
    │   └── format.js
    │
    ├── services/
    │   ├── documentService.js       (Supabase Storage upload + promotion_documents)
    │   ├── emailService.js          (calls server.js for access-request emails)
    │   └── supabaseClient.js        (client used by documentService.js)
    │
    ├── hooks/
    │   ├── useDocuments.js               (thin wrapper over documentService.js)
    │   ├── useDocumentUpload.js          (upload/delete logic for ApplicationFormPage)
    │   └── useDocumentVerification.js    (verify/flag logic for ApplicationDetailPage)
    │
    ├── utils/
    │   ├── validators.js
    │   └── validators.test.js
    │
    ├── components/
    │   ├── Layout.jsx                (sidebar + topbar, role-scoped nav)
    │   ├── ui.jsx                    (Badge, StageBadge, Stepper, Stat, Progress, Avatar, Empty)
    │   ├── Icons.jsx
    │   ├── Seal.jsx
    │   │
    │   ├── application-form/         (pieces of ApplicationFormPage.jsx)
    │   │   ├── BasicInfoSection.jsx
    │   │   ├── CriteriaSection.jsx
    │   │   ├── DocumentsSection.jsx
    │   │   ├── ScorePreviewPanel.jsx
    │   │   └── SubmitConfirmModal.jsx
    │   │
    │   └── application-detail/       (pieces of ApplicationDetailPage.jsx)
    │       ├── ActionBanner.jsx
    │       ├── CriteriaScoring.jsx
    │       ├── DocumentsPanel.jsx
    │       ├── CommentsPanel.jsx
    │       ├── EvaluationSummaryPanel.jsx
    │       └── WorkflowHistoryPanel.jsx
    │
    └── pages/
        ├── LandingPage.jsx
        ├── LearnMorePage.jsx
        ├── MissionVisionPage.jsx     (defined, not currently routed — harmless, may be wired up later)
        ├── LoginPage.jsx
        ├── RequestAccessPage.jsx
        ├── AccessRequestsPage.jsx    (admin-only)
        ├── DashboardPage.jsx         (role-branching: Faculty / Chair-Dean / reviewer / Admin views)
        ├── ApplicationsPage.jsx
        ├── ApplicationFormPage.jsx   (orchestrator — see components/application-form/)
        ├── ApplicationDetailPage.jsx (orchestrator — see components/application-detail/)
        ├── QueuePage.jsx
        ├── ReportsPage.jsx
        ├── ProfilePage.jsx
        ├── UsersPage.jsx             (admin-only)
        └── AuditPage.jsx             (admin-only)
```

For what each file actually does, see `PROJECT_MANIFEST.md`.
