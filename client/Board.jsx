import { Trophy, ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { matchPath, request } from './api.js'
export function Board({ board, user, go }) {
  const [history, set] = useState([])
  useEffect(() => {
    if (!user || go) return
    let active = true
    request(matchPath + '/predictions')
      .then((r) => {
        if (active) set(r.predictions)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user, board, go])
  return (
    <section className="panel pad">
      <div className="row">
        <h2>
          <Trophy />
          Leaderboard
        </h2>
        {go && (
          <button className="link" onClick={go}>
            View all <ArrowRight />
          </button>
        )}
      </div>
      {!board.length ? (
        <div className="empty">No entries yet. Make the first pick to join the leaderboard.</div>
      ) : (
        board.slice(0, go ? 5 : 100).map((p, i) => (
          <div className="rank" key={p.id}>
            <b>{i + 1}</b>
            <span className="avatar">{p.name.slice(0, 1).toUpperCase()}</span>
            <strong>
              {p.name}
              {user?.id === p.id ? ' (you)' : ''}
            </strong>
            {!go && (
              <small>
                {p.correct}/{p.played} exact
              </small>
            )}
            <span>{p.points} pts</span>
          </div>
        ))
      )}
      {!go && user && history.length > 0 && (
        <>
          <h3>Your last picks</h3>
          {history.map((p) => (
            <div className="receipt" key={[p.cycle, p.innings, p.over].join('-')}>
              Match {p.cycle} · {p.innings === 1 ? 'AUS' : 'IND'} · Over {p.over} · {p.bucket} runs
              <strong>
                {p.points == null ? 'Pending' : p.total + ' runs · +' + p.points + ' pts'}
              </strong>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
