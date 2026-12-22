import { WebSocketServer, WebSocket } from 'ws'
import { cursor } from './validation.js'
export function hub(server, db, journal) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  const page = (dbQuery) =>
    db.all('SELECT seq,body FROM balls WHERE seq>? ORDER BY seq LIMIT 128', dbQuery)
  function drain(ws) {
    if (ws.readyState !== WebSocket.OPEN) return
    ws.replaying = true
    if (ws.bufferedAmount > 512 * 1024) return setTimeout(() => drain(ws), 30).unref()
    const rows = page(ws.seq)
    for (const row of rows) {
      ws.send(row.body)
      ws.seq = row.seq
    }
    if (rows.length === 128) return setImmediate(() => drain(ws))
    ws.replaying = false
    if (ws.markReplay) {
      ws.send(JSON.stringify({ type: 'caughtUp', seq: ws.seq }))
      ws.markReplay = false
    }
  }
  server.on('upgrade', (req, socket, head) => {
    let since, markReplay
    try {
      const url = new URL(req.url, 'http://localhost')
      if (url.pathname !== '/ws' || url.searchParams.get('matchId') !== 'demo') throw Error()
      since = cursor(url.searchParams.get('since') ?? '0')
      markReplay = url.searchParams.get('markReplay') === '1'
      if (since > journal.latest().seq) throw Error()
    } catch {
      return socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.seq = since
      ws.markReplay = markReplay
      ws.alive = true
      ws.on('error', () => ws.terminate())
      ws.on('pong', () => {
        ws.alive = true
      })
      drain(ws)
    })
  })
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
  }, 20000)
  // A Redis gap cannot permanently hide a committed delivery.
  const recovery = setInterval(() => {
    if (!wss.clients.size) return
    const head = journal.latest().seq
    for (const ws of wss.clients) if (!ws.replaying && ws.seq < head) drain(ws)
  }, 500)
  function send(event) {
    const data = JSON.stringify(event)
    for (const ws of wss.clients) {
      if (ws.replaying || ws.readyState !== WebSocket.OPEN) continue
      if (ws.bufferedAmount > 1024 * 1024) {
        ws.terminate()
        continue
      }
      if (event.type === 'ball') {
        if (event.seq <= ws.seq) continue
        if (event.seq !== ws.seq + 1) {
          drain(ws)
          continue
        }
        ws.seq = event.seq
      }
      ws.send(data)
    }
  }
  return {
    send,
    close() {
      clearInterval(heartbeat)
      clearInterval(recovery)
      for (const ws of wss.clients) ws.terminate()
      wss.close()
    },
  }
}
