import { opening } from './simulator.js'
import { encode, decode } from '../shared/codec.js'
import { line } from '../shared/commentary.js'

export function journal(db) {
  const latest = () => decode(db.one('SELECT seq,cycle,body FROM balls ORDER BY seq DESC LIMIT 1'))
  const insert = (ball) =>
    db.run(
      'INSERT INTO balls VALUES(?,?,?,?,?,?)',
      ball.seq,
      ball.cycle,
      ball.innings,
      ball.over,
      ball.runs,
      encode(ball),
    )
  db.atomic(() => {
    if (!latest()) for (const b of opening()) insert({ ...b, commentary: line(b) })
  })
  return {
    latest,
    insert,
    current: (cycle = latest().cycle) =>
      db.all('SELECT seq,cycle,body FROM balls WHERE cycle=? ORDER BY seq', cycle).map(decode),
    page: (seq, limit, head = Number.MAX_SAFE_INTEGER) =>
      db
        .all(
          'SELECT seq,cycle,body FROM balls WHERE seq>? AND seq<=? ORDER BY seq LIMIT ?',
          seq,
          head,
          limit,
        )
        .map(decode),
    annotate(seq, commentary) {
      const ball = decode(db.one('SELECT seq,cycle,body FROM balls WHERE seq=?', seq))
      if (ball && ball.commentary !== commentary)
        db.run('UPDATE balls SET body=? WHERE seq=?', encode({ ...ball, commentary }), seq)
    },
    saveSummary(summary) {
      db.run(
        'INSERT OR REPLACE INTO summaries VALUES(?,?,?)',
        summary.cycle,
        summary.innings,
        JSON.stringify(summary),
      )
    },
    summaries: (cycle) =>
      db
        .all('SELECT body FROM summaries WHERE cycle=? ORDER BY innings', cycle)
        .map((row) => JSON.parse(row.body)),
  }
}
