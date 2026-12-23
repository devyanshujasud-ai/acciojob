import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'
import { randomUUID } from 'node:crypto'
import { database } from '../server/database.js'
import { push, recipients } from '../server/push.js'
test('public push identity is stable and private destinations are rejected', async (t) => {
  const { api } = await fixture(t)
  const key = await api('push/key')
  assert.equal(key.key.length, 87)
  assert.deepEqual(await api('push/key'), key)
  assert.equal((await api('push', { endpoint: 'https://localhost/private' })).status, 400)
  assert.equal((await api('push', { endpoint: 'https://fcm.googleapis.com/bad-keys' })).status, 400)
})
test('replay mute requires the subscription secret and a valid tab ID', async (t) => {
  const { api } = await fixture(t)
  const endpoint = 'https://fcm.googleapis.com/fcm/send/mock'
  const keys = { p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) }
  const body = { endpoint, auth: keys.auth, session: randomUUID(), paused: true }
  assert.equal((await api('push', { endpoint, keys })).status, 204)
  assert.equal((await api('push/quiet', { ...body, auth: 'wrong' })).status, 403)
  assert.equal((await api('push/quiet', { ...body, session: 12 })).status, 400)
  assert.equal((await api('push/quiet', body)).status, 204)
  assert.equal((await api('push/quiet', { ...body, paused: false })).status, 204)
})
test('one active tab keeps a device quiet until the final lease ends or expires', (t) => {
  const db = database(':memory:')
  t.after(() => db.close())
  push({ get() {}, post() {}, delete() {} }, db, {})
  db.run("INSERT INTO subscriptions VALUES ('one', '{}'), ('two','{}')")
  db.run("INSERT INTO push_pause VALUES ('one','first',10), ('one','second',20)")
  assert.deepEqual(
    recipients(db, 0).map((r) => r.endpoint),
    ['two'],
  )
  db.run("DELETE FROM push_pause WHERE session='first'")
  assert.equal(recipients(db, 12).length, 1)
  assert.equal(recipients(db, 20).length, 2)
  db.run("DELETE FROM subscriptions WHERE endpoint='one'")
  assert.equal(db.all('SELECT * FROM push_pause').length, 0)
})
