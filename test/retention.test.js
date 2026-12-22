import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
test('large HTTP replays preserve boundaries across matches', async (t) => {
  const { api, tick } = await fixture(t)
  let head
  for (let i = 0; i < 410; i++) head = tick(true)
  const { balls } = await api('matches/demo/balls?since=7')
  assert.equal(balls.length, head.seq - 7)
  assert.ok(balls.every((b, i) => b.seq === i + 8))
  assert.ok(balls.at(-1).cycle > 1)
  assert.ok(balls.slice(-410).every((b) => b.commentary))
})
