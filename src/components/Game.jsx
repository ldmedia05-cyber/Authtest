import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],            // diagonals
]

// Returns 'X', 'O', 'draw', or null (still playing).
function evaluateBoard(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]
    }
  }
  if (board.every((cell) => cell !== null)) return 'draw'
  return null
}

export default function Game({ gameId, session, onLeave }) {
  const [game, setGame] = useState(null)
  const [error, setError] = useState(null)
  const userId = session.user.id

  // Load the game once, then subscribe to realtime updates for this row.
  useEffect(() => {
    let active = true

    async function load() {
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('id', gameId)
        .single()
      if (!active) return
      if (error) setError(error.message)
      else setGame(data)
    }
    load()

    const channel = supabase
      .channel(`game-${gameId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
        (payload) => setGame(payload.new),
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [gameId])

  if (error) {
    return (
      <div className="card">
        <p className="error">{error}</p>
        <button className="btn ghost" onClick={onLeave}>Back to lobby</button>
      </div>
    )
  }

  if (!game) {
    return <div className="card">Loading game…</div>
  }

  // Work out this player's mark and whose turn it is.
  const mySymbol = game.player_x === userId ? 'X' : game.player_o === userId ? 'O' : null
  const isSpectator = mySymbol === null
  const result = evaluateBoard(game.board)
  const isMyTurn =
    game.status === 'active' && !result && mySymbol === game.current_turn

  async function makeMove(index) {
    if (game.board[index] !== null) return // cell taken
    if (!isMyTurn) return

    const newBoard = [...game.board]
    newBoard[index] = mySymbol
    const outcome = evaluateBoard(newBoard)

    const update = {
      board: newBoard,
      current_turn: mySymbol === 'X' ? 'O' : 'X',
    }
    if (outcome) {
      update.status = 'finished'
      update.winner = outcome // 'X', 'O', or 'draw'
    }

    // Optimistic update so the move feels instant for the mover;
    // realtime will reconcile both clients.
    setGame({ ...game, ...update })

    const { error } = await supabase
      .from('games')
      .update(update)
      .eq('id', gameId)
      // Guard: only apply if it's still this player's turn server-side.
      .eq('current_turn', mySymbol)

    if (error) setError(error.message)
  }

  function statusMessage() {
    if (game.status === 'waiting') return 'Waiting for an opponent to join…'
    if (result === 'draw') return "It's a draw!"
    if (result === 'X' || result === 'O') {
      if (isSpectator) return `Player ${result} wins!`
      return result === mySymbol ? 'You win! 🎉' : 'You lose.'
    }
    if (isSpectator) return `Player ${game.current_turn}'s turn`
    return isMyTurn ? 'Your turn' : "Opponent's turn"
  }

  async function rematch() {
    const update = {
      board: Array(9).fill(null),
      current_turn: 'X',
      status: 'active',
      winner: null,
    }
    setGame({ ...game, ...update })
    const { error } = await supabase.from('games').update(update).eq('id', gameId)
    if (error) setError(error.message)
  }

  return (
    <div className="card game">
      <div className="game-meta">
        <span>Game #{game.id.slice(0, 8)}</span>
        {mySymbol && <span className="badge">You are {mySymbol}</span>}
        {isSpectator && <span className="badge">Spectating</span>}
      </div>

      <p className={`status ${isMyTurn ? 'status-active' : ''}`}>{statusMessage()}</p>

      <div className="board">
        {game.board.map((cell, i) => (
          <button
            key={i}
            className="cell"
            onClick={() => makeMove(i)}
            disabled={!isMyTurn || cell !== null}
          >
            {cell}
          </button>
        ))}
      </div>

      <div className="game-actions">
        {game.status === 'finished' && !isSpectator && (
          <button className="btn primary" onClick={rematch}>Rematch</button>
        )}
        <button className="btn ghost" onClick={onLeave}>Back to lobby</button>
      </div>

      {error && <p className="error">{error}</p>}
    </div>
  )
}
