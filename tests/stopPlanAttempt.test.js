import test from 'node:test'
import assert from 'node:assert/strict'
import { beginPlan, finishPlan, savedPlan } from '../src/services/stopPlanAttempt.js'

test('uncertain retries retain the original plan and distinct attempts get new keys', () => {
  const values = new Map()
  const storage = {
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
  const fields = { tripId: 1, customerId: 4 }
  const first = beginPlan(storage, fields)
  assert.deepEqual(savedPlan(storage), first)
  assert.deepEqual(beginPlan(storage, { ...fields, customerId: 5 }), first)
  finishPlan(storage)
  assert.equal(savedPlan(storage), null)
  assert.notEqual(beginPlan(storage, fields).attemptKey, first.attemptKey)
})
