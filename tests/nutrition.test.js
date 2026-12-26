import test from 'node:test'
import assert from 'node:assert/strict'
import { gtin, calories, toFood, shift, sum } from '../src/nutrition.js'
import { foods } from '../src/food.js'
import { readFileSync } from 'node:fs'
test('GTIN Prüfziffern und Länge', () => {
  for (const id of [
    '4008400404127',
    '3017620422003',
    '96385074',
    '036000291452',
    '04008400404127',
  ])
    assert.equal(gtin(id), true, id)
  for (const id of ['3017620422004', 'Hallo', '12345', '-00000000'])
    assert.equal(gtin(id), false)
})
test('Energie in kJ, ml und fehlende Werte', () => {
  const f = toFood(
    { quantity: '0,5 l', nutriments: { 'energy-kj_100g': 418.4, fat_100g: 0 } },
    '',
  )
  assert.equal(f.unit, 'ml')
  assert.equal(f.kcal, 100)
  assert.equal(f.f, 0)
  assert.equal(f.p, '')
  assert.equal(toFood({ nutriments: { 'energy-kcal_100g': 0 } }, '').kcal, 0)
})
test('Portionen und Summen', () => {
  const apple = foods.find((f) => f.name === 'Apfel')
  assert.equal(calories({ ...apple, qty: 150 }), 78)
  assert.equal(
    sum([
      { ...apple, qty: 150 },
      { ...apple, qty: 50 },
    ]).kcal,
    104,
  )
})
test('Jahreswechsel, Schaltjahr, Zeitumstellung', () => {
  assert.equal(shift('2026-01-01', -1), '2025-12-31')
  assert.equal(shift('2024-02-28', 1), '2024-02-29')
  assert.equal(shift('2026-03-29', 1), '2026-03-30')
})
test('KI-Zuordnung und Nährwerttabellen', () => {
  assert.equal(
    readFileSync('public/labels-v1.bin').length,
    (foods.length + 7) * 512 * 4,
  )
  const db = JSON.parse(readFileSync('public/bls.json'))
  assert.equal(db.length, 7090)
  assert.ok(
    foods.every(
      (f) => f.qty > 0 && f.kcal >= 0 && f.p >= 0 && f.c >= 0 && f.f >= 0,
    ),
  )
})
