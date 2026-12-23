import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getApplications, getApplicationsByFaculty } from '../lib/db.js'
import { computeEvaluation } from '../lib/scoring.js'
import { StageBadge, Empty } from '../components/ui.jsx'
import { fmtDate, fmt2 } from '../lib/format.js'
import { PlusIcon, SearchIcon, FolderIcon } from '../components/Icons.jsx'

const PAGE_SIZE = 10

export default function ApplicationsPage() {
  const { user } = useAuth()
  // Chairs and deans see their OWN applications here (their department/college
  // oversight lives in the queue and reports); only admin/reviewers see all.
  const isOwnerScope = ['faculty', 'chair', 'dean'].includes(user.role)
  const apps = isOwnerScope ? getApplicationsByFaculty(user.id) : getApplications()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: 'submittedAt', dir: 'desc' })
  const [page, setPage] = useState(1)

  // Score every row once, memoised on a cheap id:stage signature so we don't
  // recompute the whole evaluation on unrelated re-renders (search typing,
  // sorting, paging). Keeps large lists responsive.
  const sig = apps.map((a) => a.id + ':' + a.stage).join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scored = useMemo(() => apps.map((a) => ({ a, ev: computeEvaluation(a) })), [sig])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = scored
    if (q) {
      list = list.filter(({ a }) =>
        [a.facultyName, a.rankCategory, a.college, a.employeeId, a.academicYear, a.currentRank]
          .some((v) => String(v || '').toLowerCase().includes(q)))
    }
    const dir = sort.dir === 'asc' ? 1 : -1
    const val = ({ a, ev }) => {
      switch (sort.key) {
        case 'facultyName': return a.facultyName || ''
        case 'rankCategory': return a.rankCategory || ''
        case 'college': return a.college || ''
        case 'academicYear': return a.academicYear || ''
        case 'stage': return a.stage || ''
        case 'grandTotal': return ev.grandTotal
        default: return a.submittedAt || ''
      }
    }
    return [...list].sort((x, y) => {
      const vx = val(x), vy = val(y)
      if (typeof vx === 'number' && typeof vy === 'number') return (vx - vy) * dir
      return String(vx).localeCompare(String(vy)) * dir
    })
  }, [scored, query, sort])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const clampedPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)

  const setSortKey = (key) => {
    setPage(1)
    setSort((s) => s.key === key
      ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: key === 'grandTotal' || key === 'submittedAt' ? 'desc' : 'asc' })
  }
  const ind = (key) => (sort.key === key ? (sort.dir === 'asc' ? '▲' : '▼') : '')

  const Th = ({ k, children, right }) => (
    <th
      className={`sortable ${right ? 'right' : ''}`}
      onClick={() => setSortKey(k)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSortKey(k) } }}
      tabIndex={0}
      role="columnheader"
      aria-sort={sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      {children}<span className="sort-ind" aria-hidden="true">{ind(k)}</span>
    </th>
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isOwnerScope ? 'My Applications' : 'All Applications'}</h1>
          <div className="sub">
            {filtered.length} of {apps.length} application{apps.length !== 1 ? 's' : ''}{query ? ' (filtered)' : ''}
          </div>
        </div>
        {isOwnerScope && <Link className="btn btn-gold" to="/applications/new"><PlusIcon size={16} /> New Application</Link>}
      </div>

      {apps.length > 0 && (
        <div className="toolbar">
          <div className="searchbox">
            <span className="s-ico" aria-hidden="true"><SearchIcon size={15} /></span>
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1) }}
              placeholder={isOwnerScope ? 'Search rank, college, year…' : 'Search name, rank, college, ID…'}
              aria-label="Search applications"
            />
          </div>
        </div>
      )}

      <div className="card">
        {apps.length === 0 ? (
          <Empty icon={<FolderIcon size={36} />} title="No applications found">
            {isOwnerScope && <Link to="/applications/new">Create your first application →</Link>}
          </Empty>
        ) : filtered.length === 0 ? (
          <Empty icon={<SearchIcon size={36} />} title="No matches">Nothing matches “{query}”. Try a different search.</Empty>
        ) : (
          <>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    {!isOwnerScope && <Th k="facultyName">Applicant</Th>}
                    <Th k="rankCategory">Applying for</Th>
                    <Th k="college">College</Th>
                    <Th k="academicYear">AY</Th>
                    <Th k="submittedAt">Submitted</Th>
                    <Th k="stage">Status</Th>
                    <Th k="grandTotal" right>Grand Total</Th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(({ a, ev }) => (
                    <tr key={a.id}>
                      {!isOwnerScope && <td><b>{a.facultyName}</b><br /><small>{a.employeeId}</small></td>}
                      <td><b>{a.rankCategory}</b></td>
                      <td><small>{a.college}</small></td>
                      <td>{a.academicYear}</td>
                      <td>{fmtDate(a.submittedAt)}</td>
                      <td><StageBadge stage={a.stage} /></td>
                      <td className="right">{fmt2(ev.grandTotal)}<br /><small className="tag-rank">{ev.resultingRank}</small></td>
                      <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-outline btn-sm">Open</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="pager">
                <span className="pager-info">Page {clampedPage} of {totalPages} · {filtered.length} results</span>
                <button className="btn btn-outline btn-sm" disabled={clampedPage <= 1} onClick={() => setPage(clampedPage - 1)}>← Prev</button>
                <button className="btn btn-outline btn-sm" disabled={clampedPage >= totalPages} onClick={() => setPage(clampedPage + 1)}>Next →</button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
