import { generateVAPIDKeys, sendNotification } from 'web-push'
import { check, limit } from './validation.js'
import { line } from '../shared/commentary.js'
export function recipients(db, now = Date.now()) {
  return db.all(
    'SELECT * FROM subscriptions s WHERE NOT EXISTS (SELECT 1 FROM push_pause p WHERE p.endpoint=s.endpoint AND p.expiry>?)',
    now,
  )
}
export function push(app, db, env) {
  db.run(`CREATE TABLE IF NOT EXISTS push_pause(
    endpoint TEXT REFERENCES subscriptions ON DELETE CASCADE,
    session TEXT, expiry INTEGER, PRIMARY KEY(endpoint,session))`)
  db.run('CREATE TABLE IF NOT EXISTS vapid(id INTEGER PRIMARY KEY, body TEXT)')
  let keys
  if (env.VAPID_PUBLIC && env.VAPID_PRIVATE)
    keys = { publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE }
  else {
    db.run('INSERT OR IGNORE INTO vapid VALUES(1,?)', JSON.stringify(generateVAPIDKeys()))
    keys = JSON.parse(db.one('SELECT body FROM vapid WHERE id=1').body)
  }
  const throttle = limit(10, 60000)
  const pauseLimit = limit(60, 60000)
  const remove = (endpoint) => db.run('DELETE FROM subscriptions WHERE endpoint=?', endpoint)
  app.get('/api/push/key', (_, res) => res.json({ key: keys.publicKey }))
  app.post('/api/push', (req, res) => {
    throttle(req.ip)
    const { endpoint, keys: client } = req.body || {}
    check(
      typeof endpoint === 'string' && endpoint.length <= 2048 && URL.canParse(endpoint),
      400,
      'Invalid push URL.',
    )
    const url = new URL(endpoint)
    const allowed =
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/
    check(
      url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        !url.port &&
        allowed.test(url.hostname),
      400,
      'Unsupported push service.',
    )
    check(
      /^[\w-]{87}$/.test(client?.p256dh) && /^[\w-]{22}$/.test(client?.auth),
      400,
      'Invalid push keys.',
    )
    db.run(
      'INSERT OR REPLACE INTO subscriptions VALUES(?,?)',
      endpoint,
      JSON.stringify({ endpoint, keys: client }),
    )
    res.sendStatus(204)
  })
  app.delete('/api/push', (req, res) => {
    remove(String(req.body?.endpoint))
    res.sendStatus(204)
  })
  // A separate short lease per tab avoids one tab unmuting another tab's replay.
  app.post('/api/push/quiet', (req, res) => {
    pauseLimit(req.ip)
    const { endpoint, auth, session, paused } = req.body || {}
    check(
      typeof endpoint === 'string' &&
        typeof session === 'string' &&
        /^[a-f0-9-]{36}$/.test(session) &&
        typeof paused === 'boolean',
      400,
      'Invalid replay.',
    )
    const row = db.one('SELECT body FROM subscriptions WHERE endpoint=?', endpoint)
    check(row && JSON.parse(row.body).keys.auth === auth, 403, 'Unknown subscription.')
    const now = Date.now()
    db.run('DELETE FROM push_pause WHERE expiry<=?', now)
    if (paused)
      db.run('INSERT OR REPLACE INTO push_pause VALUES (?,?,?)', endpoint, session, now + 90000)
    else db.run('DELETE FROM push_pause WHERE endpoint=? AND session=?', endpoint, session)
    res.sendStatus(204)
  })
  return (ball) => {
    const payload = JSON.stringify({
      title: 'Wicket! ' + ball.team + ' ' + ball.score.runs + '/' + ball.score.wickets,
      body: line(ball),
    })
    for (const { endpoint, body } of recipients(db)) {
      Promise.resolve()
        .then(() =>
          sendNotification(JSON.parse(body), payload, {
            TTL: 60,
            vapidDetails: { ...keys, subject: env.VAPID_SUBJECT || 'mailto:admin@example.org' },
          }),
        )
        .catch((e) => {
          if ([404, 410].includes(e.statusCode)) remove(endpoint)
        })
    }
  }
}
