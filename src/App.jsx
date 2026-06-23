import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Auth from './components/Auth'
import Lobby from './components/Lobby'
import Game from './components/Game'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeGameId, setActiveGameId] = useState(null)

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
