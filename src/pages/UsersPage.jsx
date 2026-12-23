import { useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getUsers, getDepartmentsByCollege, addDepartment, addUser, updateUser, getDepartmentById, logAudit } from '../lib/db.js'
import { ROLES } from '../lib/workflow.js'
import { Badge } from '../components/ui.jsx'
import { DEMO_PASSWORD } from '../data/seed.js'
import { COLLEGES } from '../data/colleges.js'
import { PlusIcon } from '../components/Icons.jsx'

const NOT_LISTED = '__not_listed__'
const BLANK_NEW_USER = { name: '', email: '', role: 'faculty', college: '', deptId: '', departmentName: '', position: '', employeeId: '' }

export default function UsersPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const [show, setShow] = useState(false)
  const [nu, setNu] = useState(BLANK_NEW_USER)

  if (user.role !== 'admin') return <div className="card card-pad"><h3>Administrators only.</h3></div>
  const users = getUsers()

  // Faculty/chair are department-scoped; every other assignable role is
  // college- or system-wide (mirrors the same split on /request-access).
  const needsCollege = nu.role !== 'admin'
  const needsDept = nu.role === 'faculty' || nu.role === 'chair'
  const collegeDepts = nu.college ? getDepartmentsByCollege(nu.college) : []

  const create = async () => {
    if (!nu.name || !nu.email) return toast.error('Name and email are required.')
    if (needsCollege && !nu.college) return toast.error('Please select a college.')
    const realDeptId = nu.deptId && nu.deptId !== NOT_LISTED ? nu.deptId : null
    if (needsDept && !realDeptId && !nu.departmentName.trim()) return toast.error('Please select a department, or name it if it isn\'t listed.')

    let deptId = realDeptId
    try {
      if (needsDept && !deptId && nu.departmentName.trim()) {
        deptId = (await Promise.resolve(addDepartment(nu.departmentName.trim(), nu.college))).id
      }
      await Promise.resolve(addUser({
        name: nu.name, email: nu.email, role: nu.role,
        college: needsCollege ? nu.college : null,
        deptId: needsDept ? deptId : null,
        position: nu.position, employeeId: nu.employeeId,
        password: DEMO_PASSWORD, mustChangePassword: true,
      }))
    } catch (e) {
      return toast.error('Could not create user: ' + e.message)
    }
    logAudit(user, 'CREATE_USER', `Created account for ${nu.name} (${nu.role})`)
    toast.success(`User created — default password: ${DEMO_PASSWORD} (they must change it at first login)`)
    setNu(BLANK_NEW_USER)
    setShow(false); refresh()
  }
  const toggle = (u) => { updateUser(u.id, { active: u.active === false }); logAudit(user, 'TOGGLE_USER', `${u.active === false ? 'Activated' : 'Deactivated'} ${u.name}`); refresh() }

  return (
    <>
      <div className="page-head">
        <div><h1>User Management</h1><div className="sub">{users.length} registered users</div></div>
        <button className="btn btn-gold" onClick={() => setShow((s) => !s)}><PlusIcon size={16} /> Add user</button>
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
              <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value, college: '', deptId: '', departmentName: '' })}>
                {Object.values(ROLES).filter((r) => !r.legacy).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            </div>
            {needsCollege && (
              <div className="field"><label>College</label>
                <select value={nu.college} onChange={(e) => setNu({ ...nu, college: e.target.value, deptId: '', departmentName: '' })}>
                  <option value="">— Select a college —</option>
                  {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
          </div>
          {needsDept && nu.college && (
            <div className="field-row">
              <div className="field"><label>Department</label>
                {collegeDepts.length > 0 && nu.deptId !== NOT_LISTED ? (
                  <select value={nu.deptId} onChange={(e) => setNu({ ...nu, deptId: e.target.value, departmentName: '' })}>
                    <option value="">— Select a department —</option>
                    {collegeDepts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    <option value={NOT_LISTED}>Not listed…</option>
                  </select>
                ) : (
                  <>
                    <input
                      value={nu.departmentName}
                      onChange={(e) => setNu({ ...nu, departmentName: e.target.value })}
                      placeholder="e.g. Department of Marine Biology"
                    />
                    {collegeDepts.length > 0 && (
                      <div className="hint">
                        <a href="#" className="maroon-link" onClick={(e) => { e.preventDefault(); setNu({ ...nu, deptId: '', departmentName: '' }) }}>← Choose from the list instead</a>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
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
