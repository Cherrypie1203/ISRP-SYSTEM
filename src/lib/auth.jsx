import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getUserByEmail, getUserById, logAudit, bootstrap, clearCache, REMOTE } from './db.js'
import { supabase, rowToUser } from './remoteDb.js'

const AuthCtx = createContext(null)
const SESSION_KEY = 'isrp_session'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  // ---- session restore on load ----
  useEffect(() => {
    let cancelled = false
    async function restore() {
      if (REMOTE) {
        try {
          const { data } = await supabase.auth.getSession()
          const session = data?.session
          if (session?.user) {
            const { data: rows, error } = await supabase.from('users').select('*').eq('id', session.user.id).limit(1)
            if (!error && rows?.length) {
              const profile = rowToUser(rows[0])
              if (profile.active !== false) {
                await bootstrap(profile)
                if (!cancelled) setUser(profile)
              }
            }
          }
        } catch (e) { console.error('Session restore failed:', e) }
      } else {
        try {
          const id = localStorage.getItem(SESSION_KEY)
          if (id) {
            await bootstrap()
            const u = getUserById(id)
            if (u && !cancelled) setUser(u)
          }
        } catch { /* ignore */ }
      }
      if (!cancelled) setReady(true)
    }
    restore()
    return () => { cancelled = true }
  }, [])

  const login = useCallback(async (email, password) => {
    if (REMOTE) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        const msg = /confirm/i.test(error.message)
          ? 'This account\'s email is not confirmed yet. Ask the administrator to confirm it (or disable email confirmation in Supabase).'
          : /invalid/i.test(error.message)
            ? 'Incorrect email or password.'
            : error.message
        return { ok: false, error: msg }
      }
      const { data: rows, error: pErr } = await supabase.from('users').select('*').eq('id', data.user.id).limit(1)
      if (pErr || !rows?.length) {
        await supabase.auth.signOut()
        return { ok: false, error: 'Signed in, but no profile record was found for this account.' }
      }
      const profile = rowToUser(rows[0])
      if (profile.active === false) {
        await supabase.auth.signOut()
        return { ok: false, error: 'This account is deactivated.' }
      }
      try {
        await bootstrap(profile)
      } catch (e) {
        await supabase.auth.signOut()
        return { ok: false, error: e.message }
      }
      setUser(profile)
      logAudit(profile, 'LOGIN', `${profile.name} signed in`)
      return { ok: true, user: profile }
    }

    // ---- local demo mode ----
    await bootstrap()
    const u = getUserByEmail(email)
    if (!u) return { ok: false, error: 'No account found for that email.' }
    if (u.password !== password) return { ok: false, error: 'Incorrect password.' }
    if (u.active === false) return { ok: false, error: 'This account is deactivated.' }
    localStorage.setItem(SESSION_KEY, u.id)
    setUser(u)
    logAudit(u, 'LOGIN', `${u.name} signed in`)
    return { ok: true, user: u }
  }, [])

  const logout = useCallback(() => {
    if (user) logAudit(user, 'LOGOUT', `${user.name} signed out`)
    if (REMOTE) {
      supabase.auth.signOut()
      clearCache()
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
    setUser(null)
  }, [user])

  const refresh = useCallback(() => {
    if (user) setUser({ ...getUserById(user.id) })
  }, [user])

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--maroon, #6b1f2a)', fontFamily: 'inherit' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>MSU ISRP</div>
          <div style={{ fontSize: '.85rem', opacity: 0.7 }}>Loading…</div>
        </div>
      </div>
    )
  }

  return (
    <AuthCtx.Provider value={{ user, login, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  )
}

// NOTE: profile mapping now reuses rowToUser() from remoteDb.js (the single,
// unit-tested Supabase row → app-user mapper). It previously had a private
// mapProfile() copy here that had drifted and dropped the `college` field —
// which silently emptied a college-scoped dean's endorsement queue,
// dashboard and reports in remote mode (getUserCollege() → '' →
// scopeFilter() matched nothing). See remoteDb.test.js "round-trips a
// college-scoped user (dean) with no deptId".

export const useAuth = () => useContext(AuthCtx)
