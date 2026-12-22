import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { database } from '../server/database.js'
import { identity } from '../server/identity.js'
import { journal } from '../server/journal.js'
import { deliver } from '../server/delivery.js'
import { chat } from '../server/chat.js'
import { predictions } from '../server/predictions.js'
import { model } from '../server/model.js'
import { windowFor } from '../shared/quiz.js'

test('reopening a database preserves the cursor, sessions, chat and pending picks', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'krikbuzz-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'test.sqlite')
  const first = database(path)
  const users = await identity(first)
  const user = await users.create('demo@example.test', 'Fan', randomUUID())
  const { token } = users.session(user)
  await chat(first, model({})).post(user, 'Nice match')
  const ledger = journal(first)
  const ball = deliver(ledger.latest(), 4)
  ledger.insert(ball)
  predictions(first).enter(user.id, ball, { ...windowFor(ball), bucket: '11+' })
  first.close()
  const second = database(path)
  const active = await identity(second)
  assert.equal(journal(second).latest().seq, ball.seq)
  assert.equal(active.read(token).id, user.id)
  assert.equal(chat(second, model({})).history()[0].text, 'Nice match')
  assert.equal(predictions(second).history(user.id)[0].bucket, '11+')
  second.close()
})
