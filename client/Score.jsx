import { MapPin, Target } from 'lucide-react'
import india from 'flag-icons/flags/4x3/in.svg'
import australia from 'flag-icons/flags/4x3/au.svg'
import { situation } from '../shared/stats.js'
import { rate, teams } from '../shared/fixture.js'
export function Ball({ b }) {
  return (
    <span
      className={'ball v' + (b?.label ?? 'empty')}
      aria-label={
        b
          ? b.wicket
            ? 'Wicket'
            : !b.legal
              ? b.label === 'Wd'
                ? 'Wide'
                : 'No ball'
              : b.runs + ' runs'
          : 'Yet to bowl'
      }
    >
      {b?.label}
    </span>
  )
}
export function Team({ id, score, active }) {
  return (
    <div className={'team ' + id}>
      <img className="flag" src={id === 'IND' ? india : australia} alt="" />
      <div>
        <div className="country">
          {teams[id].name}
          {active && <span className="bat" aria-label="Batting" />}
        </div>
        {score ? (
          <div className="total">
            <b>
              {score.runs}/{score.wickets}
            </b>
            <span>({score.overs})</span>
          </div>
        ) : (
          <div className="yet">Yet to bat</div>
        )}
      </div>
    </div>
  )
}
export function Score({ balls, status, paused }) {
  const b = balls.at(-1)
  const over = balls.filter((v) => v.innings === b.innings && v.over === b.over)
  const pending = 6 - over.filter((x) => x.legal).length
  const need = rate(Math.max(0, b.target - b.score.runs), 120 - b.score.legalBalls)
  const form = balls.filter((v) => v.innings === b.innings && v.over > b.over - 5)
  return (
    <section className="score panel" aria-label="Live scoreboard">
      <div className="stadium">
        <div className="meta">
          <span className={'live ' + (status === 'Live' ? '' : 'paused')}>
            <i />
            {status}
          </span>
          <strong>T20 Demo</strong>
          <span className="divider" />
          <span className="venue">
            <MapPin />
            Wankhede Stadium, Mumbai
          </span>
        </div>
        <h1 className="sr">India versus Australia</h1>
        <div className="teams">
          <Team
            id="IND"
            score={balls.findLast((x) => x.team === 'IND')?.score}
            active={b.team === 'IND' && !b.inningsEnd}
          />
          <div className="vs">VS</div>
          <Team
            id="AUS"
            score={balls.findLast((x) => x.team === 'AUS')?.score}
            active={b.team === 'AUS' && !b.inningsEnd}
          />
        </div>
        <div className="equation" role="status">
          {situation(b)}
        </div>
      </div>
      <div className="metrics">
        <div>
          <span title="Current run rate">CRR</span>
          <b>{b.score.runRate.toFixed(2)}</b>
        </div>
        <div>
          <span title="Required run rate">RRR</span>
          <b>{b.target && !b.matchEnd ? need.toFixed(2) : '—'}</b>
        </div>
        <div>
          <span>Target</span>
          <b>{b.target ?? '—'}</b>
        </div>
        <div>
          <span>Last {Math.min(5, b.over)} ov</span>
          <b>
            {form.reduce((n, x) => n + x.runs, 0)}/{form.filter((x) => x.wicket).length}
          </b>
        </div>
        <div className="this">
          <span>This over</span>
          <div className="balls">
            {over.map((b) => (
              <Ball key={b.seq} b={b} />
            ))}
            {Array.from({ length: pending }, (_, i) => (
              <Ball key={'e' + i} />
            ))}
          </div>
          {!paused && (
            <a
              className="jump"
              href="#predict"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('predict').scrollIntoView()
                document
                  .querySelector('#predict .choices button:not(:disabled)')
                  ?.focus({ preventScroll: true })
              }}
            >
              <Target />
              Predict
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
