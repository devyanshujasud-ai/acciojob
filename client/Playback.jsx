import { useState, useEffect, useRef } from 'react'
import {
  Rewind,
  SlidersHorizontal,
  Pause,
  ChevronLeft,
  ChevronRight,
  Radio,
  Volume2,
} from 'lucide-react'
import { Dialog } from './Account.jsx'
import { useReplayMute } from './Alerts.jsx'
import { line } from '../shared/commentary.js'
import { stamp } from '../shared/stats.js'
import { load, store } from './api.js'
import './playback.css'

export function translated(b, hindi) {
  if (!hindi) return line(b)
  if (b.wicket) return b.bowler + ' ने ' + b.batter + ' को आउट किया।'
  if (b.label === 'Wd') return 'वाइड गेंद। एक अतिरिक्त रन।'
  if (b.label === 'Nb') return 'नो बॉल। एक अतिरिक्त रन और अगली गेंद पर फ्री हिट।'
  if (!b.runs) return b.bowler + ' की गेंद पर कोई रन नहीं।'
  return (
    b.batter +
    ' ने ' +
    { 1: 'एक रन लिया।', 2: 'दो रन लिए।', 3: 'तीन रन लिए।', 4: 'चौका लगाया!', 6: 'छक्का लगाया!' }[
      b.runs
    ]
  )
}
export function usePreferences() {
  const [options, set] = useState(() => ({
    ...{ hindi: false, audio: 'off', lite: false },
    ...load('options', {}),
  }))
  function change(patch) {
    const next = { ...options, ...patch }
    set(next)
    store('options', { ...next, audio: 'off' })
    document.documentElement.classList.toggle('lite', next.lite)
  }
  useEffect(() => {
    document.documentElement.classList.toggle('lite', options.lite)
  }, [options.lite])
  return [options, change]
}

export function Announce({ ball, options, status, paused }) {
  const prev = useRef(ball?.seq)
  useEffect(() => {
    if (paused || options.audio === 'off') window.speechSynthesis?.cancel()
  }, [paused, options.audio])
  useEffect(() => {
    const voice = window.speechSynthesis
    const last = prev.current
    prev.current = ball?.seq
    if (!voice || !ball || paused || status !== 'Live' || options.audio === 'off') {
      return
    }
    if (
      last !== ball.seq - 1 ||
      (options.audio === 'highlights' && !ball.wicket && ball.batRuns < 4)
    )
      return
    const s = new SpeechSynthesisUtterance(translated(ball, options.hindi))
    s.lang = options.hindi ? 'hi-IN' : 'en-IN'
    voice.cancel()
    voice.speak(s)
  }, [ball?.seq, status, paused, options.audio, options.hindi])
  return null
}

export function Preferences({ options, change, close }) {
  return (
    <Dialog title="Match preferences" close={close}>
      <p className="sub">Choose how to follow this match on this device.</p>
      <div className="setting">
        <strong>Commentary and catch-up</strong>
        <div className="pills">
          {['English', 'हिन्दी'].map((name, i) => (
            <button
              key={name}
              lang={i ? 'hi' : 'en'}
              aria-pressed={options.hindi === !!i}
              onClick={() => change({ hindi: !!i })}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <strong>
          <Volume2 /> Live audio
        </strong>
        {'speechSynthesis' in window ? (
          <>
            <div className="pills">
              {Object.entries({
                off: 'Off',
                highlights: 'Boundaries & wickets',
                all: 'Every ball',
              }).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={options.audio === k}
                  onClick={() => change({ audio: k })}
                >
                  {v}
                </button>
              ))}
            </div>
            <small>Uses available system voices. Audio resets when you reload.</small>
          </>
        ) : (
          <small>This browser does not support speech playback.</small>
        )}
      </div>
      <label className="setting check">
        <input
          type="checkbox"
          checked={options.lite}
          onChange={(e) => change({ lite: e.target.checked })}
        />
        <span>
          <strong>Low data mode</strong>
          <small>
            Skip stadium artwork and use compact delivery updates. Saves your choice for the next
            visit.
          </small>
        </span>
      </label>
      <button className="cta" onClick={close}>
        Done
      </button>
    </Dialog>
  )
}

export function Timeline({ balls, session, setSession, options, settings }) {
  const mute = useReplayMute(Boolean(session))
  const position = session?.index ?? balls.length - 1
  const b = balls[position]
  function seek(i) {
    setSession({
      index: Math.max(0, Math.min(i, balls.length - 1)),
      cycle: b.cycle,
      snapshot: balls,
    })
  }
  if (!session)
    return (
      <div className="playback">
        <button onClick={() => seek(position - 6)}>
          <Rewind />
          Rewind
        </button>
        <button onClick={() => seek(position)}>
          <Pause />
          Pause live
        </button>
        <button className="options" onClick={settings}>
          <SlidersHorizontal />
          {options.hindi ? 'हिन्दी' : options.lite ? 'Low data' : 'Preferences'}
        </button>
      </div>
    )
  return (
    <section aria-label="Delivery replay" className="playback replay">
      <div className="row">
        <strong>
          {b.team} · {stamp(b)} <small>#{b.seq}</small>
        </strong>
        <button className="link" onClick={() => setSession(null)}>
          <Radio />
          Back to live
        </button>
      </div>
      <div className="scrub">
        <button
          className="icon"
          disabled={!position}
          onClick={() => seek(position - 1)}
          aria-label="Previous ball"
        >
          <ChevronLeft />
        </button>
        <input
          type="range"
          min="0"
          max={balls.length - 1}
          value={position}
          onChange={(e) => seek(+e.target.value)}
          aria-label="Choose delivery"
          aria-valuetext={b.team + ' ' + stamp(b) + ' ball ' + b.seq}
        />
        <button
          className="icon"
          disabled={position === balls.length - 1}
          onClick={() => seek(position + 1)}
          aria-label="Next ball"
        >
          <ChevronRight />
        </button>
      </div>
      <small>Live play continues. Chat, audio and newer scores stay hidden in replay.</small>
      {mute && <small role="status">{mute}</small>}
    </section>
  )
}
