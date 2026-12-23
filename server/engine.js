import { deliver } from './delivery.js'
import { outcome } from './simulator.js'
import { summary, commentary } from './editor.js'
import { line } from '../shared/commentary.js'
export function engine({ db, journal, quiz, publish, model, notify }) {
  async function recap(b) {
    const balls = journal.current(b.cycle).filter((x) => x.innings === b.innings)
    const event = await summary(model, balls)
    journal.saveSummary(event)
    publish(event)
  }
  async function after(ball) {
    if (ball.wicket) notify(ball)
    if (ball.inningsEnd) recap(ball).catch(() => console.warn('Recap unavailable'))
    if (!model.enabled) return
    const text = await commentary(model, ball)
    if (text === ball.commentary) return
    journal.annotate(ball.seq, text)
    publish({ type: 'commentary', seq: ball.seq, text })
  }
  let lastPublish = null
  function tick(force = false) {
    const ball = db.atomic(() => {
      const prev = journal.latest()
      if (!force && Date.now() - prev.timestamp < 2400) return
      const b = deliver(prev, outcome())
      b.commentary = line(b)
      journal.insert(b)
      if (b.overEnd || b.inningsEnd) quiz.settle(b)
      return b
    })
    if (!ball) return
    publish(ball)
    lastPublish = { seq: ball.seq, elapsedMs: Date.now() - ball.timestamp }
    if (ball.overEnd || ball.inningsEnd) publish({ type: 'leaderboard', leaderboard: quiz.board() })
    after(ball).catch(() => console.warn('Delivery enrichment unavailable'))
    return ball
  }
  return { tick, recap, publishTiming: () => lastPublish }
}
