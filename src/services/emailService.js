const API_BASE = import.meta.env.VITE_EMAIL_API_URL || 'http://localhost:4000'

class EmailService {
  async sendEmail({ to, subject, text, html }) {
    const res = await fetch(`${API_BASE}/api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, text, html }),
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error || 'Failed to send email')
    }
    return data
  }

  // Signed one-click "Approve" link for an access request (server.js mints
  // it — the signing secret never reaches the browser). Returns null on any
  // failure (backend not configured, offline, etc.) so callers can fall
  // back to the in-app link instead of breaking request submission over it.
  async mintApproveLink(requestId) {
    try {
      const res = await fetch(`${API_BASE}/api/access-requests/${requestId}/mint-approve-link`, { method: 'POST' })
      const data = await res.json()
      return res.ok && data.url ? data.url : null
    } catch {
      return null
    }
  }
}

export default new EmailService()
