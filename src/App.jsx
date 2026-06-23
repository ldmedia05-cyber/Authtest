import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import Auth from './components/Auth'
import Lobby from './components/Lobby'
import Game from './components/Game'

function ConfigError() {
  return (
    <div className="app">
      <div className="card auth-card">
        <h1>Setup needed</h1>
        <p className="subtitle">Supabase keys are missing</p>
        <p>
          The app loaded, but it can&apos;t find your Supabase credentials, so
          login is disabled. Set these two environment variables and redeploy:
        </p>
        <ul style={{ lineHeight: 1.8 }}>
          <li><code>VITE_SUPABASE_URL</code></li>
          <li><code>VITE_SUPABASE_ANON_KEY</code></li>
        </ul>
        <p className="muted">
          On Netlify: Site configuration → Environment variables → add both →
          then Deploys → Trigger deploy. Locally: put them in a <code>.env</code>{' '}
          file and restart <code>npm run dev</code>.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeGameId, setActiveGameId] = useState(null)

  // Stop early with a clear message instead of crashing to a blank screen.
  if (!isSupabaseConfigured) {
    return <ConfigError />
  }

  return <AuthedApp
    session={session} setSession={setSession}
    loading={loading} setLoading={setLoading}
    activeGameId={activeGameId} setActiveGameId={setActiveGameId}
  />
}

function AuthedApp({
  session, setSession,
  loading, setLoading,
  activeGameId, setActiveGameId,
}) {
  useEffect(() => {
    // Restore any existing session on load.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // Keep UI in sync with login/logout events.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (!session) setActiveGameId(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setActiveGameId(null)
  }

  if (loading) {
    return (
      <div className="app">
        <div className="card">Loading…</div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="app">
        <Auth />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">Tic-Tac-Toe</span>
        <div className="topbar-right">
          <span className="user-email">{session.user.email}</span>
          <button className="btn ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      {activeGameId ? (
        <Game
          gameId={activeGameId}
          session={session}
          onLeave={() => setActiveGameId(null)}
        />
      ) : (
        <Lobby session={session} onEnterGame={(id) => setActiveGameId(id)} />
      )}
    </div>
  )
}
