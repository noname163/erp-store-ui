const root = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')

export async function breadRequest(path, body, method = body === undefined ? 'GET' : 'POST') {
  const response = await fetch(root + '/api/v1/deliveries' + path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) {
    const e = new Error(result.errorCode || result.message || 'Request failed')
    e.status = response.status
    throw e
  }
  return result.data
}
