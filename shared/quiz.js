export const buckets = ['0-5', '6-10', '11+']
export function points(bucket, total) {
  const distance = Math.abs(buckets.indexOf(bucket) - (total <= 5 ? 0 : total <= 10 ? 1 : 2))
  return [10, 3, 0][distance]
}
export function windowFor(last) {
  if (!last || last.matchEnd) return { cycle: (last?.cycle ?? 0) + 1, innings: 1, over: 1 }
  if (last.inningsEnd) return { cycle: last.cycle, innings: 2, over: 1 }
  if (last.over < 20) return { cycle: last.cycle, innings: last.innings, over: last.over + 1 }
  return last.innings === 1 ? { cycle: last.cycle, innings: 2, over: 1 } : null
}
