import { useState } from 'react'
import { ChartNoAxesColumn, Sparkles } from 'lucide-react'
import { Innings } from './Scorecard.jsx'
import { Ball } from './Score.jsx'
function Chart({ overs }) {
  const [number, pick] = useState(0)
  const selected = overs[number - 1] || overs.at(-1)
  const max = Math.max(10, ...overs.map((o) => o.runs))
  return (
    <>
      <h2>
        <ChartNoAxesColumn />
        Runs by over
      </h2>
      <p className="sub">Select an over to replay it. Red dots mark wickets.</p>
      <div className="chart">
        {overs.map((o) => (
          <button
            aria-label={'Over ' + o.over + ', ' + o.runs + ' runs, ' + o.wickets + ' wickets'}
            key={o.over}
            aria-pressed={o === selected}
            onClick={() => pick(o.over)}
          >
            {o.wickets > 0 && <i />}
            {o.runs}
            <span style={{ height: Math.max(2, (120 * o.runs) / max) }} />
            {o.over}
          </button>
        ))}
      </div>
      <h3>
        Over {selected.over} · {selected.runs} runs · {selected.wickets} wickets
      </h3>
      <p className="sub">{selected.balls[0].bowler} bowling</p>
      <div className="balls">
        {selected.balls.map((b) => (
          <Ball key={b.seq} b={b} />
        ))}
      </div>
    </>
  )
}
export function Insights({ balls, summaries }) {
  return (
    <Innings balls={balls}>
      {({ overs, top }, selected) => {
        const end = selected.at(-1)
        const recap = summaries.find((s) => s.cycle === end.cycle && s.innings === end.innings)
        const previous = summaries.filter((s) => s.cycle === end.cycle - 1)
        return (
          <>
            <Chart key={end.innings} overs={overs} />
            <h2>
              <Sparkles />
              Innings highlights
            </h2>
            {recap ? (
              <ul>
                {recap.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            ) : (
              <p>
                Top scorer so far · {top.name} ({top.runs} runs). A three-point recap appears when
                the innings ends.
              </p>
            )}
            {previous.length > 0 && (
              <details>
                <summary>Previous match · Three highlights per innings</summary>
                {previous.map((s) => (
                  <div key={s.innings}>
                    <h3>{s.team}</h3>
                    <ul>
                      {s.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </details>
            )}
          </>
        )
      }}
    </Innings>
  )
}
