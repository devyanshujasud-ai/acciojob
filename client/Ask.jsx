import { useState, useEffect, useRef } from 'react'
import { Mic, Send, Sparkles } from 'lucide-react'
import { matchPath, request } from './api.js'
export function Ask({ ai, cycle }) {
  const [text, set] = useState('')
  const [answer, show] = useState('')
  const [busy, wait] = useState(false)
  const [listening, listen] = useState(false)
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const recognition = useRef(null)
  useEffect(() => () => recognition.current?.abort(), [])
  async function ask(question) {
    set(question)
    wait(true)
    try {
      show((await request(matchPath + '/ask', { question })).answer)
    } catch (e) {
      show(e.message)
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
    r.onerror = () => show('Could not hear you. Check microphone access or type a question.')
    r.onend = () => listen(false)
    listen(true)
    r.start()
  }
  return (
    <section className="pad ask">
      <h2>
        <Sparkles />
        Ask the match
      </h2>
      <p className="sub">
        Answers use recorded deliveries in match {cycle}.{' '}
        {ai === 'stats' ? 'Stats mode is active.' : 'AI-assisted mode is configured.'}
      </p>
      <div className="pills">
        {[
          'Who is the top scorer?',
          'What’s the run rate?',
          'How many sixes?',
          'What is the target?',
        ].map((q) => (
          <button key={q} disabled={busy} onClick={() => ask(q)}>
            {q}
          </button>
        ))}
      </div>
      <p role="status">{busy ? 'Checking the scorecard…' : answer}</p>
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
            aria-label="Ask by voice"
            aria-pressed={listening}
            onClick={speak}
          >
            <Mic />
          </button>
        )}
        <button className="cta" disabled={busy} aria-label="Ask">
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
    </section>
  )
}
