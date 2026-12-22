import { check, clean } from './validation.js'
const abuse =
  /\b(f+u+c+k\w*|sh[i1]t\w*|a+s+s+h[o0]le\w*|b[i1]tch\w*|bastard\w*|cunt\w*|idiot\w*|stupid|moron\w*|loser\w*|dumb\w*|trash|retard\w*|n[i1]gg\w*|chutiya\w*|madarchod\w*|bhenchod\w*|kill|die|hate|kys|abuse|toxic|suck\w*)\b/i
export async function moderate(model, text) {
  const normalized = text
    .normalize('NFKC')
    .replace(/[\u200b-\u200f]/g, '')
    .replace(/0/g, 'o')
    .replace(/[@4]/g, 'a')
    .replace(/[!1]/g, 'i')
    .replace(/[.$*_-]/g, '')
  check(!abuse.test(text) && !abuse.test(normalized), 422, 'Keep the conversation respectful.')
  const decision = await model.choose(
    'Classify chat. Block threats, insults, slurs, harassment, sexual or abusive content in any language.',
    text,
    { block: 'abuse', allow: 'safe' },
  )
  check(decision !== 'block', 422, 'Keep the conversation respectful.')
}
export function chat(db, model) {
  db.run('CREATE INDEX IF NOT EXISTS recent_messages ON chat(user,timestamp)')
  const history = () =>
    db
      .all(
        'SELECT chat.id,name,user,text,timestamp FROM chat JOIN users ON users.id=user ORDER BY chat.id DESC LIMIT 60',
      )
      .reverse()
  function allow(user) {
    check(
      db.one('SELECT COUNT(*) n FROM chat WHERE user=? AND timestamp>?', user, Date.now() - 10000)
        .n < 5,
      429,
      'Five messages per ten seconds. Give others a turn.',
    )
  }
  async function post(user, value) {
    const text = clean(value)
    allow(user.id)
    await moderate(model, text)
    return db.atomic(() => {
      allow(user.id)
      const timestamp = Date.now()
      const id = db.run(
        'INSERT INTO chat(user,text,timestamp) VALUES(?,?,?)',
        user.id,
        text,
        timestamp,
      ).lastInsertRowid
      return { type: 'chat', id, user: user.id, name: user.name, text, timestamp }
    })
  }
  return { history, post }
}
