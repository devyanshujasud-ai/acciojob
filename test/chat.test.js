import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
test('rejected abuse is never stored, message six is limited', async (t) => {
  const { api, user } = await fixture(t)
  const { token } = await api('auth/signup', user)
  const send = (text) => api('matches/demo/chat', { text }, token)
  assert.equal((await send('you are an idiot')).status, 422)
  assert.equal((await send('Stupid!')).status, 422)
  assert.equal((await send(' ')).status, 400)
  for (let i = 0; i < 5; i++) assert.equal((await send('Great shot!')).status, 200)
  assert.equal((await send('Another!')).status, 429)
  assert.equal((await api('matches/demo/chat')).chat.length, 5)
})
