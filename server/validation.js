export function check(valid, status, message) {
  if (!valid) throw Object.assign(new Error(message), { status })
}
export function clean(value, max = 300) {
  check(
    typeof value === 'string' &&
      value.trim() &&
      value.length <= max &&
      !/[\u0000-\u001f\u202e]/.test(value),
    400,
    'Enter text up to ' + max + ' characters.',
  )
  return value.trim()
}
export function cursor(value = '0') {
  const seq = Number(value)
  check(
    typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(seq),
    400,
    'Invalid sequence.',
  )
  return seq
}
export function limit(max, ms) {
  const records = new Map()
  const timer = setInterval(() => {
    for (const [key, times] of records) if (times.at(-1) <= Date.now() - ms) records.delete(key)
  }, ms)
  timer.unref()
  return (key) => {
    const now = Date.now()
    const times = (records.get(key) || []).filter((t) => t > now - ms)
    check(times.length < max, 429, 'Please slow down and try again shortly.')
    records.set(key, [...times, now])
  }
}
