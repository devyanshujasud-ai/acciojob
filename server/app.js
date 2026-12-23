import { createServer } from 'node:http'
import express from 'express'
import { database } from './database.js'
import { identity } from './identity.js'
import { auth } from './auth.js'
import { model as createModel } from './model.js'
import { embedded } from './embedded.js'
import { predictions } from './predictions.js'
import { journal as createJournal } from './journal.js'
import { chat as createChat } from './chat.js'
import { hub } from './hub.js'
import { bus } from './bus.js'
import { engine } from './engine.js'
import { routes } from './routes.js'
import { push } from './push.js'

export async function createApp(env = {}, auto = true) {
  const db = database(env.DB_PATH || 'data/live.sqlite')
  const app = express()
  const server = createServer(app)
  app.disable('x-powered-by')
  if (env.TRUST_PROXY === '1') app.set('trust proxy', 1)
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    )
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '8kb' }))
  const users = await identity(db, { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
  const journal = createJournal(db)
  const sockets = hub(server, journal)
  const events = await bus(env.REDIS_URL, sockets.send)
  const model = env.GGUF_PATH ? embedded(env) : createModel(env)
  const context = {
    app,
    db,
    journal,
    quiz: predictions(db),
    chat: createChat(db, model),
    publish: events.publish,
    model,
    notify: push(app, db, env),
    ...auth(app, users),
  }
  const { tick, recap, publishTiming } = engine(context)
  routes({ ...context, tick, publishTiming })
  app.use(express.static('dist'))
  app.use((req, res) => res.status(404).json({ error: 'Not found.' }))
  app.use((err, req, res, next) => {
    const status = err.status || 500
    if (res.headersSent) return next(err)
    if (status >= 500) console.error(err.code || err.name)
    res.status(status).json({
      error:
        status >= 500
          ? 'Temporary server error.'
          : err.type
            ? 'Invalid request body.'
            : err.message,
    })
  })
  const timer = auto && setInterval(() => tick(), 250)
  const summaries = journal.summaries(journal.latest().cycle)
  for (const b of journal.current())
    if (b.inningsEnd && !summaries.some((s) => s.innings === b.innings))
      recap(b).catch(() => console.warn('Could not restore recap'))
  return {
    server,
    tick,
    journal,
    close: async () => {
      clearInterval(timer)
      model.close?.()
      sockets.close()
      events.close()
      await new Promise((resolve) => server.close(resolve))
      db.close()
    },
  }
}
