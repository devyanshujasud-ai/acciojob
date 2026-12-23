// Keep stable storage independent of the current team sheet. A version tag
// allows readers to keep replaying snapshots produced by the original server.
import { overs, rate } from './fixture.js'
export const compact = (b) => ({ type: 'ball', seq: b.seq, cycle: b.cycle, body: encode(b) })
export function encode(b) {
  return JSON.stringify([
    1,
    b.timestamp,
    b.innings,
    b.team,
    b.over,
    b.ball,
    b.batter,
    b.nonStriker,
    b.bowler,
    b.next,
    b.label,
    b.runs,
    b.batRuns,
    b.freeHit,
    b.score.runs,
    b.score.wickets,
    b.score.legalBalls,
    b.overEnd,
    b.inningsEnd,
    b.matchEnd,
    b.target,
    b.commentary,
  ])
}
export function decode(row) {
  if (!row) return
  const raw = JSON.parse(row.body)
  if (!Array.isArray(raw)) return raw
  const [
    version,
    timestamp,
    innings,
    team,
    over,
    ball,
    batter,
    nonStriker,
    bowler,
    next,
    label,
    runs,
    batRuns,
    freeHit,
    total,
    wickets,
    legalBalls,
    overEnd,
    inningsEnd,
    matchEnd,
    target,
    commentary,
  ] = raw
  if (version !== 1) throw Error('Unsupported delivery schema')
  return {
    type: 'ball',
    matchId: 'demo',
    seq: row.seq,
    cycle: row.cycle,
    timestamp,
    innings,
    team,
    over,
    ball,
    batter,
    nonStriker,
    bowler,
    next,
    label,
    runs,
    batRuns,
    freeHit,
    legal: label !== 'Wd' && label !== 'Nb',
    wicket: label === 'W',
    score: {
      runs: total,
      wickets,
      legalBalls,
      overs: overs(legalBalls),
      runRate: rate(total, legalBalls),
    },
    overEnd,
    inningsEnd,
    matchEnd,
    target,
    ...(commentary != null ? { commentary } : {}),
  }
}
