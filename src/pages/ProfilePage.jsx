import { useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getDepartmentById, updateUser, changeOwnPassword } from '../lib/db.js'
import { ROLES } from '../lib/workflow.js'
import { Avatar } from '../components/ui.jsx'
import { fmtDateTime } from '../lib/format.js'
import { CameraIcon, DownloadIcon, SaveIcon, LockIcon } from '../components/Icons.jsx'

// Resize an uploaded image to a small square avatar data-URL so it
// fits comfortably in localStorage.
function toAvatar(file, cb) {
  const img = new Image()
  const url = URL.createObjectURL(file)
  img.onload = () => {
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size; canvas.height = size
    const ctx = canvas.getContext('2d')
    const min = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, size, size)
    URL.revokeObjectURL(url)
    cb(canvas.toDataURL('image/jpeg', 0.85))
  }
  img.onerror = () => { URL.revokeObjectURL(url); cb(null) }
  img.src = url
}

export default function ProfilePage() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const dept = getDepartmentById(user.deptId)
  const [form, setForm] = useState({
    name: user.name, position: user.position || '', employeeId: user.employeeId || '',
    contact: user.contact || '', specialization: user.specialization || '',
    degrees: user.degrees || '', publications: user.publications || '',
    seminars: user.seminars || '', achievements: user.achievements || '',
  })
  const set = (p) => setForm((f) => ({ ...f, ...p }))
  const save = () => {
    updateUser(user.id, { ...form, profileUpdatedAt: new Date().toISOString() })
    refresh()
    toast.success('Profile updated.')
  }

  const onAvatar = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\//.test(file.type)) return toast.error('Please choose an image file (JPG or PNG).')
    toAvatar(file, (dataUrl) => {
      if (!dataUrl) return toast.error('Could not read that image — try another file.')
      updateUser(user.id, { avatar: dataUrl })
      refresh()
      toast.success('Profile photo updated.')
    })
  }
  const removeAvatar = () => { updateUser(user.id, { avatar: null }); refresh(); toast.success('Profile photo removed') }

  const [pw, setPw] = useState({ next: '', confirm: '' })
  const [changing, setChanging] = useState(false)
  const changePassword = async () => {
    if (pw.next.length < 8) return toast.error('Password must be at least 8 characters.')
    if (pw.next !== pw.confirm) return toast.error('Passwords do not match.')
    setChanging(true)
    try {
      await changeOwnPassword(user, pw.next)
      updateUser(user.id, { passwordChangedAt: new Date().toISOString() })
      setPw({ next: '', confirm: '' })
      refresh()
      toast.success('Password updated.')
    } catch (e) {
      toast.error('Could not change password: ' + e.message)
    } finally {
      setChanging(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div className="flex" style={{ alignItems: 'center' }}>
          <Avatar user={user} size={64} />
          <div>
            <h1>My Profile</h1>
            <div className="sub">
              {ROLES[user.role]?.label}
              {user.profileUpdatedAt && <> · Last updated {fmtDateTime(user.profileUpdatedAt)}</>}
            </div>
          </div>
        </div>
        <div className="flex wrap no-print">
          <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
            <CameraIcon /> {user.avatar ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={onAvatar} />
          </label>
          {user.avatar && <button className="btn btn-ghost btn-sm" onClick={removeAvatar}>Remove</button>}
          <button className="btn btn-outline" onClick={() => window.print()} title="Print or save your profile as PDF"><DownloadIcon /> Download PDF</button>
        </div>
      </div>

      {user.mustChangePassword && (
        <div className="note" style={{ marginBottom: '1rem', background: '#fdf3d7', border: '1px solid #e5c96b', color: '#7a5c00' }}>
          <b>Set your own password.</b> Your account was created with a temporary default password —
          please choose a new one below before continuing.
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <div className="card card-pad mb">
            <h3>Personal Information</h3>
            <div className="divider" />
            <div className="field"><label>Full name</label><input value={form.name} onChange={(e) => set({ name: e.target.value })} /></div>
            <div className="field-row">
              <div className="field"><label>Employee / Faculty ID</label><input value={form.employeeId} onChange={(e) => set({ employeeId: e.target.value })} /></div>
              <div className="field"><label>Current position / rank</label><input value={form.position} onChange={(e) => set({ position: e.target.value })} /></div>
            </div>
            <div className="field-row">
              <div className="field"><label>Specialization</label><input value={form.specialization} onChange={(e) => set({ specialization: e.target.value })} /></div>
              <div className="field"><label>Contact number</label><input value={form.contact} onChange={(e) => set({ contact: e.target.value })} /></div>
            </div>
          </div>

          <div className="card card-pad mb">
            <h3>Academic &amp; Professional Background</h3>
            <div className="divider" />
            <div className="field">
              <label>Degrees earned</label>
              <textarea rows={2} value={form.degrees} onChange={(e) => set({ degrees: e.target.value })} placeholder="e.g. MS Information Technology — MSU-IIT (2019); BS Information Technology — MSU-Marawi (2009)" />
            </div>
            <div className="field">
              <label>Publications &amp; research</label>
              <textarea rows={2} value={form.publications} onChange={(e) => set({ publications: e.target.value })} placeholder="Journal articles, conference papers, research projects…" />
            </div>
            <div className="field">
              <label>Seminars &amp; trainings attended</label>
              <textarea rows={2} value={form.seminars} onChange={(e) => set({ seminars: e.target.value })} placeholder="Workshops, conferences, certifications…" />
            </div>
            <div className="field">
              <label>Awards &amp; achievements</label>
              <textarea rows={2} value={form.achievements} onChange={(e) => set({ achievements: e.target.value })} placeholder="Recognitions, honors, distinctions…" />
            </div>
            <button className="btn btn-success no-print" onClick={save}><SaveIcon /> Save changes</button>
          </div>
        </div>

        <div>
          <div className="card card-pad mb">
            <h3>Account</h3>
            <div className="divider" />
            <div className="kv"><span className="k">Email</span><span className="v">{user.email}</span></div>
            <div className="kv"><span className="k">Role</span><span className="v">{ROLES[user.role]?.label}</span></div>
            <div className="kv"><span className="k">Department</span><span className="v">{dept?.name || user.college || '—'}</span></div>
            <div className="kv"><span className="k">College</span><span className="v">{dept?.college || user.college || '—'}</span></div>
            <div className="kv"><span className="k">Status</span><span className="v">{user.active === false ? 'Inactive' : 'Active'}</span></div>
            {user.profileUpdatedAt && <div className="kv"><span className="k">Profile last updated</span><span className="v">{fmtDateTime(user.profileUpdatedAt)}</span></div>}
            {user.passwordChangedAt && <div className="kv"><span className="k">Password last changed</span><span className="v">{fmtDateTime(user.passwordChangedAt)}</span></div>}
          </div>
          <div className="card card-pad no-print">
            <h3>Change Password</h3>
            <div className="divider" />
            <div className="field">
              <label>New password</label>
              <input type="password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} placeholder="At least 8 characters" autoComplete="new-password" />
            </div>
            <div className="field">
              <label>Confirm new password</label>
              <input type="password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} autoComplete="new-password" />
            </div>
            <button className="btn btn-blue" onClick={changePassword} disabled={changing}>
              {changing ? 'Updating…' : <><LockIcon /> Update password</>}
            </button>
            <div className="hint" style={{ marginTop: '.5rem' }}>
              Your password is stored securely hashed — nobody, including administrators, can read it.
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
