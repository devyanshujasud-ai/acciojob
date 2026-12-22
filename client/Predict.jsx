import { useState, useEffect } from 'react'
import { Target, Check, ArrowRight, Info } from 'lucide-react'
import { windowFor, buckets } from '../shared/quiz.js'
import { request, matchPath } from './api.js'
import { Dialog } from './Account.jsx'
const key = (p) => p && [p.cycle, p.innings, p.over].join('-')
export function Predict({ ball, user, login, board }) {
  const open = windowFor(ball)
  const id = key(open)
  const [selection, select] = useState(null)
  const [history, set] = useState([])
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [help, show] = useState(false)
  const entry = history.find((p) => key(p) === id)
  const receipt = history.find((p) => p.points != null)
  const bucket = entry?.bucket || (selection?.id === id ? selection.bucket : null)
  useEffect(() => {
    let active = true
    fail('')
    if (!user) {
      set([])
      return
    }
    request(matchPath + '/predictions')
      .then((r) => {
        if (active) set(r.predictions)
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [user, id, board])
  async function submit() {
    if (!user) {
      login()
      return
    }
    if (!bucket) {
      fail('Pick a run range first.')
      return
    }
    wait(true)
    try {
      const result = await request(matchPath + '/predictions', { ...open, bucket })
      set((h) => [result.prediction, ...h.filter((p) => key(p) !== id)])
      fail('')
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="panel pad predict" id="predict">
      <h2>
        <Target />
        Predict the over
        <button className="icon" aria-label="How predictions work" onClick={() => show(true)}>
          <Info />
        </button>
      </h2>
      {open ? (
        <>
          <p>
            How many runs in <strong>Over {open.over}</strong>?
          </p>
          <div className="choices">
            {buckets.map((b, i) => (
              <button
                key={b}
                disabled={!!entry || busy}
                aria-pressed={bucket === b}
                onClick={() => {
                  select({ bucket: b, id })
                  fail('')
                }}
              >
                {['0–5', '6–10', '11+'][i]}
                <small>runs</small>
              </button>
            ))}
          </div>
          <button className="cta" disabled={busy || !!entry} onClick={submit}>
            {busy ? (
              'Saving…'
            ) : entry ? (
              <>
                <Check />
                Prediction locked
              </>
            ) : (
              <>
                {' '}
                {user ? 'Lock prediction' : 'Sign in to predict'} <ArrowRight />
              </>
            )}
          </button>
        </>
      ) : (
        <p>Final over in progress. Picks reopen next match.</p>
      )}
      {error && <div role="alert">{error}</div>}
      {receipt && (
        <div className="receipt">
          Over {receipt.over} · {receipt.total} runs <strong>+{receipt.points} pts</strong>
        </div>
      )}
      {help && (
        <Dialog title="How to play" close={() => show(false)}>
          <p>
            Choose the total runs for the next over, including extras. Your pick locks when
            submitted. One pick per over, before its first delivery.
          </p>
          <p>
            Exact range earns 10 points. The adjacent range earns 3. If the match ends before your
            over begins, the pick is cancelled.
          </p>
          <p>Free play with simulated scores. Points have no cash value.</p>
        </Dialog>
      )}
    </section>
  )
}
