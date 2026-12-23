import test from 'node:test'
import assert from 'node:assert/strict'
import { opening } from '../server/simulator.js'
import { deliver } from '../server/delivery.js'
import { explain, refusal } from '../server/questions.js'
import { fixture } from './fixture.js'
const history = opening()
const ask = (text, balls = history, id = null) => explain({ choose: async () => id }, balls, text)
test('alternate phrasing distinguishes chase, rate, remaining and lost wickets', async () => {
  for (const q of [
    'How many runs are needed?',
    'How many runs does India need to win?',
    'Runs required?',
  ])
    assert.match((await ask(q)).answer, /104 runs from 82 balls/)
  for (const q of ['What is the required run rate?', 'RRR', 'Run rate needed'])
    assert.match((await ask(q)).answer, /7.61/)
  assert.match((await ask('Wickets left?')).answer, /10 wickets in hand/)
  assert.match((await ask('How many wickets are left?')).answer, /10 wickets in hand/)
  assert.match((await ask('Wickets lost?')).answer, /lost 0/)
  assert.match((await ask('How many balls remain?')).answer, /82 legal balls/)
  assert.match((await ask('Who is batting?')).answer, /on strike/)
  assert.match((await ask('Current partnership?')).answer, /78 runs/)
})
test('model selection cannot change the metric or generate numbers', async () => {
  const result = await ask('Top scorer?', history, 'top')
  assert.equal(result.source, 'model')
  assert.equal(
    result.evidence.deliveries.reduce((n, x) => n + x.batRuns, 0),
    42,
  )
  assert.equal((await ask('Top scorer?', history, 'wickets')).source, 'stats')
  assert.equal((await ask('Who will win?', history, 'score')).answer, refusal)
  assert.equal((await ask('First innings score?', history)).evidence.team, 'AUS')
})
test('no division by zero before the target or after a chase', async () => {
  const first = history.slice(0, 2)
  assert.match((await ask('Required run rate?', first)).answer, /no target/)
  const balls = []
  for (const outcome of [...Array(10).fill('W'), 1]) balls.push(deliver(balls.at(-1), outcome))
  assert.match((await ask('Required run rate?', balls)).answer, /India win/)
  assert.equal((await ask('Who is on strike?', balls)).answer, refusal)
})
test('HTTP answers include a stable support set pinned to the last recorded delivery', async (t) => {
  const { api, tick } = await fixture(t)
  const reply = await api('matches/demo/ask', { question: 'What is the top scorer?' })
  tick(true)
  assert.equal(reply.status, 200)
  assert.equal(reply.evidence.through, reply.seq)
  assert.ok(reply.evidence.deliveries.every((d) => d.seq <= reply.seq))
})
