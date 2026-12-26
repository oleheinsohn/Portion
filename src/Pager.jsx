import React, { useLayoutEffect, useRef } from 'react'
import { useScrollIndicator } from './scrollIndicator'

// All panels share one coordinate system. Never reorder them during a gesture.
export function Pager({page, count, onChange, children, motion, marker}) {
  const reduced = () => motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const track = useRef(null)
  const indicator = useScrollIndicator(track, page)
  const drag = useRef(null)
  const position = useRef(page)
  const animation = useRef(null)
  const blockTap = useRef(false)

  function paint(value) {
    position.current = value
    // Draw both elements on the same frame, including reversals and cancelled swipes.
    const tab = Math.max(0, Math.min(count - 1, value))
    if (marker.current) marker.current.style.transform = 'translate3d(' + tab * 100 + '%,0,0)'
    track.current.style.transform = 'translate3d(' + (-100 * value) + '%,0,0)'
  }
  function stop() {
    cancelAnimationFrame(animation.current)
    animation.current = null
  }
  function settle(target) {
    stop()
    const from = position.current
    const delta = target - from
    if (reduced() || Math.abs(delta) < .001) {
      paint(target)
      indicator.finish()
      return
    }
    const opacity = indicator.begin()
    const duration = 139 + 201 * Math.min(1, Math.abs(delta))
    let start
    function step(time) {
      start ??= time
      const t = Math.min(1, (time - start) / duration)
      // Glide from the release position and ease out at the destination.
      const progress = 1 - (1 - t) ** 3 * (1 + t)
      paint(from + delta * progress)
      if (opacity) indicator.fade(opacity * (1 - progress))
      if (t < 1) animation.current = requestAnimationFrame(step)
      else {
        animation.current = null
        indicator.finish()
      }
    }
    animation.current = requestAnimationFrame(step)
  }
  useLayoutEffect(() => {
    drag.current = null
    settle(page)
    return stop
  }, [page, motion])

  function start(e) {
    blockTap.current = false
    if (!e.isPrimary) return end(e, true)
    if (e.pointerType === 'mouse') return indicator.press(e)
    if (e.target.closest('input,textarea,select,summary,a,[contenteditable]') ||
        e.clientX < 18 || e.clientX > innerWidth - 18) return
    drag.current = {id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp,
      width:track.current.offsetWidth, distance:0}
  }
  function move(e) {
    if (e.pointerType === 'mouse') return indicator.move(e)
    const g = drag.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.locked) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return
      if (Math.abs(dx) < Math.abs(dy) * 1.35) {
        drag.current = null
        return
      }
      stop()
      g.origin = position.current
      g.opacity = indicator.begin()
      g.locked = true
      blockTap.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    // When a swipe interrupts the glide, continue toward the next visible panel.
    const next = dx < 0 ? Math.floor(g.origin + .01) + 1 : Math.ceil(g.origin - .01) - 1
    g.target = Math.max(0, Math.min(count - 1, next))
    g.distance = Math.min(Math.abs(dx), g.width)
    if (g.opacity) indicator.fade(g.opacity * (1 - g.distance / g.width))
    const raw = g.origin - Math.sign(dx) * g.distance / g.width
    const bound = Math.max(0, Math.min(count - 1, raw))
    const excess = (raw - bound) * g.width
    paint(bound + 32 * Math.tanh(excess / 170) / g.width)
  }
  function end(e, cancel = false) {
    if (e.pointerType === 'mouse') return indicator.release(e)
    const g = drag.current
    if (!g || (!cancel && g.id !== e.pointerId)) return
    drag.current = null
    if (!g.locked) return
    const flick = g.distance > 36 && g.distance / Math.max(1,e.timeStamp-g.time) > .48
    if (!cancel && (g.distance > g.width * .23 || flick)) {
      if (g.target === page) settle(page)
      else onChange(g.target)
    } else settle(page)
  }

  return <main className="pager" onPointerDown={start} onPointerMove={move}
    onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)}
    onLostPointerCapture={e=>{if(e.target === e.currentTarget) end(e,true)}}
    onClickCapture={e=>{
      if (blockTap.current && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      blockTap.current = false
    }}>
    <div ref={track} className="pageTrack">
      {Array.from({length:count}, (_,i) =>
        <div key={i} className="pagePanel" onScroll={e=>indicator.show(e.currentTarget)} inert={i !== page} aria-hidden={i !== page}>
          <div className="wrap pageContent">{children(i)}</div>
        </div>)}
    </div>
    <div className="scrollRail" ref={indicator.rail} aria-hidden="true">
      <div className="scrollThumb" ref={indicator.thumb}/>
    </div>
  </main>
}
