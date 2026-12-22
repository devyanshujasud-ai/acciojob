import { useState } from 'react'
import { Search } from 'lucide-react'
import { stats } from '../shared/stats.js'
import { teams, batting } from '../shared/fixture.js'
export function Innings({ balls, children }) {
  const [selected, select] = useState(null)
  const current = balls.at(-1).innings
  const innings = selected || current
  const available = balls.filter((b) => b.innings === innings)
  return (
    <section className="panel pad">
      <div className="pills">
        {[1, 2].map((i) => (
          <button
            key={i}
            aria-pressed={i === innings}
            disabled={i > current}
            onClick={() => select(i)}
          >
            {teams[batting(i)].name}
          </button>
        ))}
      </div>
      {available.length ? (
        children(stats(available), available)
      ) : (
        <p className="empty">Waiting for the innings to begin.</p>
      )}
    </section>
  )
}
export function Scorecard({ balls }) {
  const [query, search] = useState('')
  const filter = (row) => row.name.toLowerCase().includes(query.trim().toLowerCase())
  return (
    <Innings balls={balls}>
      {({ batting, extras, bowling }, innings) => (
        <>
          <div className="entry search">
            <Search />
            <input
              type="search"
              placeholder="Find a player…"
              aria-label="Find a player"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {!batting.some(filter) && !bowling.some(filter) && (
            <p className="empty">No player found in this innings.</p>
          )}
          <table>
            <thead>
              <tr>
                {['Batting', 'R', 'B', '4s', '6s', 'SR'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batting.filter(filter).map((p) => (
                <tr key={p.name}>
                  <th>
                    {p.name}
                    <small>{p.out ? 'b ' + p.out : 'not out'}</small>
                  </th>
                  <td>{p.runs}</td>
                  <td>{p.balls}</td>
                  <td>{p.fours}</td>
                  <td>{p.sixes}</td>
                  <td>{p.balls ? ((p.runs * 100) / p.balls).toFixed(1) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="receipt">
            Extras {extras}
            <strong>
              Total {innings.at(-1).score.runs}/{innings.at(-1).score.wickets}
            </strong>
          </div>
          <table>
            <thead>
              <tr>
                {['Bowling', 'O', 'R', 'W', 'Econ'].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bowling.filter(filter).map((p) => (
                <tr key={p.name}>
                  <th>{p.name}</th>
                  <td>{p.overs}</td>
                  <td>{p.runs}</td>
                  <td>{p.wickets}</td>
                  <td>{p.economy.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Innings>
  )
}
