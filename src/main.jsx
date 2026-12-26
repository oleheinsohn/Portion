import {DatePicker} from './Calendar'
import { Pager } from './Pager'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  ChartNoAxesColumn,
  Settings2,
  Settings,
  UserRound,
  ShieldCheck,
  Flame,
  Target,
  Utensils,
  ChevronLeft,
  ChevronRight,
  Plus,
  ScanBarcode,
  Camera,
  Search,
  Beef,
  Wheat,
  Droplet,
  Check,
  Sparkles,
  Salad,
  Pencil,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import './ui.css'
import { Sheet, FoodSearch } from './forms'
import { Corners } from './scanners'
import {
  sum,
  fmt,
  day,
  shift,
  meals,
  macro,
  initial,
  calories,
} from './nutrition'

import {addServing,mergeFoods} from './favorites.js'
import {bindTapFeedback, entryFeedback, goalNames, goalReached} from './feedback.js'
import {Session} from './accounts'
import {guestKey,guestData,loadDiary,persistDiary,client} from './account'
const tabs = [
  ['Tagebuch', BookOpen],
  ['Statistik', ChartNoAxesColumn],
  ['Lebensmittel', Salad],
]
const macroIcons = { p: Beef, c: Wheat, f: Droplet }
const mealNow = () => {
  const h = new Date().getHours()
  return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3
}
// Animate only the changed number, without redrawing the entire diary each frame.
function Amount({ value, digits = 0, feedback, nutrient }) {
  const ref = useRef(null)
  const previous = feedback?.from[nutrient]
  const text = fmt(value, digits)
  React.useLayoutEffect(() => {
    const el = ref.current
    el.textContent = text
    if (previous == null || previous === value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    const duration = feedback.delay + 430
    let frame
    function step(time) {
      const progress = Math.max(0, Math.min(1, (time - start - feedback.delay) / 430))
      const next = progress === 1 ? text : fmt(value + (previous - value) * (1 - progress) ** 3, digits)
      if (el.textContent !== next) el.textContent = next
      if (time - start < duration) frame = requestAnimationFrame(step)
    }
    step(start)
    return () => cancelAnimationFrame(frame)
  }, [value, previous, text, digits, feedback])
  return <span className="amountValue"><span aria-hidden="true" ref={ref}/><span className="amountFinal">{text}</span></span>
}

function Balance({ goals, total, edit, feedback }) {
  const reached = goalReached(total.kcal, goals.kcal)
  const celebrate = feedback?.reached.includes('kcal')
  const diff = Math.round(goals.kcal - total.kcal),
    pct = Math.min(1, total.kcal / goals.kcal)
  return (
    <section className={'balance' + (celebrate ? ' goalCelebration' : '')} data-goal-reached={reached}>
      <svg
        className="lines"
        viewBox="0 0 600 260"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={
              'M ' +
              (300 + i * 14) +
              ' 290 Q 425 ' +
              (235 - i * 9) +
              ' 560 ' +
              (230 - i * 9) +
              ' T 680 0'
            }
          />
        ))}
      </svg>
      <div className="ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="89" className="track" />
          <circle
            cx="100"
            cy="100"
            r="89"
            strokeDasharray="1 9.16"
            className="ticks"
          />
          <circle
            cx="100"
            cy="100"
            r="89"
            pathLength="100"
            strokeDasharray={pct * 100 + ' 100'}
            strokeLinecap="round"
            className={'arc ' + (diff < 0 ? 'over' : '')}
            transform="rotate(-90 100 100)"
          />
        </svg>
        <Flame className="flame" fill="currentColor" />
        <b key={diff}>{fmt(Math.abs(diff))}</b>
        <span>{diff < 0 ? 'kcal über Ziel' : 'kcal übrig'}</span>
      </div>
      <div className="balanceText">
        <div>
          <span className="statIcon">
            <Utensils />
          </span>
          <div>
            Gegessen
            <strong key={total.kcal} className={feedback ? 'valueUpdate' : undefined}>
              <Amount value={total.kcal} feedback={feedback} nutrient="kcal"/> <small>kcal</small>
            </strong>
          </div>
        </div>
        <button onClick={edit} aria-label={reached ? "Tagesziel ändern – Kalorienziel erreicht" : "Tagesziel ändern"}>
          <span key={celebrate ? feedback.id : 'target'} className={'statIcon goalIcon' + (reached ? ' reachedIcon' : '') + (celebrate ? ' goalPop' : '')} title={reached ? 'Kalorienziel erreicht' : undefined}>
            {reached ? <Check aria-label="Kalorienziel erreicht"/> : <Target />}
          </span>
          <div>
            Tagesziel <Pencil size={12} />
            <strong>
              {fmt(goals.kcal)} <small>kcal</small>
            </strong>
          </div>
        </button>
      </div>
    </section>
  )
}
function Macros({ goals, total, edit, daily = false, feedback }) {
  return (
    <section className="card macros">
      <div className="row">
        <h2>Makronährstoffe</h2>
        <button
          className="icon"
          aria-label="Makroziele bearbeiten"
          onClick={edit}
        >
          <Settings2 />
        </button>
      </div>
      {Object.entries(macro).map(([k, name]) => {
        const Icon = macroIcons[k]
        const reached = daily && goalReached(total[k], goals[k])
        const celebrate = feedback?.reached.includes(k)
        return (
          <div key={k} className={'macro ' + k + (celebrate ? ' goalCelebration' : '')} data-goal-reached={reached}>
            <span key={celebrate ? feedback.id : 'icon'} className={'macroIcon goalIcon' + (reached ? ' reachedIcon' : '') + (celebrate ? ' goalPop' : '')} role={reached ? 'img' : undefined} aria-label={reached ? goalNames[k] + ' erreicht' : undefined} title={reached ? goalNames[k] + ' erreicht' : undefined}>
              {reached ? <Check aria-label={goalNames[k] + ' erreicht'}/> : <Icon />}
            </span>
            <div className="grow">
              <div className="row">
                <b>{name}</b>
                <span className="muted">
                  <strong key={total[k]} className={feedback ? 'valueUpdate' : undefined}><Amount value={total[k]} feedback={feedback} nutrient={k} digits={1}/></strong> / {fmt(goals[k], 1)} g
                </span>
              </div>
              <div className="bar">
                <i
                  style={{
                    transform: 'scaleX(' + Math.min(1, total[k] / goals[k]) + ')',
                  }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}
function MealList({ entries, open, feedback }) {
  return (
    <div className="meals">
      <h2>Mahlzeiten</h2>
      <section className="card mealList">
        {meals.map((name, i) => {
          const items = entries.filter((e) => e.meal === i)
          const add = () => open('search', { meal: i, chosenMeal:i })
          return (
            <div className="meal" key={i}>
              <div className="mealTop">
                <button
                  className="mealLabel"
                  onClick={add}
                  aria-label={name + ' hinzufügen'}
                >
                  <img alt="" src={'/meal-' + i + '.webp'} />
                  <span>
                    <b>{name}</b>
                    <small>
                      {items.length
                        ? items.length +
                          ' ' +
                          (items.length === 1 ? 'Eintrag' : 'Einträge')
                        : 'Noch keine Einträge'}
                    </small>
                  </span>
                </button>
                <strong>
                  {fmt(sum(items).kcal)} <span>kcal</span>
                </strong>
                <button
                  className="icon add"
                  aria-label={'Zu ' + name + ' hinzufügen'}
                  onClick={add}
                >
                  <Plus />
                </button>
              </div>
              {items.map((item) => (
                <button
                  key={item.id}
                  className={'entry' + (feedback?.entryIds.includes(item.id) ? ' entryAdded' : '')}
                  onClick={() => open('edit', { food: item, meal: i })}
                >
                  <span>
                    {item.name}
                    <small>
                      {fmt(item.qty, 1)} {item.unit}
                    </small>
                  </span>
                  <span>{fmt(calories(item))} kcal</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          )
        })}
      </section>
    </div>
  )
}
function Quick({ open }) {
  return (
    <div className="quick">
      <h2>Schnell hinzufügen</h2>
      <div className="actions">
        <button className="scanCard" onClick={() => open('photo')}>
          <span className="scanText">
            <span className="cam">
              <Camera />
              <Sparkles fill="currentColor" />
            </span>
            <strong>KI-Fotoscan</strong>
            <span>Gericht fotografieren</span>
          </span>
          <span className="bowl">
            <img src="/bowl.webp" alt="" />
            <Corners />
            <i className="light" />
          </span>
        </button>
        <button className="card action" onClick={() => open('barcode')}>
          <span className="actionIcon">
            <ScanBarcode />
          </span>
          <span>
            <b>Barcode scannen</b>
            <small>Verpackte Produkte erfassen</small>
          </span>
          <ChevronRight />
        </button>
        <button className="card action" onClick={() => open('search')}>
          <span className="actionIcon">
            <Search />
          </span>
          <span>
            <b>Lebensmittel suchen</b>
            <small>Suchen oder manuell eintragen</small>
          </span>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
function Stats({ db, date, go }) {
  const days = Array.from({ length: 7 }, (_, i) => shift(date, i - 6))
  const values = days.map((d) => db.entries.filter((f) => f.date === d))
  const used = values.filter((x) => x.length).length
  const totals = values.map(sum),
    max = Math.max(db.goals.kcal, ...totals.map((v) => v.kcal)) * 1.12
  const average = sum(values.flat())
  Object.keys(average).forEach((k) => (average[k] /= used || 1))
  return (
    <div className="stats">
      <section className="card chart">
        <h2>Kalorien der letzten 7 Tage</h2>
        <p>
          {used
            ? 'Ø ' +
              fmt(average.kcal) +
              ' kcal an ' +
              used +
              ' ' +
              (used === 1 ? 'erfassten Tag' : 'erfassten Tagen')
            : 'Für diese Woche gibt es noch keine Einträge.'}
        </p>
        <div className="graph" key={date}>
          <div
            className="goalLine"
            style={{ bottom: (100 * db.goals.kcal) / max + '%' }}
          />
          {days.map((d, i) => (
            <button
              onClick={() => go(d)}
              key={d}
              title={d + ' · ' + fmt(totals[i].kcal) + ' kcal'}
            >
              <b>{fmt(totals[i].kcal)}</b>
              <i
                style={{
                  height: Math.max(1, (totals[i].kcal / max) * 100) + '%',
                }}
              />
              <span>
                {new Date(d + 'T12:00:00').toLocaleDateString('de-DE', {
                  weekday: 'short',
                })}
              </span>
            </button>
          ))}
        </div>
        <small>Gestrichelte Linie · Tagesziel {fmt(db.goals.kcal)} kcal</small>
      </section>
      <div>
        <Macros total={average} goals={db.goals} edit={go.bind(null, null)} />
        <small>Durchschnitt der Tage mit Einträgen.</small>
      </div>
    </div>
  )
}
function App({account}) {
  const [motion, setMotion] = useState(() => {
    try { return localStorage.getItem('portion-page-motion') === 'auto' ? 'auto' : 'slide' }
    catch { return 'slide' }
  })
  function chooseMotion(value) {
    setMotion(value)
    try { localStorage.setItem('portion-page-motion', value) } catch {}
  }
  const [db,setDb]=useState(()=>account?.diary||guestData()||initial),
    [syncing,setSyncing]=useState(false),
    [problem,setProblem]=useState(''),
    [revision,setRevision]=useState(account?.revision||null),
    [guest,setGuest]=useState(()=>account?guestData():null),
    [hidden,setHidden]=useState(false),
    [page, setPage] = useState(0),
    [date, setDate] = useState(day),
    [modal, setModal] = useState(null),
    [notice, setNotice] = useState(''),
    [feedback, setFeedback] = useState(null),
    [warning, setWarning] = useState(false)
  const entries = React.useMemo(() => db.entries.filter(e => e.date === date), [db.entries, date])
  const total = sum(entries)
  const open = (kind, props = {}) =>
    setModal({ kind, meal: mealNow(), ...props })
  const edit = () => open('goals')
  const close = () => {if(!syncing){setProblem('');setModal(null)}}
  const timer = useRef()
  const feedbackSequence = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const dayFeedback = feedback?.date === date ? feedback : null
  function selectDate(value) {
    if (value !== date && feedback) { setFeedback(null); setNotice('') }
    setDate(value)
  }
  const current=useRef(0)
  async function update(changes,message,d,transfer=false,returnTo=null){
    if(syncing)return
    const next={...db,...changes}
    setProblem('')
    if(account){
      ++current.current
      setSyncing(true)
      try{
        const version=await persistDiary(account.id,next,revision)
        setRevision(version)
      }catch(error){
        setProblem(error.message==='conflict'?'Das Tagebuch wurde inzwischen geändert. Lade die Seite neu, bevor du den Eintrag wiederholst.':'Speichern fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.')
        return
      }finally{setSyncing(false)}
      if(transfer){
        try{
          if(JSON.stringify(guestData())===JSON.stringify(guest))localStorage.removeItem(guestKey)
          setGuest(guestData())
        }catch{message='Übertragen. Die Gastkopie liegt noch auf dem Gerät.'}
      }
    }else{
      try{ localStorage.setItem(guestKey,JSON.stringify(next));setWarning(false) }
      catch{ setWarning(true);message='Nur bis zum Neuladen gespeichert' }
    }
    const result = d && changes.entries && !transfer ? entryFeedback(db, next, d) : null
    const event = result && (result.entryIds.length || result.reached.length)
      ? { ...result, date:d, id:++feedbackSequence.current, delay:page === 0 ? 0 : 240 } : null
    setFeedback(event)
    setDb(next);setModal(returnTo||null)
    if(d){setPage(0);setDate(d)}
    setNotice(message)
    clearTimeout(timer.current)
    timer.current=setTimeout(()=>{setNotice('');setFeedback(null)}, event?.reached.length ? 3600 : 2600)
  }
  useEffect(()=>{
    const sync=(e)=>{
      if(e.key!==guestKey)return
      if(account)setGuest(guestData())
      else setDb(guestData()||initial)
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[account])
  useEffect(()=>{
    if(!account||modal||syncing)return
    let alive=true
    const refresh=async()=>{
      if(document.hidden)return
      const token=++current.current
      try{
        const fresh=await loadDiary(account.id)
        if(alive&&token===current.current&&fresh.revision!==revision){
          setDb(fresh.diary);setRevision(fresh.revision)
        }
      }catch{ /* writes require an acknowledged server response */ }
    }
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
    const interval=setInterval(refresh,60000)
    return ()=>{alive=false;clearInterval(interval);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[account,modal,revision,syncing])
  function instant(food,chosenMeal){
    const entry=addServing(food,date,chosenMeal)
    update({entries:[...db.entries,entry]},meals[entry.meal]+' · '+fmt(calories(entry))+' kcal eingetragen',date)
  }
  function moveGuest(){
    const ids=new Set(db.entries.map(f=>f.id))
    const extra=guest.entries.filter(f=>!ids.has(f.id))
    update({saved:mergeFoods(db.saved,guest.saved),entries:[...db.entries,...extra],goals:revision?db.goals:guest.goals},'Gastdaten übernommen',null,true)
  }
  const tabTouch = useRef(null)
  function changePage(i) {
    if (i === page) document.querySelector('.pagePanel[aria-hidden="false"]')?.scrollTo(0, 0)
    else {
      if (feedback) { setFeedback(null); setNotice('') }
      setPage(i)
    }
  }
  return (
    <>
      <header className="top">
        <div className="wrap">
          <button
            className="brand"
            onClick={() => {
              changePage(0)
              selectDate(day())
            }}
          >
            <img src="/leaf.svg" alt="" />
            Portion
          </button>
          <div className="accountTools">
          {client&&<button className="loginChip" aria-label={account?'Mein Konto':'Anmelden'} onClick={()=>open('account')}>
            {account?.admin?<ShieldCheck/>:<UserRound/>}<span>{account?(account.admin?'Admin':account.username):'Anmelden'}</span>
          </button>}
          <button
            className="icon settings"
            aria-label="Einstellungen"
            onClick={() => open('settings')}
          >
            <Settings />
          </button></div>
        </div>
      </header>
          <nav aria-label="Hauptnavigation" className={'bottomNav motion-' + motion}>
            <div className="tabRail">
            <span className="tabMarker" aria-hidden="true" style={{transform:'translateX('+page*100+'%)'}}/>
            {tabs.map(([t, Icon], i) => (
              <button
                aria-current={page === i ? 'page' : undefined}
                key={t}
                onPointerDown={e => {
                  tabTouch.current = e.isPrimary && e.pointerType === 'touch'
                    ? {x:e.clientX, y:e.clientY, id:e.pointerId} : null
                }}
                onPointerCancel={() => { tabTouch.current = null }}
                onPointerUp={e => {
                  const start = tabTouch.current
                  tabTouch.current = null
                  if (start?.id === e.pointerId && Math.hypot(e.clientX-start.x, e.clientY-start.y) < 10)
                    changePage(i)
                }}
                onClick={e => {
                  if (e.nativeEvent.pointerType !== 'touch' || !e.detail) changePage(i)
                }}
              >
                <Icon />
                {t}
              </button>
            ))}
          </div></nav>
      <Pager motion={motion} page={page} count={tabs.length} onChange={changePage}>
        {index => <>
        {problem&&!modal&&<p role="alert">{problem}</p>}
        {warning && (
          <p role="alert">
            Der Browser blockiert die Speicherung. Die Änderungen bleiben nur
            bis zum Neuladen erhalten.
          </p>
        )}
        {account&&guest&&!hidden&&<div className="transferNote"><span>Auf diesem Gerät sind noch Gastdaten vorhanden.</span><button onClick={()=>open('transfer')}>Übernehmen</button><button className="icon" aria-label="Später" onClick={()=>setHidden(true)}>×</button></div>}
        <div className="heading">
          <h1>{index === 0 ? 'Mein Tagebuch' : tabs[index][0]}</h1>
          {index !== 2 && <DatePicker entries={db.entries} date={date} setDate={selectDate} />}
        </div>
        {index === 0 ? (
          <>
            <div className="overview" style={dayFeedback ? {'--diary-delay': dayFeedback.delay + 'ms'} : undefined}>
              <Balance {...{ goals: db.goals, total, edit }} feedback={dayFeedback} />
              <Macros {...{ goals: db.goals, total, edit }} daily feedback={dayFeedback} />
            </div>
            <div className="lower">
              <MealList key={date} {...{ entries, open }} feedback={dayFeedback} />
              <Quick open={open} />
            </div>
          </>
        ) : index === 1 ? (
          <Stats
            db={db}
            date={date}
            go={(d) => {
              if (d) {
                selectDate(d)
                changePage(0)
              } else edit()
            }}
          />
        ) : (
          <section className="card library">
            <FoodSearch active={page === 2}
              pick={(food) => open('add', { food })}
              entries={db.entries} saved={db.saved} instant={instant} syncing={syncing}
              navigate={open}
              quick
            />
          </section>
        )}
              </>}
      </Pager>
      {modal && <Sheet {...{ motion, chooseMotion, modal, setModal, db, update, date, close, account, guest, moveGuest, syncing, problem, setProblem, instant }} />}
      {notice && (
        <div key={timer.current} className={'toast' + (feedback ? ' diaryToast' : '') + (feedback?.reached.length ? ' goalToast' : '')} role="status">
          <span className="toastMark"><Check /></span>
          <div>
            {notice}
            {!!feedback?.reached.length && <small>{feedback.reached.map(key => goalNames[key] + ' erreicht').join(' · ')}</small>}
          </div>
        </div>
      )}
    </>
  )
}
const unbindTaps = bindTapFeedback()
if (import.meta.hot) import.meta.hot.dispose(unbindTaps)
createRoot(document.getElementById('root')).render(<Session>{account=><App key={account?.id||'guest'} account={account}/>}</Session>)
