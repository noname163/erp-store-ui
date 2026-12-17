import { apiUrl, readJson } from './apiTransport'

function buildUrl(path, query) {
  const url = apiUrl(path)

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
  const body = await readJson(response)

  if (!response.ok) {
    const message = body?.message || body?.error || `Request failed with status ${response.status}`
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return body
}

export async function apiRequest(path, { method = 'GET', query, body, signal } = {}) {
  const headers = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    signal,
    credentials: 'same-origin',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  return parseResponse(response)
}
