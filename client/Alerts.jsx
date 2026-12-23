import { useEffect, useState } from 'react'
import { BellRing, BellOff } from 'lucide-react'
import { request } from './api.js'
import { Dialog } from './Account.jsx'
export function useReplayMute(paused) {
  const [notice, setNotice] = useState('')
  useEffect(() => {
    setNotice('')
    if (!paused || !navigator.serviceWorker || window.Notification?.permission !== 'granted') return
    const session = crypto.randomUUID()
    let closed = false,
      subscription,
      pending = Promise.resolve()
    function update(mute) {
      pending = pending
        .then(async () => {
          if (mute && closed) return
          const { endpoint, keys } = subscription
          await request('/api/push/quiet', { endpoint, auth: keys.auth, session, paused: mute })
          if (!closed) setNotice('Wicket alerts paused on this device.')
        })
        .catch(() => {
          if (!closed) setNotice('Could not pause wicket alerts. Notifications may still arrive.')
        })
    }
    let timer
    navigator.serviceWorker
      .getRegistration()
      .then((sw) => sw?.pushManager?.getSubscription())
      .then((sub) => {
        if (!sub || closed) return
        subscription = sub.toJSON()
        update(true)
        timer = setInterval(() => update(true), 45000)
      })
      .catch(() => {
        if (!closed) setNotice('Wicket alerts may still arrive.')
      })
    return () => {
      closed = true
      clearInterval(timer)
      if (subscription) update(false)
    }
  }, [paused])
  return notice
}
export function Alerts({ close }) {
  const [subscription, set] = useState(null)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const supported =
    'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window
  useEffect(() => {
    if (supported)
      navigator.serviceWorker.ready
        .then((sw) => sw.pushManager.getSubscription())
        .then(set)
        .catch((e) => fail(e.message))
  }, [])
  async function toggle() {
    wait(true)
    fail('')
    try {
      if (subscription) {
        await request('/api/push', { endpoint: subscription.endpoint }, 'DELETE')
        await subscription.unsubscribe()
        set(null)
      } else {
        if ((await Notification.requestPermission()) !== 'granted')
          throw Error('Please allow notifications in your browser settings.')
        const { key } = await request('/api/push/key')
        const sw = await navigator.serviceWorker.ready
        const sub = await sw.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        })
        try {
          await request('/api/push', sub)
          set(sub)
        } catch (e) {
          await sub.unsubscribe()
          throw e
        }
      }
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Dialog title="Wicket alerts" close={close}>
      <p className="sub">
        {supported
          ? 'Receive a browser notification for each wicket in this continuously looping demo, even with the tab closed.'
          : 'Web Push needs HTTPS or localhost and a compatible browser.'}
      </p>
      {supported && (
        <button disabled={busy} className="cta" onClick={toggle}>
          {subscription ? (
            <>
              <BellOff />
              Turn off alerts
            </>
          ) : (
            <>
              <BellRing />
              Enable alerts
            </>
          )}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  )
}
