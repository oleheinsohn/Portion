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
  const today=day()
  const rel=date===today?'Heute':date===shift(today,-1)?'Gestern':date===shift(today,1)?'Morgen':''
  const text=field?date.split('-').reverse().join('.'):
    (rel?rel+', ':'')+parse(date).toLocaleDateString('de-DE',{day:'numeric',month:rel?'short':'numeric',year:rel?undefined:'numeric'})
  const trigger=<button type="button" className={field?'dateField':'dayinput'} aria-label={'Datum auswählen: '+full.format(parse(date))}
    aria-haspopup="dialog" aria-expanded={open} onClick={()=>show(true)}>
    <CalendarDays size={17}/><span key={date}>{text}</span>
  </button>
  return <>
    {field?<label>Datum{trigger}</label>:<div className="daynav">
      <button disabled={date<=min} aria-label="Vorheriger Tag" onClick={()=>setDate(shift(date,-1))}><ChevronLeft/></button>
      {trigger}
      <button disabled={date>=max} aria-label="Nächster Tag" onClick={()=>setDate(shift(date,1))}><ChevronRight/></button>
    </div>}
    {open&&createPortal(<Calendar date={date} entries={entries} today={today}
      close={()=>show(false)} pick={v=>{setDate(v);show(false)}}/>,document.body)}
  </>
}

function Calendar({date,today,entries,close,pick}) {
  const [cursor,go]=useState(date)
  const [jump,toggle]=useState(false)
  const ref=useRef(null), focusDay=useRef(true)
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
    const dialog=ref.current, old=document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow='hidden'
    return ()=>{dialog.close();document.body.style.overflow=old}
  },[])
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
  return <dialog className="calendar" ref={ref} aria-label="Datum auswählen"
    onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}
    onClick={e=>{e.stopPropagation();if(e.target===ref.current)close()}}>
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
  </dialog>
}
