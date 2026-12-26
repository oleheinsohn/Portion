import { useLayoutEffect, useRef } from 'react'

const interactive = 'button,a,input,select,textarea,label,summary,video,canvas,[contenteditable],[role=button],[role=switch],[inert]'

// Let the browser own vertical scrolling unless a downward pull starts on free space.
export function useSwipeDismiss({root, panel, shade, disabled, view, onDismiss}) {
  const dismiss = useRef(onDismiss)
  useLayoutEffect(() => { dismiss.current = onDismiss })
  useLayoutEffect(() => {
    const host = root.current
    if (!host || disabled) return
    const surface = panel?.current || host
    const dim = shade?.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let drag = null
    let ignoreClick = false
    let spring, backdrop

    function reset(animate) {
      if (!drag?.locked) { drag = null; return }
      const transform = surface.style.transform
      const opacity = dim?.style.opacity
      surface.style.removeProperty('transform')
      dim?.style.removeProperty('opacity')
      if (animate && transform && !reduced.matches && surface.animate) {
        const options = {duration: 210, easing: 'cubic-bezier(.18,.8,.24,1)'}
        spring = surface.animate([{transform}, {transform: 'none'}], options)
        backdrop = dim?.animate([{opacity}, {opacity: 1}], options)
      }
      drag = null
    }
    function start(event) {
      ignoreClick = false
      if (event.touches && event.touches.length !== 1) return reset(true)
      if (!event.touches && (event.pointerType !== 'mouse' || event.button !== 0)) return
      const target = event.target
      if (host.inert || target.closest('dialog,[role=dialog]') !== host || target.closest(interactive)) return
      const handle = target.closest('.sheethead,.calTop') || target === host && !inside(event)
      if (!handle && surface.scrollTop > 1) return
      const point = event.touches?.[0] || event
      drag = {x:point.clientX, y:point.clientY, time:event.timeStamp, handle,
        touch:!!event.touches, distance:0, locked:false}
    }
    function inside(event) {
      const point = event.touches?.[0] || event
      const box = host.getBoundingClientRect()
      return point.clientX >= box.left && point.clientX <= box.right &&
        point.clientY >= box.top && point.clientY <= box.bottom
    }
    function move(event) {
      if (!drag || drag.touch !== !!event.touches) return
      const point = event.touches?.[0] || event
      const dy = point.clientY - drag.y
      const dx = Math.abs(point.clientX - drag.x)
      if (!drag.locked) {
        if (Math.max(dx, Math.abs(dy)) < 6) return
        if (dy < 1.3 * dx || dy <= 0 || (!drag.handle && surface.scrollTop > 1) ||
            !event.cancelable || host.inert) return reset(false)
        spring?.cancel()
        backdrop?.cancel()
        drag.locked = true
        ignoreClick = true
        drag.limit = Math.min(104, Math.max(60, surface.clientHeight * .16))
      }
      if (event.cancelable) event.preventDefault()
      drag.distance = Math.max(0, dy)
      if (reduced.matches) return
      surface.style.transform = 'translate3d(0,' + drag.distance + 'px,0)'
      if (dim) dim.style.opacity = Math.max(.2, 1 - drag.distance / Math.max(1, innerHeight))
    }
    function end(event) {
      if (!drag || drag.touch !== !!event.touches) return
      const {distance, locked, time, limit} = drag
      const flick = distance >= 42 && distance / Math.max(1, event.timeStamp - time) > .6
      if (!locked || host.inert || (distance < limit && !flick)) return reset(true)
      drag = null
      dismiss.current(distance)
    }
    function cancel() { reset(true) }
    function click(event) {
      if (ignoreClick && event.detail) {
        event.preventDefault()
        event.stopPropagation()
        ignoreClick = false
      }
    }

    // Only the open popup needs a non-passive touchmove listener.
    const listeners = [
      [host, 'touchstart', start, {passive:true}], [host, 'touchmove', move, {passive:false}],
      [host, 'touchend', end], [host, 'touchcancel', cancel],
      [host, 'pointerdown', start], [window, 'pointermove', move], [window, 'pointerup', end],
      [window, 'blur', cancel], [host, 'click', click, true],
    ]
    for (const [node, type, fn, options] of listeners) node.addEventListener(type, fn, options)
    return () => {
      for (const [node, type, fn, options] of listeners) node.removeEventListener(type, fn, options)
      reset(false)
      spring?.cancel()
      backdrop?.cancel()
    }
  }, [root, panel, shade, disabled, view])
}
