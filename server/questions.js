import { stats, situation } from '../shared/stats.js'
import { teams, fixture, rate } from '../shared/fixture.js'
import { line } from '../shared/commentary.js'

export const refusal =
  'I can’t answer that from the recorded deliveries. Try the top scorer, run rate, wickets or target.'

// Match the most specific question before broader terms like "runs" or "wickets".
const intents = [
  ['required', /\b(required run rate|asking rate|rrr|run rate (?:is )?(?:needed|required))\b/],
  [
    'remaining',
    /\bwickets? (?:are |does |do |still |india |australia |have |has )*(left|in hand|remain\w*)\b/,
  ],
  ['balls', /\b(?:balls?|overs?) (?:are |still )?(?:left|remain\w*)\b/],
  [
    'top',
    /\b(top (?:run )?scorer|most runs|leading (?:batter|scorer|run)|highest (?:score|scorer)|scored (?:the )?most)\b/,
  ],
  ['partnership', /\b(?:partnership|stand)\b/],
  ['batters', /\b(?:batting|crease|on strike|striker)\b/],
  ['rate', /\b(?:run rate|crr)\b/],
  ['wickets', /\b(?:wickets?|outs?)\b/],
  ['sixes', /\b(?:sixes|6s)\b/],
  ['fours', /\b(?:fours|4s)\b/],
  ['last', /\blast (?:delivery|ball)\b/],
  ['target', /\b(?:target|needs?|needed|left|remain\w*|chase|required|to win)\b/],
  ['score', /\b(?:score|runs|overs|scorecard)\b/],
]
const vocabulary = new Set(
  'what whats who whos how many much more is are was were has have had did do does the a an of in for at from to on and this it now currently current live so far please tell me give show can you about match game innings today india ind australia aus indias australias first second team batting scored score runs run top most scorer leading batter highest rate crr rrr asking wickets wicket outs out target need needs needed left remaining remain remains chase required win sixes fours last delivery ball balls overs scorecard lost hit got still 4s 6s hand crease strike striker partnership stand happened on'.split(
    ' ',
  ),
)
function parse(question) {
  const q = question
    .toLowerCase()
    .replace(/[’']s\b/g, 's')
    .replace(/[?.!,]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
  if (q.split(' ').some((w) => !vocabulary.has(w))) return
  if (
    /\b(?:most wickets|who took|first over|last over|last innings|who got|how many runs (?:did|has) the (?:last|first)|and)\b/.test(
      q,
    )
  )
    return
  const first = /\b(?:australias?|aus|first innings)\b/.test(q)
  const second = /\b(?:indias?|ind|second innings)\b/.test(q)
  if (first && second) return
  const key = intents.find(([, pattern]) => pattern.test(q))?.[0]
  if (!key || (/\bwhos?\b/.test(q) && !['top', 'batters'].includes(key))) return
  return { key, innings: first ? 1 : second ? 2 : null }
}

function records(selected) {
  const b = selected.at(-1)
  const { team, score, matchEnd, target } = b
  const { runs, wickets, legalBalls, overs, runRate } = score
  const { top } = stats(selected)
  const left = fixture.overs * 6 - legalBalls
  const needed = target - runs
  const stand = selected.slice(selected.findLastIndex((x) => x.wicket) + 1)
  const byBatter = selected.filter((x) => x.batter === top.name)
  const fact = (answer, formula, balls = selected) => ({ answer, formula, balls })
  const facts = {
    score: fact(
      team + ' are ' + runs + '/' + wickets + ' after ' + overs + ' overs.',
      legalBalls + ' legal balls · ' + runs + ' runs including extras',
    ),
    top: fact(
      team +
        ' top scorer is ' +
        top.name +
        ' with ' +
        top.runs +
        ' runs from ' +
        top.balls +
        ' balls.',
      top.name + ' · ' + top.runs + ' off the bat, excluding extras',
      byBatter,
    ),
    rate: fact(
      team + ' run rate is ' + runRate.toFixed(2) + ' per over.',
      legalBalls ? runs + ' × 6 ÷ ' + legalBalls : 'No legal balls yet',
    ),
    wickets: fact(
      team + ' have lost ' + wickets + ' wickets.',
      'Dismissals in this innings',
      selected.filter((x) => x.wicket),
    ),
    remaining: fact(
      team + ' have ' + (10 - wickets) + ' wickets in hand.',
      '10 − ' + wickets + ' wickets lost',
      selected.filter((x) => x.wicket),
    ),
    balls: fact(
      b.inningsEnd
        ? 'This innings has ended.'
        : left + ' legal balls left (' + Math.floor(left / 6) + '.' + (left % 6) + ' overs).',
      '120 − ' + legalBalls + ' legal deliveries',
    ),
    last: fact(line(b), 'Latest delivery in the selected innings', [b]),
  }
  for (const [key, value] of [
    ['sixes', 6],
    ['fours', 4],
  ]) {
    const hits = selected.filter((x) => x.batRuns === value)
    facts[key] = fact(
      team + ' have hit ' + hits.length + ' ' + key + '.',
      'Deliveries worth ' + value + ' off the bat',
      hits,
    )
  }
  if (!b.inningsEnd) {
    const [a, z] = b.next.map((index) => teams[team].players[index])
    facts.batters = fact(
      a + ' is on strike with ' + z + ' at the other end.',
      'Pair after the latest delivery',
      [b],
    )
    facts.partnership = fact(
      'The current partnership is ' +
        stand.reduce((total, x) => total + x.runs, 0) +
        ' runs from ' +
        stand.filter((x) => x.legal).length +
        ' legal balls.',
      'Since the last dismissal, including extras',
      stand,
    )
  }
  if (target) {
    facts.target = fact(
      'Target ' + target + '. ' + situation(b) + '.',
      matchEnd
        ? 'Final score compared with target ' + target
        : target + ' − ' + runs + ' = ' + needed + ' needed',
    )
    facts.required = matchEnd
      ? facts.target
      : fact(
          'The required run rate is ' +
            rate(needed, left).toFixed(2) +
            ' runs per over. ' +
            situation(b) +
            '.',
          needed + ' × 6 ÷ ' + left + ' legal balls left',
        )
  } else {
    const message = b.inningsEnd
      ? situation(b) + '.'
      : 'There is no target yet. Australia are batting first.'
    facts.target = fact(
      message,
      b.inningsEnd ? runs + ' + 1' : 'Target is set after the first innings',
    )
    facts.required = b.inningsEnd
      ? fact(
          'India need ' + rate(runs + 1, 120).toFixed(2) + ' runs per over.',
          runs + 1 + ' × 6 ÷ 120',
        )
      : facts.target
  }
  return facts
}

export async function explain(model, balls, question) {
  const last = balls.at(-1)
  const request = parse(question)
  const unknown = { answer: refusal, seq: last?.seq, source: 'refusal' }
  if (!request || !last) return unknown
  const { key, innings } = request
  const selected = balls.filter(
    (b) => b.cycle === last.cycle && b.innings === (innings || last.innings),
  )
  if (
    !selected.length ||
    (innings === 1 && last.innings === 2 && ['required', 'target'].includes(key))
  )
    return unknown
  const facts = records(selected)
  if (!facts[key]) return unknown
  const { answer, formula, balls: rows } = facts[key]
  const end = selected.at(-1)
  const detail = answer + ' Recorded after ' + end.score.overs + ' overs.'
  const id = await model.choose(
    'Choose the clearest response to this cricket question. Prefer a concise reply unless timing matters.',
    question,
    { [key]: answer, detail },
  )
  // Both wordings use the same evidence. Numbers never come from model text.
  return {
    answer: id === 'detail' ? detail : answer,
    seq: last.seq,
    source: id === key || id === 'detail' ? 'model' : 'stats',
    evidence: {
      team: end.team,
      cycle: end.cycle,
      innings: end.innings,
      through: end.seq,
      formula,
      deliveries: rows.map(
        ({ seq, over, ball, label, batter, bowler, batRuns, runs, legal, wicket }) => ({
          seq,
          over,
          ball,
          label,
          batter,
          bowler,
          batRuns,
          runs,
          legal,
          wicket,
        }),
      ),
    },
  }
}

export async function answer(model, balls, question) {
  return (await explain(model, balls, question)).answer
}
