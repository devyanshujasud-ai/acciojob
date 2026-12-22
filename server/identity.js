import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
const derive = promisify(scrypt)
const random = () => randomBytes(32).toString('hex')
const digest = (token) => createHash('sha256').update(token).digest('hex')
async function hash(password, salt = random()) {
  const key = await derive(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return salt + '.' + key.toString('hex')
}
export async function identity(db, admin) {
  const dummy = await hash(random())
  if (admin?.email && admin.password?.length >= 12) {
    const email = admin.email.trim().toLowerCase()
    db.run(
      "INSERT INTO users(email,name,hash,role) VALUES(?,?,?,'admin') ON CONFLICT(email) DO UPDATE SET hash=excluded.hash WHERE role='admin'",
      email,
      'Match admin',
      await hash(admin.password),
    )
    if (db.one('SELECT role FROM users WHERE email=?', email).role !== 'admin')
      throw Error('Admin email already belongs to a fan')
  }
  return {
    async create(email, name, password) {
      db.run('INSERT INTO users(email,name,hash) VALUES(?,?,?)', email, name, await hash(password))
      return db.one('SELECT id,name,email,role FROM users WHERE email=?', email)
    },
    async verify(email, password) {
      const row = db.one('SELECT * FROM users WHERE email=?', email)
      const stored = row?.hash || dummy
      const computed = await hash(password, stored.split('.')[0])
      if (timingSafeEqual(Buffer.from(stored), Buffer.from(computed)) && row) {
        const { id, name, email, role } = row
        return { id, name, email, role }
      }
    },
    session(user) {
      const token = random()
      db.run('DELETE FROM sessions WHERE expiry<=?', Date.now())
      db.run('INSERT INTO sessions VALUES(?,?,?)', digest(token), user.id, Date.now() + 86400000)
      return { token, user }
    },
    read: (token) =>
      db.one(
        'SELECT id,name,email,role FROM sessions JOIN users ON users.id=user WHERE digest=? AND expiry>?',
        digest(token),
        Date.now(),
      ),
    logout: (token) => db.run('DELETE FROM sessions WHERE digest=?', digest(token)),
  }
}
