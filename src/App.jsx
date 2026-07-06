import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import Layout from './components/Layout.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LearnMorePage from './pages/LearnMorePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RequestAccessPage from './pages/RequestAccessPage.jsx'
import AccessRequestsPage from './pages/AccessRequestsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ApplicationsPage from './pages/ApplicationsPage.jsx'
import ApplicationFormPage from './pages/ApplicationFormPage.jsx'
import ApplicationDetailPage from './pages/ApplicationDetailPage.jsx'
import QueuePage from './pages/QueuePage.jsx'
import ReportsPage from './pages/ReportsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import AuditPage from './pages/AuditPage.jsx'

function Protected({ children }) {
  const { user } = useAuth()
  const loc = useLocation()
  if (!user) {
    // Deep links (e.g. approve/reject links from the notification email) go
    // straight to login and resume after sign-in; plain visits get the landing page.
    const from = loc.pathname + loc.search
    return <Navigate to={loc.pathname === '/' ? '/welcome' : '/login'} replace state={{ from }} />
  }
  return <Layout>{children}</Layout>
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/welcome" element={user ? <Navigate to="/" replace /> : <LandingPage />} />
      <Route path="/learn-more" element={user ? <Navigate to="/" replace /> : <LearnMorePage />} />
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
  )
}
