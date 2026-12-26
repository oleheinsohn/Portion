export const meals = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks']
export const macro = { p: 'Eiweiß', c: 'Kohlenhydrate', f: 'Fett' }
export const keys = ['kcal', 'p', 'c', 'f']
export const empty = {
  name: '',
  unit: 'g',
  qty: 100,
  kcal: '',
  p: '',
  c: '',
  f: '',
}
export const initial = {
  goals: { kcal: 2000, p: 100, c: 250, f: 67 },
  entries: [],
}
const formats = new Map()
export function fmt(n, d = 0) {
  if (!formats.has(d)) formats.set(d, new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }))
  return formats.get(d).format(Number(n))
}
export function day(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
export function shift(date, n) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return day(d)
}
export function calories(food) {
  return (Number(food.qty) * Number(food.kcal)) / 100
}
export function sum(items) {
  const total = { kcal: 0, p: 0, c: 0, f: 0 }
  for (const i of items)
    for (const k of keys) total[k] += (Number(i[k] || 0) * i.qty) / 100
  return total
}
export function gtin(code) {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false
  return (
    [...code]
      .reverse()
      .reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) %
      10 ===
    0
  )
}
export function toFood(item, code) {
  const n = item?.nutriments || {}
  const val = (k) =>
    n[k] != null && n[k] !== '' && Number.isFinite(+n[k]) && +n[k] >= 0
      ? +n[k]
      : ''
  const kj = val('energy-kj_100g') || val('energy_100g')
  const kcal = val('energy-kcal_100g')
  const unit = /\d\s*(ml|cl|l)\b/i.test(
    [item.quantity, item.serving_size].join(' '),
  )
    ? 'ml'
    : 'g'
  const qty = Number(item.serving_quantity)
  return {
    name: item.product_name_de || item.product_name || item.brands || '',
    brand: item.brands || '',
    unit,
    qty: qty > 0 && qty < 10000 ? qty : 100,
    kcal: kcal !== '' ? kcal : kj !== '' ? Math.round(kj / 4.184) : '',
    p: val('proteins_100g'),
    c: val('carbohydrates_100g'),
    f: val('fat_100g'),
    code,
    source: 'Open Food Facts',
  }
}
export async function lookup(code) {
  const base =
    'https://world.openfoodfacts.org/api/v2/product/' +
    code +
    '.json?fields=product_name_de,product_name,brands,nutriments,quantity,serving_size,serving_quantity'
  const urls = import.meta.env.DEV
    ? [base]
    : ['/api/product?code=' + code, base]
  for (const url of urls) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(11000) })
      if (r.status === 404) return null
      if (!r.ok) continue
      const data = await r.json()
      return data.product ? toFood(data.product, code) : null
    } catch {
      /* use the direct endpoint if the proxy fails */
    }
  }
  throw Error(
    'Open Food Facts ist gerade nicht erreichbar. Bitte versuche es erneut oder übernimm die Werte von der Packung.',
  )
}

// Older mobile browsers can provide secure random bytes without randomUUID.
export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  return Array.from(bytes, (b,i) =>
    ([4,6,8,10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0')
  ).join('')
}
