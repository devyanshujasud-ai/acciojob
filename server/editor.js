import { stats } from '../shared/stats.js'
import { lines, line } from '../shared/commentary.js'
export async function commentary(model, ball) {
  const options = lines(ball)
  const id = await model.choose(
    'Write a single vivid cricket update by selecting the most natural accurate sentence for this ball.',
    ball,
    options,
  )
  return id === null ? line(ball) : options[id]
}
export async function summary(model, balls) {
  const { overs, top, extras, batting } = stats(balls)
  const { cycle, innings, team, score } = balls.at(-1)
  const big = overs.reduce((a, b) => (a.runs >= b.runs ? a : b))
  const facts = [
    team + ' finished on ' + score.runs + '/' + score.wickets + ' in ' + score.overs + ' overs.',
    top.name + ' led with ' + top.runs + ' off ' + top.balls + '.',
    'Over ' + big.over + ' yielded ' + big.runs + ' runs.',
    batting.reduce((n, b) => n + b.sixes, 0) +
      ' sixes and ' +
      batting.reduce((n, b) => n + b.fours, 0) +
      ' fours.',
    'Extras contributed ' + extras + ' runs.',
  ]
  const choices = {
    A: [facts[0], facts[1], facts[2]],
    B: [facts[0], facts[2], facts[3]],
    C: [facts[0], facts[1], facts[4]],
  }
  const id = await model.choose(
    'Select the most newsworthy three-point cricket recap.',
    { team, innings },
    choices,
  )
  return {
    type: 'summary',
    cycle,
    innings,
    team,
    highlights: choices[id || 'A'],
    source: id ? 'model' : 'stats',
  }
}
