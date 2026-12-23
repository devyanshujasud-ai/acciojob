import { Volume2, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Dialog } from './Account.jsx'
import { translated } from './Playback.jsx'
import { stamp, situation } from '../shared/stats.js'
import { Ball } from './Score.jsx'

export function CatchUp({ balls, missed, close, hindi, recovery }) {
  const [slice] = useState(() => (missed.length ? missed : balls.slice(-18)))
  const [playing, set] = useState(false)
  const voice = window.speechSynthesis
  useEffect(() => () => voice?.cancel(), [])
  const big = slice.filter((b) => b.wicket || b.batRuns >= 4 || b.inningsEnd)
  const moments = (big.length ? big : slice.slice(-3)).slice(-8)
  const runs = slice.reduce((n, b) => n + b.runs, 0)
  const wickets = slice.filter((b) => b.wicket).length
  const title = hindi
    ? runs + ' रन, ' + wickets + ' विकेट'
    : runs + ' runs, ' + wickets + ' wicket' + (wickets === 1 ? '' : 's')
  function play() {
    if (playing) {
      voice.cancel()
      set(false)
      return
    }
    const speech = new SpeechSynthesisUtterance(
      [
        title,
        ...moments.map((b) => translated(b, hindi)),
        hindi ? '' : situation(slice.at(-1)),
      ].join('. '),
    )
    speech.lang = hindi ? 'hi-IN' : 'en-IN'
    speech.onend = speech.onerror = () => set(false)
    set(true)
    voice.speak(speech)
  }
  return (
    <Dialog title="Catch me up" close={close}>
      <p className="sub">
        {missed.length ? 'While you were away' : 'Recent play'} · {slice.length} deliveries
      </p>
      {recovery && (
        <details className="formula">
          <summary>Replay details</summary>
          <p>
            Last seen #{recovery.since} · Received #{recovery.first} to #{recovery.last}
          </p>
          <p>
            {recovery.count} recovered · {recovery.gaps} missing
            {recovery.count > slice.length ? ' · Showing the latest ' + slice.length : ''}
          </p>
        </details>
      )}
      <h2 lang={hindi ? 'hi' : 'en'}>{title}</h2>
      {moments.map((b) => (
        <div className="moment" key={b.seq}>
          <small>
            {b.team} {stamp(b)}
          </small>
          <Ball b={b} />
          <span lang={hindi ? 'hi' : 'en'}>{translated(b, hindi)}</span>
        </div>
      ))}
      {voice && (
        <button className="cta" onClick={play}>
          {playing ? (
            <>
              <Square />
              Stop audio
            </>
          ) : (
            <>
              <Volume2 />
              Listen to recap
            </>
          )}
        </button>
      )}
    </Dialog>
  )
}
