import { createApp } from '../server/app.js'
import WebSocket from 'ws'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const app = await createApp({ DB_PATH: ':memory:' }, false)
app.server.listen(0, '127.0.0.1')
await once(app.server, 'listening')
const head = app.journal.latest().seq
const url = 'ws://127.0.0.1:' + app.server.address().port + '/ws?matchId=demo&since=' + head
const clients = Array.from({ length: 50 }, () => new WebSocket(url))
const times = []
try {
  const ready = Promise.all(clients.map((c) => once(c, 'open')))
  const seen = clients.map(() => [])
  clients.forEach((c, index) =>
    c.on('message', (raw) => {
      const event = JSON.parse(raw)
      if (event.type !== 'ball') return
      times.push(Date.now() - event.timestamp)
      seen[index].push(event.seq)
    }),
  )
  await ready
  for (let i = 0; i < 10; i++) {
    app.tick(true)
    await new Promise((resolve) => setTimeout(resolve, 120))
  }
  await new Promise((resolve) => setTimeout(resolve, 1000))
  for (const ids of seen)
    assert.deepEqual(
      ids,
      Array.from({ length: 10 }, (_, i) => head + i + 1),
    )
  times.sort((a, b) => a - b)
  console.log({
    clients: clients.length,
    deliveries: times.length,
    p95ms: times[474],
    maxMs: times.at(-1),
  })
  assert.ok(times.at(-1) < 1000)
} finally {
  await app.close()
}
