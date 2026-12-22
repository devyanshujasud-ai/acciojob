import test from 'node:test'
import assert from 'node:assert/strict'
import { deliver } from '../server/delivery.js'
import { opening } from '../server/simulator.js'
const play = (...events) => events.reduce((prev, event) => deliver(prev, event), null)

test('a wide or no ball adds one but cannot complete an over', () => {
  const last = play(1, 2, 0, 4, 0, 'Wd', 'Nb')
  assert.deepEqual(last.score, { runs: 9, wickets: 0, legalBalls: 5, overs: '0.5', runRate: 10.8 })
  assert.equal(last.overEnd, false)
  const free = deliver(last, 'W')
  assert.equal(free.wicket, false)
  assert.equal(free.score.overs, '1.0')
  assert.equal(deliver(free, 1).batter, 'T. Head')
})

test('ten wickets end an innings, a winning extra ends the chase', () => {
  const first = play(...Array(10).fill('W'))
  const win = deliver(first, 'Wd')
  assert.equal(win.matchEnd, true)
  const next = deliver(win, 2)
  assert.deepEqual([next.cycle, next.innings, next.seq, next.target], [2, 1, 12, null])
})
test('the opening has an unbroken sequence and a live chase', () => {
  const history = opening()
  assert.ok(history.every((b, i) => b.seq === i + 1))
  assert.equal(history.at(-1).innings, 2)
  assert.equal(history.at(-1).matchEnd, false)
})
