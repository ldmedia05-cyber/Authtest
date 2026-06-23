import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

// Empty 3x3 board represented as an array of 9 nulls.
const EMPTY_BOARD = Array(9).fill(null)

export default function Lobby({ session, onEnterGame }) {
  const [openGames, setOpenGames] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const userId = session.user.id

  async function loadOpenGames() {
    setLoading(true)
    setError(null)
    // Show games that are waiting for a second player and aren't ours.
    const { data, error } = await supabase
      .from('games')
      .select('*')
      .eq('status', 'waiting')
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) {
      setError(error.message)
    } else {
      setOpenGames(data.filter((g) => g.player_x !== userId))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadOpenGames()

    // Live-refresh the open games list as games are created/joined.
    const channel = supabase
      .channel('lobby-games')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games' },
        () => loadOpenGames(),
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function createGame() {
    setBusy(true)
    setError(null)
    const { data, error } = await supabase
      .from('games')
      .insert({
        player_x: userId,
        board: EMPTY_BOARD,
        current_turn: 'X',
        status: 'waiting',
      })
      .select()
      .single()

    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    onEnterGame(data.id)
  }

  async function joinGame(game) {
    setBusy(true)
    setError(null)
    // Claim the open seat. The .is('player_o', null) guard prevents two
    // people from grabbing the same game at the same time.
    const { data, error } = await supabase
      .from('games')
      .update({ player_o: userId, status: 'active' })
      .eq('id', game.id)
      .is('player_o', null)
      .select()
      .single()

    setBusy(false)
    if (error) {
      setError('Could not join that game (someone may have just joined). ' + error.message)
      loadOpenGames()
      return
    }
    onEnterGame(data.id)
  }

  return (
    <div className="card lobby">
      <h2>Game Lobby</h2>
      <p className="subtitle">Create a game and share it, or join an open one below.</p>

      <button className="btn primary" onClick={createGame} disabled={busy}>
        {busy ? 'Working…' : '+ Create new game'}
      </button>

      <div className="section-header">
        <h3>Open games</h3>
        <button className="btn ghost small" onClick={loadOpenGames} disabled={loading}>
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : openGames.length === 0 ? (
        <p className="muted">No open games right now. Create one!</p>
      ) : (
        <ul className="game-list">
          {openGames.map((g) => (
            <li key={g.id}>
              <span className="game-id">Game #{g.id.slice(0, 8)}</span>
              <button className="btn small" onClick={() => joinGame(g)} disabled={busy}>
                Join
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  )
}
