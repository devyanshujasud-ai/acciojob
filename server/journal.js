import { opening } from './simulator.js'
const unpack = (row) => row && JSON.parse(row.body)
export function journal(db) {
  const latest = () => unpack(db.one('SELECT body FROM balls ORDER BY seq DESC LIMIT 1'))
  const insert = (ball) =>
    db.run(
      'INSERT INTO balls VALUES(?,?,?,?,?,?)',
      ball.seq,
      ball.cycle,
      ball.innings,
      ball.over,
      ball.runs,
      JSON.stringify(ball),
    )
  db.atomic(() => {
    if (!latest()) opening().forEach(insert)
  })
  return {
    latest,
    insert,
    current: (cycle = latest().cycle) =>
      db.all('SELECT body FROM balls WHERE cycle=? ORDER BY seq', cycle).map(unpack),
    annotate(seq, commentary) {
      db.run("UPDATE balls SET body=json_set(body,'$.commentary',?) WHERE seq=?", commentary, seq)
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
      db.all('SELECT body FROM summaries WHERE cycle=? ORDER BY innings', cycle).map(unpack),
  }
}
