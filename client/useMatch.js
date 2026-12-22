import { useState, useEffect } from 'react'
import { request, load, store, matchPath } from './api.js'

export function useMatch() {
  const [data, setData] = useState(() => load('score'))
  const [status, setStatus] = useState('Connecting')
  const [retry, setRetry] = useState(0)
  const [missed, setMissed] = useState([])
  useEffect(() => {
    let stopped = false,
      ws,
      timer,
      delay = 500,
      cursor = 0,
      reconnecting = false
    function schedule() {
      if (stopped) return
      setStatus(navigator.onLine ? 'Reconnecting' : 'Offline')
      clearTimeout(timer)
      timer = setTimeout(() => (cursor ? connect() : start()), delay)
      delay = Math.min(8000, delay * 1.6)
    }
    function accept(event) {
      if (event.type === 'caughtUp') {
        reconnecting = false
        setStatus('Live')
      }
      if (event.type === 'ball') {
        if (event.seq <= cursor) return
        if (event.seq !== cursor + 1) {
          ws.close()
          return
        }
        cursor = event.seq
        if (reconnecting) setMissed((old) => [...old.slice(-249), event])
        setData((d) =>
          d.balls.at(-1).cycle !== event.cycle
            ? {
                ...d,
                balls: [event],
                summaries: d.summaries.filter((s) => s.cycle === event.cycle - 1),
              }
            : { ...d, balls: [...d.balls, event] },
        )
      }
      if (event.type === 'commentary')
        setData((d) => ({
          ...d,
          balls: d.balls.map((b) => (b.seq === event.seq ? { ...b, commentary: event.text } : b)),
        }))
      if (event.type === 'summary')
        setData((d) =>
          event.cycle >= d.balls.at(-1).cycle - 1
            ? {
                ...d,
                summaries: [
                  ...d.summaries.filter(
                    (s) => s.innings !== event.innings || s.cycle !== event.cycle,
                  ),
                  event,
                ],
              }
            : d,
        )
      if (event.type === 'leaderboard') setData((d) => ({ ...d, leaderboard: event.leaderboard }))
      if (event.type === 'chat')
        setData((d) => ({
          ...d,
          chat: [...d.chat.filter((c) => c.id !== event.id).slice(-59), event],
        }))
    }
    function connect() {
      if (stopped) return
      ws = new WebSocket(
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
          location.host +
          '/ws?matchId=demo&markReplay=1&since=' +
          cursor,
      )
      ws.onmessage = (e) => accept(JSON.parse(e.data))
      ws.onclose = () => {
        reconnecting = true
        schedule()
      }
      ws.onopen = async () => {
        if (reconnecting) setStatus('Catching up')
        delay = 500
        if (reconnecting) {
          const current = ws
          try {
            const fresh = await request(matchPath)
            if (stopped || current !== ws || current.readyState !== 1) return
            if (fresh.match.seq < cursor) {
              setRetry((n) => n + 1)
              return
            }
            setData((d) => ({
              ...d,
              chat: fresh.chat,
              leaderboard: fresh.leaderboard,
              summaries: fresh.summaries,
            }))
          } catch {
            /* Keep the socket even if ancillary history is unavailable. */
          }
        }
      }
    }
    async function start() {
      try {
        const fresh = await request(matchPath)
        if (stopped) return
        const prev = load('score')?.balls.at(-1)?.seq
        if (prev && prev < fresh.match.seq) setMissed(fresh.balls.filter((b) => b.seq > prev))
        setData(fresh)
        cursor = fresh.match.seq
        connect()
      } catch {
        schedule()
      }
    }
    const resume = () => {
      clearTimeout(timer)
      if (!cursor) {
        setRetry((n) => n + 1)
        return
      }
      if (ws?.readyState === WebSocket.CLOSED) connect()
    }
    const offline = () => {
      setStatus('Offline')
      ws?.close()
    }
    start()
    window.addEventListener('online', resume)
    window.addEventListener('offline', offline)
    return () => {
      stopped = true
      clearTimeout(timer)
      if (ws) {
        ws.onclose = ws.onmessage = ws.onopen = null
        ws.close()
      }
      window.removeEventListener('online', resume)
      window.removeEventListener('offline', offline)
    }
  }, [retry])
  useEffect(() => {
    if (data) store('score', { ...data, chat: [], leaderboard: [] })
  }, [data])
  return { data, status, missed, clear: () => setMissed([]), retry: () => setRetry((n) => n + 1) }
}
