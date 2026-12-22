import { randomUUID } from 'node:crypto'
import { createApp } from '../server/app.js'
export async function fixture(t, options = {}) {
  const admin = { email: 'ops@example.test', password: randomUUID() }
  const user = { email: 'fan@example.test', name: 'Adi', password: randomUUID(), role: 'admin' }
  const app = await createApp(
    { DB_PATH: ':memory:', ADMIN_EMAIL: admin.email, ADMIN_PASSWORD: admin.password, ...options },
    false,
  )
  await new Promise((done) => app.server.listen(0, '127.0.0.1', done))
  t.after(() => app.close())
  const base = 'http://127.0.0.1:' + app.server.address().port
  async function api(path, body, token) {
    const response = await fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    })
    return { status: response.status, ...(response.status === 204 ? {} : await response.json()) }
  }
  return { ...app, api, user, admin, url: base.replace('http', 'ws') + '/ws?matchId=demo&since=' }
}
