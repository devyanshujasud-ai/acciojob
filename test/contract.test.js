import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
import { points } from '../shared/quiz.js'
const path = 'matches/demo/'
test('health, match listing and strict cursor semantics', async (t) => {
  const { api, tick } = await fixture(t)
  assert.deepEqual(await api('health'), { status: 'ok' })
  const match = (await api('matches')).matches[0]
  assert.equal(match.id, 'demo')
  const { balls } = await api(path + 'balls?since=' + (match.seq - 2))
  assert.deepEqual(
    balls.map((b) => b.seq),
    [match.seq - 1, match.seq],
  )
  assert.equal((await api('matches/unknown/balls')).status, 404)
  assert.equal((await api(path + 'balls?since=-1')).status, 400)
  assert.equal((await api('time')).lastPublish, null)
  const next = tick(true)
  const clock = await api('time')
  assert.equal(clock.lastPublish.seq, next.seq)
  assert.ok(clock.lastPublish.elapsedMs >= 0)
  assert.ok(clock.serverTime >= next.timestamp + clock.lastPublish.elapsedMs)
})
test('exactly one entry survives concurrent requests and is scored once', async (t) => {
  const { api, user, tick } = await fixture(t)
  const { token } = await api('auth/signup', user)
  const { nextOver } = (await api('matches')).matches[0]
  const entry = { ...nextOver, bucket: '6-10' }
  const enter = () => api(path + 'predictions', entry, token)
  const replies = await Promise.all([enter(), enter()])
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409])
  let b
  do {
    b = tick(true)
  } while (b.over < entry.over)
  assert.equal((await enter()).status, 409)
  while (!b.overEnd && !b.inningsEnd) b = tick(true)
  const { leaderboard } = await api(path + 'leaderboard')
  const history = (await api(path + 'predictions', undefined, token)).predictions
  assert.equal(leaderboard[0].points, points(entry.bucket, history[0].total))
  assert.equal(leaderboard[0].played, 1)
})
