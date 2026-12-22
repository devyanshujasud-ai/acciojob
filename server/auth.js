import { check, clean, limit } from './validation.js'
export function auth(app, users) {
  const throttle = limit(24, 60000)
  const bearer = (req) => req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1] || ''
  function fan(req, res, next) {
    req.user = users.read(bearer(req))
    check(req.user, 401, 'Please sign in again.')
    next()
  }
  function admin(req, res, next) {
    check(req.user.role === 'admin', 403, 'Admins only.')
    next()
  }
  for (const action of ['signup', 'login']) {
    app.post('/api/auth/' + action, async (req, res) => {
      throttle(req.ip)
      const email = clean(req.body?.email, 254).toLowerCase()
      check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, 'Check your email address.')
      const password = req.body.password
      check(
        typeof password === 'string' && password.length >= 8 && password.length <= 256,
        400,
        'Use 8 to 256 characters for your password.',
      )
      let user
      if (action === 'signup') {
        const name = clean(req.body.name, 36)
        try {
          user = await users.create(email, name, password)
        } catch (e) {
          if (e.errcode === 2067) check(false, 409, 'This email is registered. Try signing in.')
          throw e
        }
      } else {
        user = await users.verify(email, password)
        check(user, 401, 'Email or password is incorrect.')
      }
      res.json(users.session(user))
    })
  }
  app.get('/api/auth/me', fan, (req, res) => res.json({ user: req.user }))
  app.post('/api/auth/logout', fan, (req, res) => {
    users.logout(bearer(req))
    res.sendStatus(204)
  })
  return { fan, admin }
}
