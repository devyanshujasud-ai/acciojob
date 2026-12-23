import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode } from '../server/codec.js'
import { deliver } from '../server/delivery.js'
import { opening } from '../server/simulator.js'
import { line } from '../shared/commentary.js'
test('compact storage and historical JSON preserve every published field', () => {
  const balls = opening()
  for (const outcome of ['Wd', 'Nb', 'W', 0, 4, 6, ...Array(10).fill('W')])
    balls.push(deliver(balls.at(-1), outcome))
  let old = 0,
    compact = 0
  for (const b of balls) {
    const event = { ...b, commentary: line(b) }
    const body = encode(event)
    const json = JSON.stringify(event)
    const { seq, cycle } = b
    assert.deepEqual(decode({ seq, cycle, body }), event)
    assert.deepEqual(decode({ seq, cycle, body: json }), event)
    old += Buffer.byteLength(json)
    compact += Buffer.byteLength(body)
  }
  console.log({ old, compact })
  assert.ok(compact < old * 0.42)
})
