export function lines(b) {
  const { batter: a, bowler: z } = b
  if (b.wicket)
    return [
      'OUT! ' + z + ' dismisses ' + a + '.',
      a + ' is gone! A wicket for ' + z + '.',
      'Breakthrough for ' + z + '! ' + a + ' departs.',
    ]
  if (b.label === 'Wd')
    return [
      'Wide from ' + z + '. An extra run.',
      z + ' sends down a wide. Another delivery to come.',
    ]
  if (b.label === 'Nb')
    return [
      'No ball from ' + z + '. Free hit coming up.',
      'An extra and a free hit as ' + z + ' delivers a no ball.',
    ]
  if (b.runs === 6)
    return [
      'SIX! ' + a + ' clears the rope off ' + z + '.',
      'All the way! ' + a + ' adds six.',
      a + ' takes ' + z + ' for a maximum.',
    ]
  if (b.runs === 4)
    return [
      'FOUR! ' + a + ' finds the boundary.',
      a + ' gets four off ' + z + '.',
      'To the rope! Four more for ' + a + '.',
    ]
  if (!b.runs)
    return [
      z + ' keeps ' + a + ' quiet. No run.',
      'Dot ball. Nothing for ' + a + ' this time.',
      a + ' cannot get a run off ' + z + '.',
    ]
  const count = ['', 'a single', 'two runs', 'three runs'][b.runs]
  return [
    a + ' picks up ' + count + '.',
    a + ' takes ' + count + ' off ' + z + '.',
    z + ' concedes ' + count + '.',
  ]
}
export const line = (b) => b.commentary || lines(b)[b.seq % lines(b).length]
