import test from 'node:test'
import assert from 'node:assert/strict'
import { entryFeedback, goalReached } from '../src/feedback.js'

const date = '2026-12-26'
const goals = { kcal: 400, p: 20, c: 40, f: 15 }
const food = (id, when = date, qty = 100) => ({ id, date: when, qty, kcal: 200, p: 10, c: 20, f: 7.5 })
const diary = (...entries) => ({ goals, entries })

test('Eintrag und alle vier Ziele werden genau beim Erreichen erkannt', () => {
  const before = diary(food('a'))
  const after = diary(food('a'), food('b'))
  assert.deepEqual(entryFeedback(before, after, date), {entryIds: ['b'], reached: ['kcal','p','c','f']})
  assert.deepEqual(entryFeedback(after, diary(...after.entries, food('c')), date), {entryIds: ['c'], reached: []})
})
test('Datumsgrenzen, Korrekturen und ungültige Ziele', () => {
  const before = diary(food('a', '2026-12-25', 200), food('b'))
  assert.deepEqual(entryFeedback(before, diary(...before.entries, food('c', '2026-12-25')), '2026-12-25'), {entryIds: ['c'], reached: []})
  assert.deepEqual(entryFeedback(before, diary(food('a', '2026-12-25', 200), food('b', date, 200)), date), {entryIds: [], reached: ['kcal','p','c','f']})
  assert.equal(goalReached(100, 0), false)
  assert.equal(goalReached(99, 100), false)
  assert.equal(goalReached(100, 100), true)
})
