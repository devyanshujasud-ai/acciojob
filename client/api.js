export const matchPath = '/api/matches/demo'
export const load = (key, fallback = null) => {
  try {
    return JSON.parse(localStorage.getItem('krik-' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function store(key, value) {
  try {
    localStorage.setItem('krik-' + key, JSON.stringify(value))
  } catch {}
}
export async function request(path, body, method = body ? 'POST' : 'GET') {
  const token = sessionStorage.getItem('krik-token')
  const response = await fetch(path, {
    method,
    signal: AbortSignal.timeout(8000),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw Error('Connection interrupted. Please retry.')
  })
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && token && !path.endsWith('/login')) {
      sessionStorage.removeItem('krik-token')
      window.dispatchEvent(new Event('signedout'))
    }
    throw Error(data.error || 'Something went wrong. Please retry.')
  }
  return data
}
