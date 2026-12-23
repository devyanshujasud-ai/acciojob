import { fixture } from '../shared/fixture.js'
import { compact } from '../shared/codec.js'
import { windowFor } from '../shared/quiz.js'
import { explain } from './questions.js'
import { clean, check, cursor, limit } from './validation.js'
export function routes({
  app,
  db,
  journal,
  quiz,
  chat,
  publish,
  model,
  fan,
  admin,
  tick,
  publishTiming,
}) {
  function state() {
    const last = journal.latest()
    return {
      ...fixture,
      live: true,
      simulated: true,
      cycle: last.cycle,
      innings: last.innings,
      score: last.score,
      seq: last.seq,
      lastBall: last,
      nextOver: windowFor(last),
      ai: model.enabled ? model.kind || 'model configured' : 'stats',
    }
  }
  app.get('/api/health', (_, res) => res.json({ status: 'ok' }))
  app.get('/api/time', (_, res) =>
    res.json({ serverTime: Date.now(), lastPublish: publishTiming() }),
  )
  app.get('/api/matches', (_, res) => res.json({ matches: [state()] }))
  const prefix = '/api/matches/:id'
  app.param('id', (req, res, next, id) => {
    check(id === fixture.id, 404, 'Match not found.')
    next()
  })
  app.get(prefix, (req, res) => {
    const match = state()
    const current = journal.current(match.cycle)
    res.json({
      match,
      balls: req.query.lite === '1' ? current.map(compact) : current,
      summaries: [...journal.summaries(match.cycle - 1), ...journal.summaries(match.cycle)],
      leaderboard: quiz.board(),
      chat: chat.history(),
    })
  })
  app.get(prefix + '/balls', async (req, res) => {
    const since = cursor(req.query.since)
    const head = journal.latest().seq
    let cursorSeq = since
    res.type('json').write('{"balls":[')
    // Bound each read, honour socket backpressure, and keep a stable high-water mark.
    while (cursorSeq < head && !res.destroyed) {
      const rows = journal.page(cursorSeq, 256, head)
      if (!rows.length) break
      const chunk = (cursorSeq === since ? '' : ',') + rows.map((r) => JSON.stringify(r)).join(',')
      cursorSeq = rows.at(-1).seq
      if (!res.write(chunk))
        await new Promise((resolve) => {
          const ready = () => {
            res.off('close', ready)
            res.off('drain', ready)
            resolve()
          }
          res.once('drain', ready)
          res.once('close', ready)
        })
      await new Promise((resolve) => setImmediate(resolve))
    }
    if (!res.destroyed) res.end(']}')
  })
  app.get(prefix + '/leaderboard', (_, res) => res.json({ leaderboard: quiz.board() }))
  app.get(prefix + '/predictions', fan, (req, res) =>
    res.json({ predictions: quiz.history(req.user.id) }),
  )
  app.post(prefix + '/predictions', fan, (req, res) => {
    const prediction = db.atomic(() => quiz.enter(req.user.id, journal.latest(), req.body || {}))
    res.json({ prediction })
    publish({ type: 'leaderboard', leaderboard: quiz.board() })
  })
  app.get(prefix + '/chat', (_, res) => res.json({ chat: chat.history() }))
  app.post(prefix + '/chat', fan, async (req, res) => {
    const message = await chat.post(req.user, req.body?.text)
    publish(message)
    res.json({ message })
  })
  const askLimit = limit(20, 60000)
  app.post(prefix + '/ask', async (req, res) => {
    askLimit(req.ip)
    const question = clean(req.body?.question)
    const balls = journal.current()
    res.json(await explain(model, balls, question))
  })
  app.post(prefix + '/simulate', fan, admin, (_, res) => res.json({ ball: tick(true) }))
}
