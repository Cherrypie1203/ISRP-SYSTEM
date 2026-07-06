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
}

export default new EmailService()
