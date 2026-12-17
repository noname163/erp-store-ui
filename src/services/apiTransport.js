const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export function apiUrl(path) {
  return new URL(base + path, window.location.origin)
}

export async function readJson(response) {
  const text = await response.text()
  if (!text.trim()) return null
  try {
    return JSON.parse(text)
  } catch {
    const error = new Error(`Expected a JSON API response (HTTP ${response.status})`)
    error.status = response.status
    throw error
  }
}
