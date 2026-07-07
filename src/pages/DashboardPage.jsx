import { useAuth } from '../lib/auth.jsx'
import { getApplications } from '../lib/db.js'
import FacultyDash from '../components/dashboard/FacultyDash.jsx'
import ChairDeanDash from '../components/dashboard/ChairDeanDash.jsx'
import AdminDash from '../components/dashboard/AdminDash.jsx'
import ReviewerDash from '../components/dashboard/ReviewerDash.jsx'

export default function DashboardPage() {
  const { user } = useAuth()

  if (user.role === 'faculty') return <FacultyDash user={user} />
  if (user.role === 'chair' || user.role === 'dean') return <ChairDeanDash user={user} />
  if (user.role === 'admin') return <AdminDash all={getApplications()} />
  return <ReviewerDash user={user} all={getApplications()} />
}
