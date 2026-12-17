import { apiUrl, readJson } from './apiTransport'

export async function breadRequest(path, body, method = body === undefined ? 'GET' : 'POST', { signal } = {}) {
  const response = await fetch(apiUrl('/api/v1/deliveries' + path), {
    method,
    signal,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const result = await readJson(response)
  if (!response.ok) {
    const e = new Error(result?.errorCode || result?.message || 'Request failed')
    e.status = response.status
    throw e
  }
  return result.data
}
