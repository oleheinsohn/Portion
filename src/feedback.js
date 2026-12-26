import { keys, sum } from './nutrition.js'

export const goalNames = { kcal: 'Kalorienziel', p: 'Eiweißziel', c: 'Kohlenhydratziel', f: 'Fettziel' }

export function goalReached(total, goal) {
  return Number.isFinite(Number(goal)) && Number(goal) > 0 && total >= Number(goal)
}

// Compare the saved entry's date, never the currently visible day's totals.
export function entryFeedback(before, after, date) {
  const previous = before.entries.filter(entry => entry.date === date)
  const next = after.entries.filter(entry => entry.date === date)
  const known = new Set(before.entries.map(entry => entry.id))
  const oldTotal = sum(previous)
  const newTotal = sum(next)
  return {
    entryIds: next.filter(entry => !known.has(entry.id)).map(entry => entry.id),
    reached: keys.filter(key => !goalReached(oldTotal[key], after.goals[key]) &&
      goalReached(newTotal[key], after.goals[key])),
  }
}

// Delegated release feedback also covers controls rendered in dialogs and menus.
export function bindTapFeedback() {
  const active = new WeakMap()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const controls = 'button, a[href], summary, input:not([type=hidden]), select, textarea, [role=button], [role=switch]'
  function tap(event) {
    const control = event.target.closest?.(controls)
    if (!control || motion.matches || !control.animate ||
        control.matches(':disabled,[aria-disabled=true]') || control.closest('[inert]')) return
    active.get(control)?.cancel()
    // Individual scale leaves the control's own position/transform untouched.
    if (!globalThis.CSS?.supports?.('scale', '.97')) return
    active.set(control, control.animate(
      [{scale: '.97'}, {scale: '1.015', offset: .62}, {scale: '1'}],
      {duration: 210, easing: 'cubic-bezier(.22,.74,.24,1)'}
    ))
  }
  document.addEventListener('click', tap, true)
  return () => document.removeEventListener('click', tap, true)
}
