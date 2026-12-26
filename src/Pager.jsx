import React, { useLayoutEffect, useRef } from 'react'

// All panels share one coordinate system. Never reorder them during a gesture.
export function Pager({page, count, onChange, children, motion}) {
  const reduced = () => motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const track = useRef(null)
  const drag = useRef(null)
  const position = useRef(page)
  const animation = useRef(null)
  const blockTap = useRef(false)

  function paint(value) {
    position.current = value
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
    if (reduced() || Math.abs(delta) < .001) return paint(target)
    const duration = 139 + 201 * Math.min(1, Math.abs(delta))
    let start
    function step(time) {
      start ??= time
      const t = Math.min(1, (time - start) / duration)
      // Glide from the release position and ease out at the destination.
      const progress = 1 - (1 - t) ** 3 * (1 + t)
      paint(from + delta * progress)
      if (t < 1) animation.current = requestAnimationFrame(step)
      else animation.current = null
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
    if (e.pointerType === 'mouse' ||
        e.target.closest('input,textarea,select,summary,a,[contenteditable]') ||
        e.clientX < 18 || e.clientX > innerWidth - 18) return
    drag.current = {id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp,
      width:track.current.offsetWidth, distance:0}
  }
  function move(e) {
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
      g.locked = true
      blockTap.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const next = page - Math.sign(dx)
    g.target = next >= 0 && next < count && next !== page ? next : null
    g.distance = Math.min(Math.abs(dx), g.width)
    const distance = g.target == null ? Math.min(32, g.distance * .14) : g.distance
    paint(g.origin - Math.sign(dx) * distance / g.width)
  }
  function end(e, cancel = false) {
    const g = drag.current
    if (!g || (!cancel && g.id !== e.pointerId)) return
    drag.current = null
    if (!g.locked) return
    const flick = g.distance > 36 && g.distance / Math.max(1,e.timeStamp-g.time) > .48
    if (!cancel && g.target != null && (g.distance > g.width * .23 || flick)) {
      onChange(g.target)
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
        <div key={i} className="pagePanel" inert={i !== page} aria-hidden={i !== page}>
          <div className="wrap pageContent">{children(i)}</div>
        </div>)}
    </div>
  </main>
}
