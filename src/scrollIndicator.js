import { useLayoutEffect, useRef } from 'react'

// One stationary indicator for all panels. Native scrolling and scrollTop stay on each panel.
export function useScrollIndicator(track, page) {
  const rail = useRef(null)
  const thumb = useRef(null)
  const idle = useRef(null)
  const sliding = useRef(false)
  const mouse = useRef(null)
  const pending = useRef(false)

  function measure(panel) {
    const range = panel.scrollHeight - panel.clientHeight
    const height = rail.current.clientHeight
    if (range <= 0 || !height) return null
    const size = Math.min(height, Math.max(28, height * panel.clientHeight / panel.scrollHeight))
    const travel = height - size
    const offset = travel * Math.max(0, Math.min(1, panel.scrollTop / range))
    return {size, travel, range, offset}
  }
  function show(panel) {
    if (panel !== track.current.children[page]) return
    if (sliding.current) {
      pending.current = true
      return
    }
    const bar = thumb.current
    const rect = measure(panel)
    clearTimeout(idle.current)
    if (!rect) {
      bar.classList.remove('visible')
      return
    }
    bar.style.height = rect.size + 'px'
    bar.style.transform = 'translate3d(0,' + rect.offset + 'px,0)'
    bar.classList.add('visible')
    if (!mouse.current) idle.current = setTimeout(() => bar.classList.remove('visible'), 650)
  }

  // Capture an in-progress idle fade once. The pager then supplies every animation frame.
  function begin() {
    clearTimeout(idle.current)
    sliding.current = true
    pending.current = false
    const bar = thumb.current
    const opacity = Number(getComputedStyle(bar).opacity)
    bar.style.transition = 'none'
    bar.style.opacity = opacity
    bar.classList.remove('visible')
    return opacity
  }
  function fade(opacity) {
    thumb.current.style.opacity = opacity
  }
  function finish() {
    sliding.current = false
    const bar = thumb.current
    clearTimeout(idle.current)
    bar.classList.remove('visible')
    bar.style.removeProperty('opacity')
    bar.style.removeProperty('transition')
    if (pending.current) {
      pending.current = false
      show(track.current.children[page])
    }
  }
  useLayoutEffect(() => {
    const panel = track.current.children[page]
    const observer = new ResizeObserver(() => {
      if (!sliding.current && thumb.current.classList.contains('visible')) show(panel)
    })
    observer.observe(panel)
    observer.observe(panel.firstElementChild)
    return () => {
      observer.disconnect()
      clearTimeout(idle.current)
      mouse.current = null
    }
  }, [page, track])

  // The rail never intercepts wheel or touch input. Mouse users can still grab the thumb.
  function nearEdge(e) {
    return e.pointerType === 'mouse' && !sliding.current &&
      e.clientX >= window.innerWidth - 12 && rail.current.clientHeight > 0
  }
  function press(e) {
    if (e.button !== 0 || !nearEdge(e)) return
    const panel = track.current.children[page]
    const rect = measure(panel)
    if (!rect || !rect.travel) return
    const y = e.clientY - rail.current.getBoundingClientRect().top
    const grip = y - rect.offset
    mouse.current = {id:e.pointerId, grip:grip >= 0 && grip <= rect.size ? grip : rect.size / 2}
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    move(e)
  }
  function move(e) {
    if (e.pointerType !== 'mouse') return
    const panel = track.current.children[page]
    if (mouse.current?.id === e.pointerId) {
      const rect = measure(panel)
      if (!rect?.travel) return
      const y = e.clientY - rail.current.getBoundingClientRect().top - mouse.current.grip
      panel.scrollTop = y * rect.range / rect.travel
    } else if (!nearEdge(e)) return
    show(panel)
  }
  function release(e) {
    if (mouse.current?.id !== e.pointerId) return
    mouse.current = null
    show(track.current.children[page])
  }
  return {rail, thumb, begin, fade, finish, show, press, move, release}
}
