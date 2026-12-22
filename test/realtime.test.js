import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { fixture } from './fixture.js'
test('replay crosses a page and rejoins live events exactly once', { timeout: 7000 }, async (t) => {
  const { url, journal, tick } = await fixture(t)
  const last = journal.latest().seq
  const socket = new WebSocket(url + '0')
  const seq = []
  await new Promise((resolve, reject) => {
    socket.on('error', reject)
    socket.on('message', (data) => {
      const msg = JSON.parse(data)
      if (msg.type !== 'ball') return
      seq.push(msg.seq)
      if (seq.length === 1) {
        tick(true)
        tick(true)
      }
      if (msg.seq === last + 2) resolve()
    })
  })
  assert.deepEqual(
    seq,
    Array.from({ length: last + 2 }, (_, i) => i + 1),
  )
  socket.close()
  tick(true)
  const resumed = new WebSocket(url + seq.at(-1))
  const first = await new Promise((resolve) =>
    resumed.once('message', (d) => resolve(JSON.parse(d))),
  )
  assert.equal(first.seq, last + 3)
  resumed.close()
})
