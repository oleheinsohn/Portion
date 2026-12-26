import React, { useLayoutEffect, useRef, useState } from 'react'

const shift = x => 'translate3d(' + x + 'px,0,0)'

// Keep only the active page and its temporary neighbour mounted.
export function Pager({page, count, onChange, children, motion}) {
  const reduced = () => motion !== 'slide' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const track = useRef(null)
  const drag = useRef(null)
  const offset = useRef(0)
  const animation = useRef(null)
  const blockTap = useRef(false)
  const [neighbor, show] = useState(null)
  const [previous, remember] = useState(page)
  if (previous !== page) {
    remember(page)
    show(previous)
  }

  function settle(from) {
    const el = track.current
    animation.current?.cancel()
    animation.current = null
    offset.current = 0
    el.style.transform = ''
    if (reduced() || Math.abs(from) < 1) {
      if (reduced() && from && el.animate) el.animate([{opacity:.68},{opacity:1}], {duration:150})
      show(null)
      return
    }
    const distance = Math.min(1, Math.abs(from) / el.offsetWidth)
    const duration = Math.round(200 + 240 * distance)
    // Paint the starting position before moving the two adjacent panels.
    let frame, timer
    function cleanup() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      el.removeEventListener('transitionend', finish)
      el.style.removeProperty('transition')
      el.style.removeProperty('transform')
    }
    function finish(event) {
      if (event && (event.target !== el || event.propertyName !== 'transform')) return
      cleanup()
      animation.current = null
      show(null)
    }
    animation.current = {cancel:cleanup}
    el.style.transform = shift(from)
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        el.addEventListener('transitionend', finish)
        el.style.setProperty('transition', 'transform ' + duration + 'ms cubic-bezier(.25,.68,.26,1)', 'important')
        el.style.transform = shift(0)
        timer = setTimeout(finish, duration + 100)
      })
    })
  }
  useLayoutEffect(() => () => animation.current?.cancel(), [])

  const last = useRef(page)
  useLayoutEffect(() => {
    const direction = Math.sign(page - last.current)
    if (!direction) return
    last.current = page
    drag.current = null
    const el = track.current
    const outgoing = el.querySelector('[inert]')
    if (outgoing) outgoing.style.top = -window.scrollY + 'px'
    window.scrollTo(0, 0)
    settle(direction * el.offsetWidth + offset.current)
  }, [page])

  function start(e) {
    blockTap.current = false
    if (!e.isPrimary) return end(e, true)
    if (e.pointerType === 'mouse' || animation.current ||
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
      g.locked = true
      blockTap.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const next = page - Math.sign(dx)
    g.target = next >= 0 && next < count && next !== page ? next : null
    g.distance = Math.min(Math.abs(dx), g.width)
    if (reduced()) return
    if (g.visible !== g.target) {
      g.visible = g.target
      show(g.target)
    }
    const distance = g.target == null ? Math.min(32, g.distance * .14) : g.distance
    offset.current = Math.sign(dx) * distance
    track.current.style.transform = shift(offset.current)
  }
  function end(e, cancel = false) {
    const g = drag.current
    if (!g || (!cancel && g.id !== e.pointerId)) return
    drag.current = null
    if (!g.locked) return
    const flick = g.distance > 36 && g.distance / Math.max(1,e.timeStamp-g.time) > .48
    if (!cancel && g.target != null && (g.distance > g.width * .23 || flick)) {
      onChange(g.target)
    } else settle(offset.current)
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
      {[page, neighbor].map(i=> i == null ? null :
        <div key={i} className="pagePanel" inert={i !== page} aria-hidden={i !== page}
          style={i === page ? undefined : {left: Math.sign(i-page)*100+'%', top:window.scrollY}}>
          <div className="wrap pageContent">{children(i)}</div>
        </div>)}
    </div>
  </main>
}
