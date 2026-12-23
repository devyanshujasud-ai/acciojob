// Use only against a deployment you control. Bound clock offset on both sides of the test.
import { once } from 'node:events'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
const base = new URL(process.argv[2] || 'http://127.0.0.1:3000')
const path = '/api/matches/demo'
const publishing = new Map()
async function get(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) })
  assert.ok(response.ok)
  return response.json()
}
assert.deepEqual(await get('/api/health'), { status: 'ok' })
async function clockBounds() {
  const samples = []
  for (let i = 0; i < 5; i++) {
    const sent = Date.now()
    const { serverTime, lastPublish } = await get('/api/time')
    const received = Date.now()
    if (lastPublish) publishing.set(lastPublish.seq, lastPublish.elapsedMs)
    samples.push({ min: serverTime - received, max: serverTime - sent })
  }
  return {
    min: Math.max(...samples.map((s) => s.min)),
    max: Math.min(...samples.map((s) => s.max)),
  }
}
const before = await clockBounds()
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
  let acknowledge
  const ready = new Promise((resolve) => {
    acknowledge = resolve
  })
  socket.on('message', (data) => {
    const event = JSON.parse(data)
    if (event.type === 'caughtUp') acknowledge(event.seq)
    if (event.type === 'ball')
      received.push({ seq: event.seq, time: Date.now(), sent: event.timestamp })
  })
  return { socket, received, ready }
}
async function waitFor(all, n) {
  while (all.some((c) => c.received.length < n)) {
    timeout.throwIfAborted()
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}
try {
  const connectedAt = Date.now()
  endpoint.searchParams.set('markReplay', '1')
  const all = Array.from({ length: 50 }, () => listen(endpoint))
  await Promise.all(all.map((c) => once(c.socket, 'open', { signal: timeout })))
  // Start at a confirmed server cursor after all 50 have acknowledged their historical replay.
  await Promise.race([Promise.all(all.map((c) => c.ready)), once(timeout, 'abort')])
  timeout.throwIfAborted()
  const joinMs = Date.now() - connectedAt
  const boundary = (await get('/api/matches')).matches[0].seq
  await waitFor(all, boundary - since + 4)
  const times = []
  for (const { received } of all) {
    received.forEach((e, i) => assert.equal(e.seq, since + i + 1))
    for (const e of received.slice(boundary - since, boundary - since + 4))
      times.push(e.time - e.sent)
  }
  const cursor = boundary + 1
  all[0].socket.close()
  endpoint.searchParams.delete('markReplay')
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
  const after = await clockBounds()
  const lower = Math.max(before.min, after.min)
  const upper = Math.min(before.max, after.max)
  assert.ok(lower <= upper, 'Clock offset changed during measurement. Repeat with stable clocks.')
  const maxMs = Math.max(...times) + upper
  const intervals = all[0].received.slice(boundary - since, boundary - since + 4).map((b) => b.sent)
  console.log({
    clients: 50,
    joinMs,
    boundary,
    sampledPublishMs: Object.fromEntries(publishing),
    intervalsMs: intervals.slice(1).map((t, i) => t - intervals[i]),
    events: times.length,
    p95UpperMs: times.toSorted((a, b) => a - b)[189] + upper,
    overBudget: times.filter((t) => t + upper >= 1000).length,
    upperBoundMs: maxMs,
    clockOffsetRangeMs: [lower, upper],
    lastClientSpreadMs: Math.max(
      ...Array.from({ length: 4 }, (_, i) => {
        const arrivals = all.map((c) => c.received[boundary - since + i].time)
        return Math.max(...arrivals) - Math.min(...arrivals)
      }),
    ),
    replay: 'ordered',
    ai: start.match.ai,
  })
  assert.ok(
    Math.min(...times) + upper >= 0 && maxMs < 1000,
    'Could not establish an upper bound under one second',
  )
} finally {
  for (const socket of clients) socket.terminate()
}
