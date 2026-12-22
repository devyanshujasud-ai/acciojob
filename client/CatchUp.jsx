import { Volume2, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Dialog } from './Account.jsx'
import { line } from '../shared/commentary.js'
import { stamp, situation } from '../shared/stats.js'
import { Ball } from './Score.jsx'
export function CatchUp({ balls, missed, close }) {
  const [slice] = useState(() => (missed.length ? missed : balls.slice(-18)))
  const [playing, set] = useState(false)
  const voice = window.speechSynthesis
  useEffect(() => () => voice?.cancel(), [])
  const big = slice.filter((b) => b.wicket || b.batRuns >= 4 || b.inningsEnd)
  const moments = (big.length ? big : slice.slice(-3)).slice(-8)
  const runs = slice.reduce((n, b) => n + b.runs, 0)
  const wickets = slice.filter((b) => b.wicket).length
  const title = runs + ' runs, ' + wickets + ' wicket' + (wickets === 1 ? '' : 's')
  function play() {
    if (playing) {
      voice.cancel()
      set(false)
      return
    }
    const speech = new SpeechSynthesisUtterance(
      [title, ...moments.map(line), situation(slice.at(-1))].join('. '),
    )
    speech.onend = speech.onerror = () => set(false)
    set(true)
    voice.speak(speech)
  }
  return (
    <Dialog title="Catch me up" close={close}>
      <p className="sub">
        {missed.length ? 'While you were away' : 'Recent play'} · {slice.length} deliveries
      </p>
      <h2>{title}</h2>
      {moments.map((b) => (
        <div className="moment" key={b.seq}>
          <small>
            {b.team} {stamp(b)}
          </small>
          <Ball b={b} />
          {line(b)}
        </div>
      ))}
      {voice && (
        <button className="cta" onClick={play}>
          {playing ? (
            <>
              <Square /> Stop audio
            </>
          ) : (
            <>
              <Volume2 /> Listen to recap
            </>
          )}
        </button>
      )}
    </Dialog>
  )
}
