// Use only against a deployment you control. Compare receipt times on the same clock.
import { once } from 'node:events'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
const base = new URL(process.argv[2] || 'http://127.0.0.1:3000')
const path = '/api/matches/demo'
async function get(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) })
  assert.ok(response.ok)
  return response.json()
}
assert.deepEqual(await get('/api/health'), { status: 'ok' })
const start = await get(path)
const since = start.match.seq
const endpoint = new URL('/ws?matchId=demo&since=' + since, base)
endpoint.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:'
const timeout = AbortSignal.timeout(35000)
const clients = []
function listen(url) {
  const socket = new WebSocket(url)
  clients.push(socket)
  const received = []
  socket.on('message', (data) => {
    const event = JSON.parse(data)
    if (event.type === 'ball')
      received.push({ seq: event.seq, time: Date.now(), sent: event.timestamp })
  })
  return { socket, received }
}
async function waitFor(all, n) {
  while (all.some((c) => c.received.length < n)) {
    timeout.throwIfAborted()
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}
try {
  const all = Array.from({ length: 50 }, () => listen(endpoint))
  await Promise.all(all.map((c) => once(c.socket, 'open', { signal: timeout })))
  const boundary = Math.max(since, ...all.map((c) => c.received.at(-1)?.seq || 0))
  await waitFor(all, boundary - since + 4)
  const times = []
  for (const { received } of all) {
    received.forEach((e, i) => assert.equal(e.seq, since + i + 1))
    for (const e of received.slice(boundary - since, boundary - since + 4))
      times.push(e.time - e.sent)
  }
  const cursor = boundary + 1
  all[0].socket.close()
  endpoint.searchParams.set('since', String(cursor))
  const back = listen(endpoint)
  await waitFor([back], 3)
  assert.deepEqual(
    back.received.slice(0, 3).map((b) => b.seq),
    [cursor + 1, cursor + 2, cursor + 3],
  )
  const { balls } = await get(path + '/balls?since=' + cursor)
  assert.deepEqual(
    balls.slice(0, 3).map((b) => b.seq),
    [cursor + 1, cursor + 2, cursor + 3],
  )
  console.log({
    clients: 50,
    events: times.length,
    maxMs: Math.max(...times),
    replay: 'ordered',
    ai: start.match.ai,
  })
  assert.ok(
    Math.min(...times) >= 0 && Math.max(...times) < 1000,
    'Check server and client clock sync and network latency',
  )
} finally {
  for (const socket of clients) socket.terminate()
}
