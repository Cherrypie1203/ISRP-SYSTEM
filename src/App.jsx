import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import Layout from './components/Layout.jsx'

// Route-level code splitting: each page is downloaded on first visit.
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'))
const LearnMorePage = lazy(() => import('./pages/LearnMorePage.jsx'))
const MissionVisionPage = lazy(() => import('./pages/MissionVisionPage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const RequestAccessPage = lazy(() => import('./pages/RequestAccessPage.jsx'))
const AccessRequestsPage = lazy(() => import('./pages/AccessRequestsPage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const ApplicationsPage = lazy(() => import('./pages/ApplicationsPage.jsx'))
const ApplicationFormPage = lazy(() => import('./pages/ApplicationFormPage.jsx'))
const ApplicationDetailPage = lazy(() => import('./pages/ApplicationDetailPage.jsx'))
const QueuePage = lazy(() => import('./pages/QueuePage.jsx'))
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'))
const AuditPage = lazy(() => import('./pages/AuditPage.jsx'))

function PageLoading() {
  return <div className="page-loading" role="status" aria-live="polite"><span className="spinner" />Loading…</div>
}

function Protected({ children }) {
  const { user } = useAuth()
  const loc = useLocation()
  if (!user) {
    // Deep links (e.g. approve/reject links from the notification email) go
    // straight to login and resume after sign-in; plain visits get the landing page.
    const from = loc.pathname + loc.search
    return <Navigate to={loc.pathname === '/' ? '/welcome' : '/login'} replace state={{ from }} />
  }
  return <Layout><Suspense fallback={<PageLoading />}>{children}</Suspense></Layout>
}

export default function App() {
  const { user } = useAuth()
  return (
    <Suspense fallback={<PageLoading />}>
    <Routes>
      <Route path="/welcome" element={user ? <Navigate to="/" replace /> : <LandingPage />} />
      <Route path="/learn-more" element={user ? <Navigate to="/" replace /> : <LearnMorePage />} />
      <Route path="/mission-vision" element={user ? <Navigate to="/" replace /> : <MissionVisionPage />} />
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/request-access" element={user ? <Navigate to="/" replace /> : <RequestAccessPage />} />
      <Route path="/" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/applications" element={<Protected><ApplicationsPage /></Protected>} />
      <Route path="/applications/new" element={<Protected><ApplicationFormPage /></Protected>} />
      <Route path="/applications/:id" element={<Protected><ApplicationDetailPage /></Protected>} />
      <Route path="/applications/:id/edit" element={<Protected><ApplicationFormPage /></Protected>} />
      <Route path="/queue" element={<Protected><QueuePage /></Protected>} />
      <Route path="/reports" element={<Protected><ReportsPage /></Protected>} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
      <Route path="/users" element={<Protected><UsersPage /></Protected>} />
      <Route path="/access-requests" element={<Protected><AccessRequestsPage /></Protected>} />
      <Route path="/audit" element={<Protected><AuditPage /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}
