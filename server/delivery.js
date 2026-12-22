import { fixture, batting, bowling, teams, overs, rate } from '../shared/fixture.js'

export function deliver(prev, outcome, now = Date.now()) {
  const start = !prev || prev.inningsEnd
  const reset = !prev || prev.matchEnd
  const cycle = reset ? (prev?.cycle ?? 0) + 1 : prev.cycle
  const innings = reset ? 1 : start ? 2 : prev.innings
  const target = innings === 1 ? null : start ? prev.score.runs + 1 : prev.target
  const before = start ? { legalBalls: 0, runs: 0, wickets: 0 } : prev.score
  const over = Math.floor(before.legalBalls / 6) + 1
  const team = batting(innings)
  const lineup = teams[team].players
  const striker = start ? 0 : prev.next[0]
  const partner = start ? 1 : prev.next[1]
  const bowler = teams[bowling(innings)].players[[10, 9, 7, 8, 5][(over - 1) % 5]]
  const legal = !['Wd', 'Nb'].includes(outcome)
  const wicket = outcome === 'W' && (start || !prev.freeHit)
  const batRuns = typeof outcome === 'number' ? outcome : 0
  const runs = legal ? batRuns : 1
  const legalBalls = before.legalBalls + Number(legal)
  const wickets = before.wickets + Number(wicket)
  const total = before.runs + runs
  const score = {
    runs: total,
    wickets,
    legalBalls,
    overs: overs(legalBalls),
    runRate: rate(total, legalBalls),
  }
  const overEnd = legal && legalBalls % 6 === 0
  const inningsEnd =
    wickets === 10 || legalBalls === fixture.overs * 6 || (target !== null && total >= target)
  const next = [wicket ? wickets + 1 : striker, partner]
  if (batRuns % 2) next.reverse()
  if (overEnd) next.reverse()
  return {
    type: 'ball',
    matchId: fixture.id,
    seq: (prev?.seq ?? 0) + 1,
    timestamp: now,
    cycle,
    innings,
    team,
    over,
    ball: (before.legalBalls % 6) + 1,
    batter: lineup[striker],
    nonStriker: lineup[partner],
    bowler,
    next,
    label: !legal ? outcome : wicket ? 'W' : String(batRuns),
    legal,
    wicket,
    runs,
    batRuns,
    freeHit: outcome === 'Nb' || (!legal && !start && prev.freeHit),
    score,
    overEnd,
    inningsEnd,
    matchEnd: inningsEnd && innings === 2,
    target,
  }
}
