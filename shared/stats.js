import { overs, rate } from './fixture.js'
export function stats(balls) {
  const batters = {},
    bowlers = {},
    oversMap = {}
  let extras = 0
  for (const b of balls) {
    for (const name of [b.batter, b.nonStriker])
      batters[name] ??= { name, runs: 0, balls: 0, fours: 0, sixes: 0 }
    const bat = batters[b.batter]
    const bowl = (bowlers[b.bowler] ??= { name: b.bowler, runs: 0, balls: 0, wickets: 0 })
    const over = (oversMap[b.over] ??= { over: b.over, runs: 0, wickets: 0, balls: [] })
    extras += b.runs - b.batRuns
    bat.runs += b.batRuns
    if (b.label !== 'Wd') bat.balls++
    if (b.batRuns === 4) bat.fours++
    if (b.batRuns === 6) bat.sixes++
    if (b.wicket) bat.out = b.bowler
    bowl.runs += b.runs
    bowl.balls += Number(b.legal)
    bowl.wickets += Number(b.wicket)
    bowl.overs = overs(bowl.balls)
    bowl.economy = rate(bowl.runs, bowl.balls)
    over.runs += b.runs
    over.wickets += Number(b.wicket)
    over.balls.push(b)
  }
  const batting = Object.values(batters)
  return {
    batting,
    bowling: Object.values(bowlers),
    extras,
    overs: Object.values(oversMap),
    top: batting.slice().sort((a, b) => b.runs - a.runs)[0],
  }
}
export const stamp = (b) => b.over - 1 + '.' + b.ball
export function situation(last) {
  const { runs, wickets, legalBalls } = last.score
  if (last.matchEnd) {
    if (runs >= last.target)
      return 'India win by ' + (10 - wickets) + ' wicket' + (wickets === 9 ? '' : 's')
    if (runs === last.target - 1) return 'Match tied'
    return 'Australia win by ' + (last.target - 1 - runs) + ' runs'
  }
  if (last.inningsEnd) return 'India need ' + (runs + 1) + ' to win'
  if (last.target)
    return 'India need ' + (last.target - runs) + ' runs from ' + (120 - legalBalls) + ' balls'
  return 'Australia batting first  ·  ' + (120 - legalBalls) + ' balls left'
}
