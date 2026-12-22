export const fixture = {
  id: 'demo',
  title: 'India vs Australia',
  format: 'T20',
  venue: 'Wankhede Stadium, Mumbai',
  overs: 20,
}
export const teams = {
  IND: {
    name: 'India',
    players: [
      'R. Sharma',
      'S. Gill',
      'V. Kohli',
      'S. Yadav',
      'R. Pant',
      'H. Pandya',
      'R. Jadeja',
      'A. Patel',
      'K. Yadav',
      'J. Bumrah',
      'A. Singh',
    ],
  },
  AUS: {
    name: 'Australia',
    players: [
      'T. Head',
      'M. Marsh',
      'S. Smith',
      'G. Maxwell',
      'J. Inglis',
      'M. Stoinis',
      'T. David',
      'P. Cummins',
      'M. Starc',
      'A. Zampa',
      'J. Hazlewood',
    ],
  },
}
export const batting = (innings) => (innings === 1 ? 'AUS' : 'IND')
export const bowling = (innings) => (innings === 1 ? 'IND' : 'AUS')
export const overs = (legal) => Math.floor(legal / 6) + '.' + (legal % 6)
export const rate = (runs, balls) => (balls ? +((runs * 6) / balls).toFixed(2) : 0)
export function pair(ball) {
  return ball ? ball.cycle + '-' + ball.innings : ''
}
