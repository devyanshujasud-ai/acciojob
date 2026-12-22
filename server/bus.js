import { createClient } from 'redis'
import { randomUUID } from 'node:crypto'
const channel = 'krikbuzz:demo:v1'
export async function bus(url, receive) {
  if (!url) return { publish: receive, close: () => {} }
  const origin = randomUUID()
  const pub = createClient({ url, disableOfflineQueue: true })
  const sub = pub.duplicate()
  for (const client of [pub, sub])
    client.on('error', () => console.warn('Redis unavailable. Ball recovery is active.'))
  await Promise.all([pub.connect(), sub.connect()])
  await sub.subscribe(channel, (message) => {
    const packet = JSON.parse(message)
    if (packet.origin !== origin) receive(packet.event)
  })
  return {
    publish(event) {
      receive(event)
      pub.publish(channel, JSON.stringify({ origin, event })).catch(() => {})
    },
    close() {
      pub.destroy()
      sub.destroy()
    },
  }
}
