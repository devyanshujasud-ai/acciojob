import { useState } from 'react'
import { Rewind } from 'lucide-react'
import { stamp } from '../shared/stats.js'
import { translated } from './Playback.jsx'
import { Ball } from './Score.jsx'
const filters = {
  'All balls': () => true,
  Boundaries: (b) => b.batRuns >= 4,
  Wickets: (b) => b.wicket,
}
export function Feed({ balls, catchUp, missed, hindi }) {
  const [filter, choose] = useState('All balls')
  const [count, more] = useState(12)
  const selected = balls.filter(filters[filter]).reverse()
  return (
    <>
      <div className="row filters">
        <div className="pills">
          {Object.keys(filters).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => {
                choose(f)
                more(12)
              }}
            >
              {f}
            </button>
          ))}
        </div>
        {catchUp && (
          <button className="link" onClick={catchUp}>
            <Rewind />
            Catch me up{missed > 0 ? ' (' + missed + ')' : ''}
          </button>
        )}
      </div>
      <div className="feed">
        {selected.slice(0, count).map((b) => (
          <article className="delivery" key={b.seq}>
            {b.inningsEnd && (
              <div className="over-end">
                {b.team} innings complete · {b.score.runs}/{b.score.wickets}
              </div>
            )}
            <span className="over-label">{stamp(b)}</span>
            <Ball b={b} />
            <div className="copy">
              <strong>
                {b.bowler} to {b.batter}
              </strong>
              <div lang={hindi ? 'hi' : 'en'}>{translated(b, hindi)}</div>
            </div>
            <span className="running">
              {b.team} {b.score.runs}/{b.score.wickets}
            </span>
          </article>
        ))}
      </div>
      {!selected.length && (
        <p className="empty">
          No {filter.toLowerCase()} yet. Follow every delivery under All balls.
        </p>
      )}
      {selected.length > count && (
        <button className="full link" onClick={() => more(count + 20)}>
          Show earlier deliveries
        </button>
      )}
    </>
  )
}
