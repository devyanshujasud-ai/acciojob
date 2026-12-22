import test from 'node:test'
import assert from 'node:assert/strict'
import { windowFor, points, buckets } from '../shared/quiz.js'
test('inclusive buckets and neighbouring awards', () => {
  assert.deepEqual(
    [0, 5, 6, 10, 11, 30].map((n) => points(buckets[0], n)),
    [10, 10, 3, 3, 0, 0],
  )
  assert.deepEqual(
    buckets.map((b) => points(b, 11)),
    [0, 3, 10],
  )
})
test('a started over is locked, including after a wide', () => {
  const ball = { cycle: 2, innings: 1, over: 4, legal: false }
  assert.equal(windowFor(ball).over, 5)
  assert.deepEqual(windowFor({ ...ball, over: 20 }), { cycle: 2, innings: 2, over: 1 })
  assert.equal(windowFor({ ...ball, over: 20, innings: 2 }), null)
})
