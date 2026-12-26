import {newId,keys} from './nutrition.js'

export function serving(food, chosenMeal) {
  const {id, basis, ...copy} = food
  copy.meal = chosenMeal ?? copy.meal
  if (basis === 'portion') {
    for (const k of keys) {
      if (copy[k] !== '') copy[k] = copy[k] * 100 / copy.qty
    }
  }
  return copy
}
export function addServing(food, date, chosenMeal) {
  return {...serving(food, chosenMeal), date, id:newId()}
}
export function mergeFoods(current = [], incoming = []) {
  const known = new Set(current.map(food => food.id))
  return [...current, ...incoming.filter(food => !known.has(food.id))]
}
