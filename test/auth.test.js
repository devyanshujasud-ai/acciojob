import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
test('signup cannot grant admin, login rotates tokens and logout revokes', async (t) => {
  const { api, user, admin } = await fixture(t)
  const fan = await api('auth/signup', user)
  assert.equal(fan.user.role, 'fan')
  assert.ok(!fan.user.hash)
  assert.equal((await api('auth/signup', user)).status, 409)
  assert.equal((await api('auth/login', { ...user, password: 'incorrect' })).status, 401)
  const again = await api('auth/login', user)
  assert.notEqual(again.token, fan.token)
  assert.equal((await api('matches/demo/simulate', {}, again.token)).status, 403)
  assert.equal((await api('matches/demo/simulate', {})).status, 401)
  const ops = await api('auth/login', admin)
  assert.equal((await api('matches/demo/simulate', {}, ops.token)).ball.type, 'ball')
  await api('auth/logout', {}, fan.token)
  assert.equal((await api('auth/me', undefined, fan.token)).status, 401)
})
