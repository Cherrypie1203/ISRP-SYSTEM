import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getApplications, getDepartmentById, getUserCollege } from '../lib/db.js'
import { scopeFilter } from '../lib/workflow.js'
import { computeEvaluation } from '../lib/scoring.js'
import { StageBadge, Empty } from '../components/ui.jsx'
import { fmt2, fmtDate } from '../lib/format.js'
import { RANK_CATEGORIES } from '../data/isrpConfig.js'
import { DownloadIcon, PrinterIcon, SearchIcon, BarChartIcon } from '../components/Icons.jsx'

export default function ReportsPage() {
  const { user } = useAuth()
  const [cat, setCat] = useState('all')
  const [onlyApproved, setOnlyApproved] = useState(false)
  const [query, setQuery] = useState('')

  // Chairs report on their department, deans on their whole college.
  const college = getUserCollege(user)
  const scopeName = user.role === 'chair'
    ? getDepartmentById(user.deptId)?.name
    : user.role === 'dean' ? college : null

  const rows = useMemo(() => {
    let apps = getApplications().filter((a) => a.stage !== 'draft').filter(scopeFilter(user, college))
    if (cat !== 'all') apps = apps.filter((a) => a.rankCategory === cat)
    if (onlyApproved) apps = apps.filter((a) => a.stage === 'approved')
    const q = query.trim().toLowerCase()
    if (q) {
      apps = apps.filter((a) => [a.facultyName, a.employeeId, a.college, a.currentRank, a.rankCategory]
        .some((v) => String(v || '').toLowerCase().includes(q)))
    }
    return apps.map((a) => ({ a, ev: computeEvaluation(a) }))
      .sort((x, y) => y.ev.grandTotal - x.ev.grandTotal)
  }, [cat, onlyApproved, user, college, query])

  const exportCsv = () => {
    const head = ['Rank', 'Faculty', 'Employee ID', 'College', 'Current Rank', 'Applying For', 'Grand Total', 'Computed Rank', 'Status']
    const lines = rows.map((r, i) => [
      i + 1, r.a.facultyName, r.a.employeeId, r.a.college, r.a.currentRank, r.a.rankCategory,
      fmt2(r.ev.grandTotal), r.ev.resultingRank, r.a.stage,
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const csv = [head.join(','), ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const fname = scopeName ? `ISRP-${scopeName.replace(/[^\w]+/g, '-')}.csv` : 'ISRP-Master-List.csv'
    link.href = url; link.download = fname; link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{user.role === 'chair' ? 'Department Report & Rankings' : user.role === 'dean' ? 'College Report & Rankings' : 'Consolidated Master List & Rankings'}</h1>
          <div className="sub">
            {scopeName ? <>Scope: <b>{scopeName}</b> · ranked by ISRP grand total.</> : 'Ranked by ISRP grand total — for committee deliberation and recordkeeping.'}
          </div>
        </div>
        <div className="flex no-print">
          <button className="btn btn-outline btn-sm" onClick={exportCsv}><DownloadIcon /> Export CSV</button>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}><PrinterIcon /> Print</button>
        </div>
      </div>

      <div className="card card-pad mb no-print">
        <div className="flex wrap">
          <div className="field" style={{ margin: 0, minWidth: 220 }}>
            <label>Rank category</label>
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">All categories</option>
              {RANK_CATEGORIES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <label className="flex" style={{ marginTop: '1.4rem', fontWeight: 600 }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={onlyApproved} onChange={(e) => setOnlyApproved(e.target.checked)} /> Approved only
          </label>
          <div className="searchbox" style={{ marginLeft: 'auto', marginTop: '1.15rem' }}>
            <span className="s-ico" aria-hidden="true"><SearchIcon size={15} /></span>
            <input
              type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search faculty, ID, college…" aria-label="Search report rows"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Ranking ({rows.length})</h3></div>
        {rows.length === 0 ? <Empty icon={<BarChartIcon size={36} />} title="No applications match" /> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>#</th><th>Faculty</th><th>College</th><th>Applying for</th><th className="right">Grand Total</th><th>Computed Rank</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.a.id}>
                    <td><b>{i + 1}</b></td>
                    <td><b>{r.a.facultyName}</b><br /><small>{r.a.employeeId} · {r.a.currentRank}</small></td>
                    <td><small>{r.a.college}</small></td>
                    <td>{r.a.rankCategory}</td>
                    <td className="right"><b>{fmt2(r.ev.grandTotal)}</b></td>
                    <td className="tag-rank">{r.ev.resultingRank}</td>
                    <td><StageBadge stage={r.a.stage} /></td>
                    <td className="right no-print"><Link to={`/applications/${r.a.id}`} className="btn btn-outline btn-sm">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
