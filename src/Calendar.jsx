import { useSwipeDismiss } from './useSwipeDismiss'
import React,{useState,useRef,useLayoutEffect,useMemo} from 'react'
import {createPortal} from 'react-dom'
import {CalendarDays,ChevronLeft,ChevronRight,X,ChevronDown} from 'lucide-react'
import {day,shift} from './nutrition'

const min='1900-01-01', max='9999-12-31'
const parse=s=>new Date(s+'T12:00:00')
const full=new Intl.DateTimeFormat('de-DE',{dateStyle:'full'})
const months=Array.from({length:12},(_,i)=>new Date(2026,i,1).toLocaleString('de-DE',{month:'long'}))
const within=d=>d.getFullYear()>=1900 && d.getFullYear()<=9999

export function DatePicker({date,setDate,entries,field=false}) {
  const [open,show]=useState(false)
  const anchor=useRef(null)
  const today=day()
  const rel=date===today?'Heute':date===shift(today,-1)?'Gestern':date===shift(today,1)?'Morgen':''
  const text=field?date.split('-').reverse().join('.'):
    (rel?rel+', ':'')+parse(date).toLocaleDateString('de-DE',{day:'numeric',month:rel?'short':'numeric',year:rel?undefined:'numeric'})
  const trigger=<button ref={anchor} type="button" className={field?'dateField':'dayinput'} aria-label={'Datum auswählen: '+full.format(parse(date))}
    aria-haspopup="dialog" aria-expanded={open} onClick={()=>show(!open)}>
    <CalendarDays size={17}/><span key={date}>{text}</span>
  </button>
  return <>
    {field?<label>Datum{trigger}</label>:<div className="daynav">
      <button disabled={date<=min} aria-label="Vorheriger Tag" onClick={()=>setDate(shift(date,-1))}><ChevronLeft/></button>
      {trigger}
      <button disabled={date>=max} aria-label="Nächster Tag" onClick={()=>setDate(shift(date,1))}><ChevronRight/></button>
    </div>}
    {open&&createPortal(<Calendar anchor={anchor.current} date={date} entries={entries} today={today}
      close={()=>show(false)} pick={v=>{setDate(v);show(false)}}/>,anchor.current.closest('dialog') || document.body)}
  </>
}

function Calendar({anchor,date,today,entries,close,pick}) {
  const [cursor,go]=useState(date)
  const [jump,toggle]=useState(false)
  const ref=useRef(null), focusDay=useRef(true)
  useSwipeDismiss({root:ref, onDismiss:distance => {
    const panel = ref.current
    if (!panel.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    panel.inert = true
    const exit = panel.animate([
      {transform: panel.style.transform, opacity: 1},
      {transform: 'translateY(' + (distance + 70) + 'px)', opacity: 0}
    ], {duration: 160, easing: 'ease-out', fill: 'forwards'})
    exit.onfinish = close
  }})
  const marked=useMemo(()=>new Set(entries.map(e=>e.date)),[entries])
  const d=parse(cursor), y=d.getFullYear(), m=d.getMonth()
  const first=new Date(y,m,1,12)
  const offset=(first.getDay()+6)%7
  const days=new Date(y,m+1,0).getDate()
  function month(year,index) {
    const next=new Date(year,index,Math.min(d.getDate(),new Date(year,index+1,0).getDate()),12)
    if(within(next))go(day(next))
  }
  useLayoutEffect(()=>{
    const panel=ref.current
    const viewport=window.visualViewport
    function position() {
      const box=anchor.getBoundingClientRect()
      const left=(viewport?.offsetLeft||0)+10
      const top=(viewport?.offsetTop||0)+10
      const right=left+(viewport?.width||innerWidth)-20
      const bottom=top+(viewport?.height||innerHeight)-20
      const below=bottom-box.bottom-8, above=box.top-top-8
      const up=below<panel.firstElementChild.offsetHeight && above>below
      const available=up?above:below
      panel.style.maxWidth=Math.max(0,right-left)+'px'
      panel.style.maxHeight=Math.min(bottom-top,Math.max(260,available))+'px'
      const x=box.left+(box.width-panel.offsetWidth)/2
      const y=up?box.top-8-panel.offsetHeight:box.bottom+8
      panel.style.left=Math.max(left,Math.min(x,right-panel.offsetWidth))+'px'
      panel.style.top=Math.max(top,Math.min(y,bottom-panel.offsetHeight))+'px'
    }
    function outside(e) {
      if(!panel.contains(e.target) && !anchor.contains(e.target))close()
    }
    function escape(e) {
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        close()
      }
    }
    function scroll(e) {
      if(e.target instanceof Element && e.target.contains(anchor))close()
    }
    position()
    const observer=new ResizeObserver(position)
    observer.observe(panel.firstElementChild)
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside,true)
    document.addEventListener('keydown',escape,true)
    document.addEventListener('scroll',scroll,true)
    window.addEventListener('resize',position)
    viewport?.addEventListener('resize',position)
    viewport?.addEventListener('scroll',position)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside,true)
      document.removeEventListener('keydown',escape,true)
      document.removeEventListener('scroll',scroll,true)
      window.removeEventListener('resize',position)
      viewport?.removeEventListener('resize',position)
      viewport?.removeEventListener('scroll',position)
      if(panel.contains(document.activeElement))anchor.focus({preventScroll:true})
    }
  },[anchor])
  useLayoutEffect(()=>{
    if(focusDay.current)ref.current.querySelector('[tabindex="0"]')?.focus({preventScroll:true})
    focusDay.current=false
  },[cursor])
  function keys(e) {
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}[e.key]
    if(!delta && !['PageUp','PageDown'].includes(e.key))return
    e.preventDefault()
    focusDay.current=true
    if(!delta)return month(y,m+(e.key==='PageUp'?-1:1))
    const next=new Date(y,m,d.getDate()+delta,12)
    if(within(next))go(day(next))
  }
  return <div className="calendar" role="dialog" ref={ref} aria-label="Datum auswählen"
    onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
    <div className="calInner">
      <div className="calTop"><span><CalendarDays size={17}/> Datum auswählen</span>
        <button aria-label="Kalender schließen" onClick={close}><X size={18}/></button></div>
      <div className="calMonth">
        <button aria-label="Vorheriger Monat" disabled={y===1900&&m===0} onClick={()=>month(y,m-1)}><ChevronLeft/></button>
        <button aria-expanded={jump} aria-live="polite" onClick={()=>toggle(!jump)}>{months[m]} {y}<ChevronDown size={16}/></button>
        <button aria-label="Nächster Monat" disabled={y===9999&&m===11} onClick={()=>month(y,m+1)}><ChevronRight/></button>
      </div>
      {jump&&<div className="calJump">
        <select aria-label="Monat" value={m} onChange={e=>month(y,+e.target.value)}>
          {months.map((s,i)=><option key={s} value={i}>{s}</option>)}
        </select>
        <input aria-label="Jahr" type="number" min="1900" max="9999" defaultValue={y}
          onChange={e=>{if(e.target.value.length===4)month(+e.target.value,m)}}/>
      </div>}
      <div className="calGrid calWeek">{['Mo','Di','Mi','Do','Fr','Sa','So'].map(s=><span key={s}>{s}</span>)}</div>
      <div className="calGrid calDates" key={y+'-'+m} onKeyDown={keys}>
        {Array.from({length:Math.ceil((offset+days)/7)*7},(_,i)=>{
          const v=new Date(y,m,i-offset+1,12)
          if(!within(v))return <span key={i}/>
          const iso=day(v), has=marked.has(iso)
          return <button key={iso} tabIndex={cursor===iso?0:-1} className={v.getMonth()===m?'':'outside'}
            aria-pressed={iso===date} aria-current={iso===today?'date':undefined}
            aria-label={full.format(v)+(has?', mit Einträgen':'')} onClick={()=>pick(iso)}>
            {v.getDate()}{has&&<i/>}
          </button>
        })}
      </div>
      <div className="calFoot"><span><i/> Mit Einträgen</span><button onClick={()=>pick(today)}>Heute</button></div>
    </div>
  </div>
}
