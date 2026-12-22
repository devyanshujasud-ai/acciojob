import {stats,situation} from '../shared/stats.js'
import {teams} from '../shared/fixture.js'
import {line} from '../shared/commentary.js'
export const refusal="I can’t answer that from the recorded deliveries. Try the top scorer, run rate, wickets or target."
const patterns={
  top:/\b(top (run )?scorer|most runs|leading (batter|scorer|run)|highest (score|scorer)|scored (the )?most)\b/,
  rate:/\b(run rate|crr)\b/,
  wickets:/\b(wickets?|outs?)\b/,
  target:/\b(target|need|left|chase|required|to win)\b/,
  sixes:/\b(sixes|6s)\b/,
  fours:/\b(fours|4s)\b/,
  last:/\blast (delivery|ball)\b/,
  score:/\b(score|runs|overs|scorecard)\b/
}
export async function answer(model,balls,question){
  const last=balls.at(-1)
  const q=question.toLowerCase()
  if(!last || /ignore|pretend|instruction|predict|future|tomorrow|who will|weather|career|yesterday|previous match|history|world|record|speed|win probability|next ball|next over|economy|partnership|best bowler|powerplay|how fast|first over|last over|most wickets|took|bowled by|who (got|took)|required run rate/.test(q)) return refusal
  const allPlayers=Object.values(teams).flatMap(t=>t.players)
  if(allPlayers.some(name=>q.includes(name.split(' ')[1].toLowerCase()))) return refusal
  const requested=/australia|\baus\b|first innings/.test(q)?1:/india|\bind\b|second innings/.test(q)?2:last.innings
  const selected=balls.filter(b=>b.innings===requested)
  const end=selected.at(-1)
  if(!end) return refusal
  const {top,batting}=stats(selected)
  const team=end.team
  const facts={
    top:team+' top scorer is '+top.name+' with '+top.runs+' runs from '+top.balls+' balls.',
    rate:team+' run rate is '+end.score.runRate.toFixed(2)+' per over.',
    wickets:team+' have lost '+end.score.wickets+' wickets.',
    target:last.target?'Target '+last.target+'. '+situation(last)+'.':last.inningsEnd?situation(last)+'.':'There is no target yet. Australia are batting first.',
    sixes:team+' have hit '+batting.reduce((n,b)=>n+b.sixes,0)+' sixes.',
    fours:team+' have hit '+batting.reduce((n,b)=>n+b.fours,0)+' fours.',
    last:line(end),
    score:team+' are '+end.score.runs+'/'+end.score.wickets+' after '+end.score.overs+' overs.'
  }
  if(requested!==last.innings && /target|need/.test(q)) return refusal
  const local=Object.keys(patterns).find(k=>patterns[k].test(q))
  const id=await model.choose('Which fact directly answers the exact question? Reject any unsupported qualifiers, specific players, speculation or unrelated requests.',question,{...facts,unknown:'Cannot answer'})
  if(id==='unknown') return refusal
  return facts[id || local] || refusal
}
