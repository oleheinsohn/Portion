import { keys, sum } from './nutrition.js'

export const goalNames = { kcal: 'Kalorienziel', p: 'Eiweißziel', c: 'Kohlenhydratziel', f: 'Fettziel' }

export function goalReached(total, goal) {
  const target = Number(goal)
  // Decimal portions can add up to a few floating-point units below the goal.
  return Number.isFinite(target) && target > 0 && total >= target - Number.EPSILON * target * 8
}

// Compare the saved entry's date, never the currently visible day's totals.
export function entryFeedback(before, after, date) {
  const previous = before.entries.filter(entry => entry.date === date)
  const next = after.entries.filter(entry => entry.date === date)
  const known = new Set(before.entries.map(entry => entry.id))
  const oldTotal = sum(previous)
  const newTotal = sum(next)
  return {
    from: oldTotal,
    entryIds: next.filter(entry => !known.has(entry.id)).map(entry => entry.id),
    reached: keys.filter(key => !goalReached(oldTotal[key], after.goals[key]) &&
      goalReached(newTotal[key], after.goals[key])),
  }
}

// Keep the tap visible even when its button disappears in the same frame.
function ripple(x, y, dialog) {
  const pulse = document.createElement('span')
  pulse.className = 'tapPulse'
  pulse.setAttribute('aria-hidden', 'true')
  pulse.style.left = x + 'px'
  pulse.style.top = y + 'px'
  const host = dialog?.open && !dialog.inert ? dialog : document.body
  host.append(pulse)
  const remove = () => pulse.remove()
  pulse.addEventListener('animationend', remove, { once: true })
  pulse.addEventListener('animationcancel', remove, { once: true })
  // A browser can suppress the animation after a motion preference change.
  setTimeout(remove, 550)
}

export function bindTapFeedback() {
  const active = new WeakMap()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const controls = 'button, a[href], summary, input:not([type=hidden]), select, textarea, [role=button], [role=switch]'
  const scale = globalThis.CSS?.supports?.('scale', '.97')
  let start
  function press(event) {
    start = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null
  }
  function cancel() { start = null }
  function tap(event) {
    const origin = start
    start = null
    if (motion.matches || event.target.closest?.('[inert], :disabled, [aria-disabled=true]')) return
    if (event.detail && !origin) return
    if (event.detail && origin) {
      const {clientX:x, clientY:y} = event
      if (Math.hypot(x - origin[0], y - origin[1]) > 10) return
      const dialog = event.target.closest?.('dialog')
      requestAnimationFrame(() => { if (!motion.matches) ripple(x, y, dialog) })
    }
    const control = event.target.closest?.(controls)
    if (!control?.animate) return
    const previous = active.get(control)
    const startScale = previous?.playState === 'running' && scale
      ? getComputedStyle(control).scale : '.97'
    previous?.cancel()
    // Older browsers can fade without disturbing position or existing transforms.
    const frames = scale
      ? [{scale: startScale}, {scale: '1.009', offset: .6}, {scale: '1'}]
      : [{opacity: .68}, {opacity: 1}]
    active.set(control, control.animate(frames,
      {duration: 210, easing: 'cubic-bezier(.22,.74,.24,1)'}
    ))
  }
  document.addEventListener('pointerdown', press, true)
  document.addEventListener('pointercancel', cancel, true)
  document.addEventListener('click', tap, true)
  return () => {
    document.removeEventListener('pointerdown', press, true)
    document.removeEventListener('pointercancel', cancel, true)
    document.removeEventListener('click', tap, true)
  }
}
