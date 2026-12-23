import { useState, useEffect, useRef } from 'react'
import { Mic, Send, Sparkles, BookOpen, ListChecks } from 'lucide-react'
import { matchPath, request } from './api.js'
import { Dialog } from './Account.jsx'
import { Ball } from './Score.jsx'
import { stamp } from '../shared/stats.js'
import './ask.css'

const terms = [
  [
    'Run rate',
    'Runs per six legal balls. A score of 48 after 36 legal balls means 48 × 6 ÷ 36 = 8.00 runs per over.',
  ],
  [
    'Required rate',
    'Runs still needed × 6 ÷ legal balls remaining. A chase of 20 from 12 balls needs 10 runs per over.',
  ],
  [
    'Strike rate',
    'Runs off the bat per 100 balls faced. A batter with 30 off 20 has a strike rate of 150.',
  ],
  [
    'Economy',
    'Runs a bowler concedes per six legal balls. Conceding 24 in four overs gives an economy of 6.00.',
  ],
  [
    'Wides and no-balls',
    'In this demo, each adds a run and requires another delivery. Only a legal delivery advances the over.',
  ],
  [
    'Free hit',
    'After a no-ball, the batter is protected against most dismissals on the next legal delivery.',
  ],
  [
    'Powerplay',
    'The first six overs of a standard full-length T20 have tighter fielding restrictions. This simulator does not model field positions.',
  ],
]
function Proof({ result, close }) {
  const { team, cycle, through, formula, deliveries } = result.evidence
  return (
    <Dialog title="Supporting deliveries" close={close}>
      <p className="sub">
        Match {cycle} · {team} · Through ball #{through}
      </p>
      <strong>{result.answer}</strong>
      <div className="formula">{formula}</div>
      {!deliveries.length && <p>No matching deliveries at this point.</p>}
      <ol className="proof">
        {deliveries.map((b) => (
          <li key={b.seq}>
            <small>
              #{b.seq}
              <br />
              {stamp(b)}
            </small>
            <Ball b={b} />
            <span>
              {b.bowler} to {b.batter}
            </span>
            <strong>+{b.runs}</strong>
          </li>
        ))}
      </ol>
      <button className="cta" onClick={close}>
        Back to live
      </button>
    </Dialog>
  )
}

export function Ask({ ai, cycle }) {
  const [text, set] = useState('')
  const [result, show] = useState(null)
  const [busy, wait] = useState(false)
  const [listening, listen] = useState(false)
  const [proof, open] = useState(false)
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const recognition = useRef(null)
  useEffect(() => () => recognition.current?.abort(), [])
  async function ask(question) {
    if (!question.trim() || busy) return
    set(question)
    wait(true)
    show(null)
    try {
      show(await request(matchPath + '/ask', { question }))
    } catch (e) {
      show({ answer: e.message })
    } finally {
      wait(false)
    }
  }
  function speak() {
    if (listening) {
      recognition.current?.stop()
      return
    }
    const r = (recognition.current = new Speech())
    r.lang = 'en-IN'
    r.onresult = (e) => ask(e.results[0][0].transcript)
    r.onerror = () => {
      listen(false)
      show({ answer: 'Could not hear you. Check microphone access or type a question.' })
    }
    r.onend = () => listen(false)
    listen(true)
    try {
      r.start()
    } catch {
      r.onerror()
    }
  }
  return (
    <section className="pad ask">
      <h2>
        <Sparkles />
        Ask the match
      </h2>
      <p className="sub">
        Match {cycle} ·{' '}
        {ai === 'stats' ? 'Verified scorecard facts' : 'AI-assisted with scorecard checks'}
      </p>
      <div className="pills">
        {[
          'Who is the top scorer?',
          'What’s the run rate?',
          'How many sixes?',
          'What is the target?',
          'Who is batting?',
          'Required run rate?',
        ].map((q) => (
          <button key={q} disabled={busy || listening} onClick={() => ask(q)}>
            {q}
          </button>
        ))}
      </div>
      <div className="response">
        <div role="status">{busy ? 'Checking the scorecard…' : result?.answer}</div>
        {result?.evidence && (
          <div className="row">
            <small>
              {result.source === 'model' ? 'AI-assisted' : 'Calculated'} · #{result.seq}
            </small>
            <button className="link" onClick={() => open(true)}>
              <ListChecks />
              Show the balls
            </button>
          </div>
        )}
      </div>
      <form
        className="entry"
        onSubmit={(e) => {
          e.preventDefault()
          ask(text)
        }}
      >
        <input
          required
          aria-label="Match question"
          value={text}
          placeholder="Ask about this match…"
          onChange={(e) => set(e.target.value)}
          maxLength={300}
        />
        {Speech && (
          <button
            type="button"
            className="icon"
            disabled={busy}
            aria-label="Ask by voice"
            aria-pressed={listening}
            onClick={speak}
          >
            <Mic />
          </button>
        )}
        <button className="cta" disabled={busy || listening || !text.trim()} aria-label="Ask">
          <Send />
        </button>
      </form>
      <small>
        {listening
          ? 'Listening…'
          : Speech
            ? 'Tap the mic for voice input. Your browser may process audio remotely.'
            : 'Voice input is unavailable in this browser.'}
      </small>
      <details className="tutor">
        <summary>
          <BookOpen />
          Cricket guide
        </summary>
        {terms.map(([term, definition]) => (
          <details key={term}>
            <summary>{term}</summary>
            <p>{definition}</p>
          </details>
        ))}
      </details>
      {proof && result?.evidence && <Proof result={result} close={() => open(false)} />}
    </section>
  )
}
