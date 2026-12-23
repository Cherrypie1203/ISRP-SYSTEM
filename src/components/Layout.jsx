import { useState, useEffect } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { ROLES } from '../lib/workflow.js'
import { getNotifications, markAllRead, markNotificationRead } from '../lib/db.js'
import { timeAgo } from '../lib/format.js'
import { Avatar } from './ui.jsx'
import { DashboardIcon, FolderIcon, PlusIcon, SendIcon, BarChartIcon, UsersIcon, KeyIcon, ShieldIcon, UserIcon, LogOutIcon, BellIcon, MenuIcon, ArrowRightIcon } from './Icons.jsx'

const NAV = {
  faculty: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/applications', icon: FolderIcon, label: 'My Applications' },
    { to: '/applications/new', icon: PlusIcon, label: 'New Application' },
  ],
  chair: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'Endorsement Queue' },
    { to: '/applications', icon: SendIcon, label: 'My Applications' },
    { to: '/applications/new', icon: PlusIcon, label: 'New Application' },
    { to: '/reports', icon: BarChartIcon, label: 'Department Reports' },
  ],
  dean: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'Endorsement Queue' },
    { to: '/applications', icon: SendIcon, label: 'My Applications' },
    { to: '/applications/new', icon: PlusIcon, label: 'New Application' },
    { to: '/reports', icon: BarChartIcon, label: 'College Reports' },
  ],
  ovcaa: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'Completeness Queue' },
    { to: '/reports', icon: BarChartIcon, label: 'Qualified Applicants' },
  ],
  capp: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'Scoring Queue' },
    { to: '/reports', icon: BarChartIcon, label: 'Reports' },
  ],
  apc: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'Ranking Queue' },
    { to: '/reports', icon: BarChartIcon, label: 'Master Ranking' },
  ],
  bor: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/queue', icon: FolderIcon, label: 'For Approval' },
    { to: '/reports', icon: BarChartIcon, label: 'Reports' },
  ],
  admin: [
    { to: '/', icon: DashboardIcon, label: 'Dashboard', end: true },
    { to: '/applications', icon: FolderIcon, label: 'All Applications' },
    { to: '/users', icon: UsersIcon, label: 'User Management' },
    { to: '/access-requests', icon: KeyIcon, label: 'Access Requests' },
    { to: '/reports', icon: BarChartIcon, label: 'Reports' },
    { to: '/audit', icon: ShieldIcon, label: 'Audit Log' },
  ],
}

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [bell, setBell] = useState(false)
  const [menu, setMenu] = useState(false)
  // Bumped after marking notifications read so the unread badge/count
  // re-renders even when no navigation happens (local mode mutates the
  // cache in place, which React can't observe on its own).
  const [, forceTick] = useState(0)
  const refreshNotifs = () => forceTick((n) => n + 1)
  const items = NAV[user.role] || NAV.faculty
  const notifs = getNotifications(user.id)
  const unread = notifs.filter((n) => !n.read).length

  // Open a notification: mark it read, close the panel, and jump to the
  // related application when the notification points at one.
  const openNotification = (n) => {
    if (!n.read) markNotificationRead(n.id)
    setBell(false)
    if (n.applicationId) nav(`/applications/${n.applicationId}`)
    else refreshNotifs()
  }

  // close the mobile drawer on navigation
  useEffect(() => { setMenu(false) }, [loc.pathname])

  // Notification panel: close on Escape (click-away is handled by the
  // transparent scrim rendered behind the panel below).
  useEffect(() => {
    if (!bell) return
    const onKey = (e) => { if (e.key === 'Escape') setBell(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [bell])

  // Exactly one nav item is active: the most specific one matching the
  // current path (so /applications/new highlights "New Application" only,
  // while /applications/:id still highlights the applications list).
  const path = loc.pathname
  const current = items
    .filter((i) => path === i.to || (!i.end && path.startsWith(i.to + '/')))
    .sort((a, b) => b.to.length - a.to.length)[0]
  const crumb = path.startsWith('/applications/') && path !== '/applications/new'
    ? 'Application Details'
    : current?.label || 'Dashboard'

  return (
    <div className="app">
      {menu && <div className="side-scrim" onClick={() => setMenu(false)} />}
      <aside className={`sidebar no-print ${menu ? 'open' : ''}`}>
        <div className="brand">
          <img className="logo" src="/msu-seal.webp" alt="MSU seal" />
          <div>
            <b>MSU ISRP</b>
            <span>Ranking & Promotion</span>
          </div>
        </div>
        <nav className="nav">
          <div className="group">{ROLES[user.role]?.short} Workspace</div>
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} className={() => (i === current ? 'active' : '')} aria-current={i === current ? 'page' : undefined}>
              <span className="ico"><i.icon size={18} /></span>{i.label}
            </NavLink>
          ))}
        </nav>
        <div className="user">
          <div className="u-row">
            <Avatar user={user} size={40} />
            <div className="u-txt">
              <b>{user.name}</b>
              <span className="role-tag">{ROLES[user.role]?.label}</span>
            </div>
          </div>
          <div className="u-actions">
            <button className="btn btn-sm" onClick={() => nav('/profile')}><UserIcon size={14} /> Profile</button>
            <button className="btn btn-sm" onClick={() => { logout(); nav('/login') }}><LogOutIcon size={14} /> Sign out</button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar no-print">
          <div className="flex">
            <button className="btn btn-ghost hamburger" onClick={() => setMenu((m) => !m)} aria-label="Toggle menu"><MenuIcon size={20} /></button>
            <div className="crumb">{crumb}</div>
          </div>
          <div className="flex" style={{ position: 'relative' }}>
            <button className="btn btn-ghost" onClick={() => setBell((b) => !b)} title="Notifications" aria-haspopup="menu" aria-expanded={bell} aria-label={`Notifications${unread ? ` — ${unread} unread` : ''}`}>
              <BellIcon size={19} />{unread > 0 && <span className="badge b-red" style={{ padding: '.1em .5em' }}>{unread}</span>}
            </button>
            {bell && (
              <div
                className="notif-scrim"
                onClick={() => setBell(false)}
                style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'transparent' }}
                aria-hidden="true"
              />
            )}
            {bell && (
              <div className="card" role="menu" aria-label="Notifications" style={{ position: 'absolute', right: 0, top: '110%', width: 340, zIndex: 50 }}>
                <div className="card-head" style={{ padding: '.7rem 1rem' }}>
                  <b>Notifications</b>
                  {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={() => { markAllRead(user.id); refreshNotifs() }}>Mark all read</button>}
                </div>
                <div style={{ maxHeight: 320, overflow: 'auto' }}>
                  {notifs.length === 0 && <div className="empty" style={{ padding: '1.5rem' }}><span className="muted">No notifications</span></div>}
                  {notifs.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => openNotification(n)}
                      title={n.applicationId ? 'Open the related application' : 'Mark as read'}
                      style={{ display: 'block', width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit', padding: '.7rem 1rem', borderBottom: '1px solid var(--line)', background: n.read ? '#fff' : '#faf7f7' }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '.86rem', display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
                        <span>{n.title}</span>
                        {!n.read && <span className="dot" style={{ background: 'var(--red)', flex: 'none', alignSelf: 'center' }} aria-label="unread" />}
                      </div>
                      <div className="muted" style={{ fontSize: '.82rem' }}>{n.message}</div>
                      <div className="muted" style={{ fontSize: '.74rem', marginTop: '.2rem' }}>{timeAgo(n.createdAt)}{n.applicationId ? <> · open <ArrowRightIcon size={11} /></> : ''}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  )
}
