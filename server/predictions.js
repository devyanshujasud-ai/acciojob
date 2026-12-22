import { buckets, points, windowFor } from '../shared/quiz.js'
import { check } from './validation.js'

export function predictions(db) {
  function enter(user, last, { cycle, innings, over, bucket } = {}) {
    check(
      buckets.includes(bucket) && Number.isInteger(over) && [1, 2].includes(innings),
      400,
      'Choose an over and a valid run range.',
    )
    const open = windowFor(last)
    check(
      open &&
        open.over === over &&
        open.innings === innings &&
        (cycle === undefined || cycle === open.cycle),
      409,
      'This over is locked. Try the next one.',
    )
    const inserted = db.run(
      'INSERT OR IGNORE INTO predictions(user,cycle,innings,overNo,bucket) VALUES(?,?,?,?,?)',
      user,
      open.cycle,
      innings,
      over,
      bucket,
    )
    check(inserted.changes, 409, 'Already entered for this over.')
    return { ...open, bucket }
  }
  function settle(ball) {
    const key = [ball.cycle, ball.innings, ball.over]
    const { total } = db.one(
      'SELECT SUM(runs) AS total FROM balls WHERE cycle=? AND innings=? AND overNo=?',
      ...key,
    )
    for (const bucket of buckets) {
      db.run(
        'UPDATE predictions SET points=?,total=? WHERE cycle=? AND innings=? AND overNo=? AND bucket=? AND points IS NULL',
        points(bucket, total),
        total,
        ...key,
        bucket,
      )
    }
    if (ball.inningsEnd)
      db.run(
        'DELETE FROM predictions WHERE cycle=? AND innings=? AND points IS NULL',
        ball.cycle,
        ball.innings,
      )
  }
  return {
    enter,
    settle,
    history: (user) =>
      db.all(
        'SELECT cycle,innings,overNo AS over,bucket,points,total FROM predictions WHERE user=? ORDER BY cycle DESC,innings DESC,overNo DESC LIMIT 20',
        user,
      ),
    board: () =>
      db.all(
        'SELECT users.id,name,COALESCE(SUM(points),0) AS points,COUNT(points) AS played,SUM(CASE WHEN points=10 THEN 1 ELSE 0 END) AS correct FROM predictions JOIN users ON user=users.id GROUP BY user ORDER BY points DESC,correct DESC,id LIMIT 100',
      ),
  }
}
