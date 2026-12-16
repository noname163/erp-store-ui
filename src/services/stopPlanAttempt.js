const storageKey = 'bread.stop.plan.attempt'

export function savedPlan(storage) {
  const record = storage.getItem(storageKey)
  return record ? JSON.parse(record) : null
}

export function beginPlan(storage, fields) {
  const previous = savedPlan(storage)
  if (previous) return previous
  const attempt = { ...fields, attemptKey: crypto.randomUUID() }
  storage.setItem(storageKey, JSON.stringify(attempt))
  return attempt
}

export function finishPlan(storage) {
  storage.removeItem(storageKey)
}
