import { Activity } from 'lucide-react'
import { stats } from '../shared/stats.js'
import { teams } from '../shared/fixture.js'

export function Crease({ balls }) {
  const ball = balls.at(-1)
  const current = balls.filter((b) => b.innings === ball.innings)
  const { batting, bowling } = stats(current)
  const pair = ball.next.map((i) => teams[ball.team].players[i])
  const stand = current.slice(current.findLastIndex((b) => b.wicket) + 1)
  const bowler = bowling.find((p) => p.name === ball.bowler)
  if (ball.inningsEnd) return null
  return (
    <section className="panel pad crease">
      <h2>
        <Activity />
        At the crease
      </h2>
      {pair.map((name, i) => {
        const player = batting.find((p) => p.name === name)
        return (
          <div key={name} className="row">
            <strong>
              {name}
              {!i && <span aria-label="On strike"> *</span>}
            </strong>
            <div>
              {player?.runs || 0} <small>({player?.balls || 0})</small>
            </div>
          </div>
        )
      })}
      <div className="row">
        <small>Partnership</small>
        {stand.reduce((s, b) => s + b.runs, 0)} off {stand.filter((b) => b.legal).length}
      </div>
      <div className="row">
        <strong>{bowler.name}</strong>
        <div>
          {bowler.wickets}/{bowler.runs} <small>({bowler.overs} ov)</small>
        </div>
      </div>
    </section>
  )
}
