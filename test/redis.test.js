import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import WebSocket from 'ws'
import { fixture } from './fixture.js'
test(
  'two instances relay committed balls and chat',
  { skip: !process.env.TEST_REDIS_URL, timeout: 15000 },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'krikbuzz-two-'))
    const config = { DB_PATH: join(dir, 'test.sqlite'), REDIS_URL: process.env.TEST_REDIS_URL }
    const first = await fixture(t, config)
    const second = await fixture(t, config)
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    const { token } = await first.api('auth/signup', first.user)
    const ws = new WebSocket(second.url + first.journal.latest().seq)
    const received = []
    ws.on('message', (data) => received.push(JSON.parse(data)))
    await once(ws, 'open')
    const b = first.tick(true)
    await first.api('matches/demo/chat', { text: 'Good shot!' }, token)
    await new Promise((resolve) => setTimeout(resolve, 750))
    assert.deepEqual(
      received.filter((e) => e.type === 'ball').map((e) => e.seq),
      [b.seq],
    )
    assert.equal(received.find((e) => e.type === 'chat')?.text, 'Good shot!')
    assert.equal(second.journal.latest().seq, b.seq)
    ws.close()
  },
)
