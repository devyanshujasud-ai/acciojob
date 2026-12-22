import { useState, useEffect, useRef } from 'react'
import { Send } from 'lucide-react'
import { matchPath, request } from './api.js'
export function Chat({ chat, user, login }) {
  const [text, set] = useState('')
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const log = useRef(null)
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [chat])
  async function send(e) {
    e.preventDefault()
    wait(true)
    try {
      await request(matchPath + '/chat', { text })
      set('')
      fail('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="pad">
      <div className="log" role="log" ref={log}>
        {!chat.length && <p className="empty">The stands are quiet. Start the discussion.</p>}
        {chat.map((c) => (
          <div className="message" key={c.id}>
            <strong>
              {c.name}
              {c.user === user?.id ? ' (you)' : ''}
            </strong>{' '}
            <small>
              {new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </small>
            <div>{c.text}</div>
          </div>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {user ? (
        <form onSubmit={send} className="entry">
          <input
            aria-label="Chat message"
            required
            maxLength={300}
            value={text}
            placeholder="Send a message…"
            onChange={(e) => set(e.target.value)}
          />
          <button className="cta" disabled={busy} aria-label="Send message">
            <Send />
          </button>
        </form>
      ) : (
        <button className="cta" onClick={login}>
          Sign in to chat
        </button>
      )}
      <small>Respect other fans. Messages are moderated.</small>
    </div>
  )
}
