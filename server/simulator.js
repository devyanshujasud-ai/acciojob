import { deliver } from './delivery.js'
export function outcome(random = Math.random) {
  const value = random()
  for (const [threshold, event] of [[.026,'Wd'],[.038,'Nb'],[.085,'W'],[.34,0],[.696,1],[.795,2],[.807,3],[.945,4]]) {
    if (value < threshold) return event
  }
  return 6
}

// A deterministic opening lets even the first visitor explore both innings.
export function opening(now = Date.now()) {
  let seed = 23
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
  const balls = []
  do {
    balls.push(deliver(balls.at(-1), outcome(random)))
  } while (balls.at(-1).innings === 1 || balls.at(-1).score.legalBalls < 38)
  return balls.map((ball, i) => ({...ball, timestamp: now - (balls.length-i)*2500}))
}
