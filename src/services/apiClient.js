const DEFAULT_API_BASE_URL = 'http://localhost:8080'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '')
const apiUsername = import.meta.env.VITE_API_USERNAME || ''
const apiPassword = import.meta.env.VITE_API_PASSWORD || ''

function buildUrl(path, query) {
  const url = new URL(`${apiBaseUrl}${path}`)

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return

    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(key, item))
      return
    }

    url.searchParams.set(key, value)
  })

  return url
}

async function parseResponse(response) {
  const text = await response.text()
  const body = text ? JSON.parse(text) : null

  if (!response.ok) {
    const message = body?.message || body?.error || `Request failed with status ${response.status}`
    throw new Error(message)
  }

  return body
}

export async function apiRequest(path, { method = 'GET', query, body } = {}) {
  const headers = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (apiUsername || apiPassword) {
    headers.Authorization = `Basic ${btoa(`${apiUsername}:${apiPassword}`)}`
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  return parseResponse(response)
}
