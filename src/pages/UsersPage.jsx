import { useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getUsers, getDepartments, addUser, updateUser, getDepartmentById, logAudit } from '../lib/db.js'
import { ROLES } from '../lib/workflow.js'
import { Badge } from '../components/ui.jsx'
import { DEMO_PASSWORD } from '../data/seed.js'

export default function UsersPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const [show, setShow] = useState(false)
  const depts = getDepartments()
  const [nu, setNu] = useState({ name: '', email: '', role: 'faculty', deptId: depts[0]?.id, position: '', employeeId: '' })

  if (user.role !== 'admin') return <div className="card card-pad"><h3>Administrators only.</h3></div>
  const users = getUsers()

  const create = async () => {
    if (!nu.name || !nu.email) return toast.error('Name and email are required.')
    try {
      await Promise.resolve(addUser({ ...nu, password: DEMO_PASSWORD, mustChangePassword: true }))
    } catch (e) {
      return toast.error('Could not create user: ' + e.message)
    }
    logAudit(user, 'CREATE_USER', `Created account for ${nu.name} (${nu.role})`)
    toast.success(`User created — default password: ${DEMO_PASSWORD} (they must change it at first login)`)
    setNu({ name: '', email: '', role: 'faculty', deptId: depts[0]?.id, position: '', employeeId: '' })
    setShow(false); refresh()
  }
  const toggle = (u) => { updateUser(u.id, { active: u.active === false }); logAudit(user, 'TOGGLE_USER', `${u.active === false ? 'Activated' : 'Deactivated'} ${u.name}`); refresh() }

  return (
    <>
      <div className="page-head">
        <div><h1>User Management</h1><div className="sub">{users.length} registered users</div></div>
        <button className="btn btn-gold" onClick={() => setShow((s) => !s)}>＋ Add user</button>
      </div>

      {show && (
        <div className="card card-pad mb">
          <h3>New user</h3>
          <div className="divider" />
          <div className="field-row">
            <div className="field"><label>Full name</label><input value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></div>
            <div className="field"><label>Email</label><input value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Role</label>
              <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>
                {Object.values(ROLES).filter((r) => !r.legacy).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            </div>
            <div className="field"><label>Department</label>
              <select value={nu.deptId} onChange={(e) => setNu({ ...nu, deptId: e.target.value })}>
                {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field"><label>Position / rank</label><input value={nu.position} onChange={(e) => setNu({ ...nu, position: e.target.value })} /></div>
            <div className="field"><label>Employee ID</label><input value={nu.employeeId} onChange={(e) => setNu({ ...nu, employeeId: e.target.value })} /></div>
          </div>
          <div className="hint mb">New users get the default password <b>{DEMO_PASSWORD}</b> (stored securely hashed) and are required to set their own password at first login.</div>
          <button className="btn btn-primary" onClick={create}>Create user</button>
        </div>
      )}

      <div className="card">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b><br /><small>{u.position}</small></td>
                  <td><small>{u.email}</small></td>
                  <td><Badge tone="maroon">{ROLES[u.role]?.short}</Badge></td>
                  <td><small>{getDepartmentById(u.deptId)?.name || u.college || '—'}</small></td>
                  <td>{u.active === false ? <Badge tone="red">Inactive</Badge> : <Badge tone="green">Active</Badge>}</td>
                  <td className="right">
                    {u.id !== user.id && <button className="btn btn-outline btn-sm" onClick={() => toggle(u)}>{u.active === false ? 'Activate' : 'Deactivate'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
