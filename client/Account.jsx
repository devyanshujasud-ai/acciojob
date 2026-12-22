import { useEffect, useRef, useState } from 'react'
import { X, LogOut } from 'lucide-react'
import { request } from './api.js'

export function Dialog({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-labelledby="dialog-heading"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog">
        <div className="row">
          <h2 id="dialog-heading">{title}</h2>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Account({ user, setUser, close }) {
  const [signup, change] = useState(false)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  async function submit(e) {
    e.preventDefault()
    wait(true)
    try {
      const data = await request(
        '/api/auth/' + (signup ? 'signup' : 'login'),
        Object.fromEntries(new FormData(e.target)),
      )
      sessionStorage.setItem('krik-token', data.token)
      setUser(data.user)
      close()
    } catch (e) {
      fail(e.message)
    } finally {
      wait(false)
    }
  }
  async function logout() {
    try {
      await request('/api/auth/logout', {})
    } catch (e) {
      fail(e.message)
      return
    }
    sessionStorage.removeItem('krik-token')
    setUser(null)
    close()
  }
  if (user)
    return (
      <Dialog title={user.name} close={close}>
        <p>{user.email}</p>
        <button className="cta" onClick={logout}>
          <LogOut /> Sign out
        </button>
        <p role="alert">{error}</p>
      </Dialog>
    )
  return (
    <Dialog title={signup ? 'Create your account' : 'Sign in to Krikbuzz'} close={close}>
      <p className="sub">Join fan chat, pick the next over and climb the leaderboard.</p>
      <form className="stack" onSubmit={submit}>
        {signup && (
          <label>
            Display name
            <input required autoComplete="nickname" maxLength={36} name="name" />
          </label>
        )}
        <label>
          Email
          <input required name="email" type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            required
            minLength={8}
            type="password"
            placeholder="At least 8 characters"
            name="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
        </label>
        {error && <div role="alert">{error}</div>}
        <button className="cta" disabled={busy}>
          {busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <button
        className="link full"
        onClick={() => {
          change(!signup)
          fail('')
        }}
      >
        {signup ? 'Have an account? Sign in' : 'New fan? Create an account'}
      </button>
    </Dialog>
  )
}
