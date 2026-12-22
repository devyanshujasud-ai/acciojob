import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
test('public push identity is stable and private destinations are rejected', async (t) => {
  const { api } = await fixture(t)
  const key = await api('push/key')
  assert.equal(key.key.length, 87)
  assert.deepEqual(await api('push/key'), key)
  assert.equal((await api('push', { endpoint: 'https://localhost/private' })).status, 400)
  assert.equal((await api('push', { endpoint: 'https://fcm.googleapis.com/bad-keys' })).status, 400)
})
