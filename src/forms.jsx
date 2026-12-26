import { useSwipeDismiss } from './useSwipeDismiss'
import {DatePicker} from './Calendar'
import {InstallOption} from './Install'
import React, { useEffect, useState, useRef } from 'react'
import {
  Camera, Pencil, BookPlus, Settings,
  ScanBarcode,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  Search,
  Trash2,
  Check,
  Save,
} from 'lucide-react'
import {Account,LoginForm,AdminPanel} from './accounts'
import {client} from './account'
import { foods } from './food'
import { newId, fmt, meals, macro, keys, empty, calories, day } from './nutrition'
import { Photo, Barcode } from './scanners'
import {serving} from './favorites.js'
const names = { kcal: 'Kalorien', ...macro }
const titles = {
  saveFood:'Lebensmittel erstellen',changeFood:'Lebensmittel bearbeiten',forgetFood:'Vorlage löschen?',
  account:'Mein Konto',admin:'Adminbereich',transfer:'Gastdaten übernehmen',
  barcode: 'Barcode scannen',
  photo: 'KI-Fotoscan',
  search: 'Lebensmittel hinzufügen',
  edit: 'Eintrag bearbeiten',
  add: 'Portion eintragen',
  goals: 'Meine Ziele',
  settings: 'Einstellungen',
  remove: 'Eintrag löschen?',
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
const searchIndex = new WeakMap()
function searchable(item) {
  if (!searchIndex.has(item)) {
    searchIndex.set(item, normalize([item.name, item.brand, item.code].join(' ')))
  }
  return searchIndex.get(item)
}
let bls
export function FoodSearch({ active=true, pick, navigate, entries, saved=[], chosenMeal, instant, syncing, quick = false }) {
  const [query, setQuery] = useState(''),
    [list, setList] = useState(bls || []),
    [error, setError] = useState(false),
    [limit, setLimit] = useState(24)
  useEffect(() => {
    if (!active) return
    if (bls) { setList(bls); return }
    if (!bls)
      fetch('/bls.json')
        .then((r) => r.json())
        .then((data) => {
          bls = data.map(([name, kcal, p, c, f]) => ({
            name,
            kcal,
            p,
            c,
            f,
            unit: 'g',
            qty: 100,
            source: 'BLS 4.0',
          }))
          setList(bls)
        })
        .catch(() => setError(true))
  }, [active])
  const recent = React.useMemo(() => Array.from(
    new Map(entries.map(v => [v.name, v])).values()
  ).reverse().map(({ id, meal, date, ...v }) => v), [entries])
  const q = normalize(query.trim())
  const { rows, more, personal } = React.useMemo(() => {
    const words = q.split(/\s+/)
    const matches = item => {
      const key = searchable(item)
      return words.every(w => key.includes(w))
    }
    const personal = q ? saved.filter(matches) : saved
    const unique = new Map()
    const sources = q ? [recent, foods, list] : [recent.slice(0, 8), foods]
    for (const source of sources) {
      for (const item of source) {
        if (unique.has(item.name) || (q && !matches(item))) continue
        if (unique.size === limit) return {rows: [...unique.values()], more: true, personal}
        unique.set(item.name, item)
      }
    }
    return {rows: [...unique.values()], more: false, personal}
  }, [q, recent, list, saved, limit])
  return (
    <div className="stack">
      <div className="searchbox">
        <Search />
        <input
          placeholder="Lebensmittel suchen"
          aria-label="Lebensmittel suchen"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(24)
          }}
        />
        {query && (
          <button aria-label="Suche löschen" onClick={() => setQuery('')}>
            <X />
          </button>
        )}
      </div>
      {quick && (
        <div className="pair">
          <button className="secondary" onClick={() => navigate('photo')}>
            <Camera />
            KI-Fotoscan
          </button>
          <button className="secondary" onClick={() => navigate('barcode')}>
            <ScanBarcode />
            Barcode
          </button>
        </div>
      )}
      <button
        className="link left"
        onClick={() => pick({ ...empty, name: query.trim() })}
      >
        <Plus />
        Manuell eintragen
      </button>
      <button className="newFood" onClick={()=>navigate('saveFood',{food:{name:query.trim()}})}>
        <BookPlus/><span>Lebensmittel erstellen<small>Eine feste Portion für später speichern</small></span><ChevronRight/>
      </button>
      {personal.length>0&&<section className="savedFoods">
        <h4>Meine Lebensmittel</h4>
        {personal.map(item=>{
          const portion=serving(item,chosenMeal)
          return <div key={item.id} className="savedFood">
            <button className="foodName" onClick={()=>pick(portion)} aria-label={item.name+' anpassen'}>
              <b>{item.name}</b>
              <small>{fmt(item.qty,2)} {item.unit} · {fmt(calories(portion))} kcal · {meals[portion.meal]}</small>
            </button>
            <button className="icon" aria-label={item.name+' bearbeiten'} onClick={()=>navigate('changeFood',{food:item})}><Pencil size={17}/></button>
            <button className="icon add" disabled={syncing} aria-label={item.name+' direkt eintragen'} onClick={()=>instant(item,chosenMeal)}><Plus/></button>
          </div>
        })}
        <small>Mit + direkt eintragen. Tippe auf den Namen, um die Menge zu ändern.</small>
      </section>}
      <h4>
        {q
          ? 'Suchergebnisse'
          : recent.length
            ? 'Zuletzt verwendet & häufige Lebensmittel'
            : 'Häufige Lebensmittel'}
      </h4>
      {error && (
        <small>Die erweiterte Suche konnte nicht geladen werden.</small>
      )}
      {!rows.length && !personal.length && (
        <p>Kein Treffer. Du kannst dein Lebensmittel oben manuell eintragen.</p>
      )}
      <div className="results">
        {rows.map((f) => (
          <button key={f.name} onClick={() => pick(f)}>
            <span>
              {f.name}
              <small>
                {fmt(f.kcal)} kcal / 100 {f.unit}
                {f.source ? ' · ' + f.source : ''}
              </small>
            </span>
            <Plus size={19} />
          </button>
        ))}
      </div>
      {more && (
        <button className="secondary" onClick={() => setLimit((n) => n + 25)}>
          Mehr anzeigen
        </button>
      )}
      <small>
        Erweiterte Suche mit Daten aus dem{' '}
        <a href="https://blsdb.de/download" target="_blank" rel="noreferrer">
          BLS 4.0
        </a>
        , Max Rubner-Institut (2025), gekürzte und gerundete Auswahl,{' '}
        <a
          href="https://creativecommons.org/licenses/by/4.0/deed.de"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 4.0
        </a>
        .
      </small>
    </div>
  )
}
function NumberBox({
  text,
  value,
  onChange,
  unit,
  min = 0,
  max = 10000,
  required = true,
}) {
  return (
    <label>
      {text}
      <span className="number">
        <input
          required={required}
          type="number"
          step="any"
          min={min}
          max={max}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          placeholder={required ? '' : '–'}
        />
        <span>{unit}</span>
      </span>
    </label>
  )
}
function FavoriteEditor({food,meal,save,remove}){
  const [form,set]=useState({...empty,basis:'100',meal,...food})
  const change=(key,value)=>set(prev=>({...prev,[key]:value}))
  const portion=form.basis==='portion'
  function submit(e){
    e.preventDefault()
    const item={...form,id:food.id||newId(),name:form.name.trim(),qty:+form.qty}
    for(const key of keys)item[key]=form[key]===''?'':+form[key]
    save(item)
  }
  return <form className="stack" onSubmit={submit}>
    <label>Name des Lebensmittels oder Gerichts
      <input placeholder="z. B. Mein Frühstücksmüsli" value={form.name} maxLength={120} required onChange={e=>change('name',e.target.value)}/>
    </label>
    <div className="fields amount">
      <NumberBox text="Standardportion" value={form.qty} min={0.01} unit={form.unit} onChange={v=>change('qty',v)}/>
      <label>Einheit<select value={form.unit} onChange={e=>change('unit',e.target.value)}><option value="g">Gramm</option><option value="ml">Milliliter</option></select></label>
    </div>
    <label>Übliche Mahlzeit<select value={form.meal} onChange={e=>change('meal',+e.target.value)}>{meals.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>
    <label>Nährwerte eingeben
      <select value={form.basis} onChange={e=>change('basis',e.target.value)}>
        <option value="100">Pro 100 {form.unit}</option>
        <option value="portion">Pro Portion ({form.qty} {form.unit})</option>
      </select>
    </label>
    <div className="fields">{keys.map(k=><NumberBox key={k} text={names[k]} value={form[k]} required={k==='kcal'} unit={k==='kcal'?'kcal':'g'} max={(k==='kcal'?1000:100)*(portion?Number(form.qty)/100:1)} onChange={v=>change(k,v)}/>)}</div>
    <small>Eiweiß, Kohlenhydrate und Fett sind optional.</small>
    <div className="total"><b>{form.kcal===''||!Number(form.qty)?'–':fmt(calories(serving(form)))} kcal pro Portion</b><small>Speichert die Vorlage ohne Tagebucheintrag.</small></div>
    <button className="primary" disabled={!form.name.trim()}><Save/>{food.id?'Änderungen speichern':'Lebensmittel speichern'}</button>
    {food.id&&<button type="button" className="danger" onClick={remove}><Trash2/>Vorlage löschen</button>}
  </form>
}
function Goals({ goals, update }) {
  const [form, setForm] = useState(goals)
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        update(
          { goals: Object.fromEntries(keys.map((k) => [k, +form[k]])) },
          'Tagesziele gespeichert',
        )
      }}
    >
      <p>
        Lege deine persönlichen Tagesziele fest. Die Startwerte sind Beispiele.
      </p>
      {keys.map((k) => (
        <NumberBox
          key={k}
          text={names[k]}
          unit={k === 'kcal' ? 'kcal' : 'g'}
          min={1}
          max={99999}
          value={form[k]}
          onChange={(v) => setForm({ ...form, [k]: v })}
        />
      ))}
      <button className="primary">
        <Check />
        Ziele speichern
      </button>
    </form>
  )
}
function Editor({ entries, food, meal, date, save, remove }) {
  const [f, set] = useState({ ...empty, date, meal, ...food })
  const change = (k, v) => set((prev) => ({ ...prev, [k]: v }))
  const manual = !food?.name || food.kcal === '' || food.kcal == null
  const missing = keys.slice(1).some((k) => f[k] === '')
  const editing = !!f.id
  function submit(e) {
    e.preventDefault()
    const item = {
      ...f,
      name: f.name.trim(),
      id: f.id || newId(),
      qty: +f.qty,
    }
    for (const key of keys) item[key] = f[key] === '' ? '' : +f[key]
    delete item.label
    save(item)
  }
  return (
    <form className="stack" onSubmit={submit}>
      {f.source === 'KI-Schätzung' && (
        <small className="note">
          KI-Schätzung mit Standardportion. Passe Menge und Nährwerte an dein
          Gericht an.
        </small>
      )}
      {f.code && (
        <small>
          {f.brand} · {f.code} ·{' '}
          <a
            target="_blank"
            rel="noreferrer"
            href={'https://de.openfoodfacts.org/produkt/' + f.code}
          >
            Open Food Facts
          </a>
        </small>
      )}
      <label>
        Lebensmittel
        <input
          required
          maxLength={120}
          value={f.name}
          onChange={(e) => change('name', e.target.value)}
          placeholder="z. B. Vollkornbrot"
        />
      </label>
      <div className="fields">
        <label>
          Mahlzeit
          <select
            value={f.meal}
            onChange={(e) => change('meal', +e.target.value)}
          >
            {meals.map((m, i) => (
              <option key={i} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <DatePicker field date={f.date} entries={entries} setDate={value=>change('date',value)}/>
      </div>
      <div className="fields amount">
        <NumberBox
          text="Menge"
          min={0.01}
          unit={f.unit}
          value={f.qty}
          onChange={(v) => change('qty', v)}
        />
        <label>
          Einheit
          <select
            value={f.unit}
            onChange={(e) => change('unit', e.target.value)}
          >
            <option value="g">Gramm</option>
            <option value="ml">Milliliter</option>
          </select>
        </label>
      </div>
      {food?.qty > 0 && !manual && (
        <div className="chips">
          {[0.5, 1, 2].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => change('qty', n * food.qty)}
            >
              {fmt(n * food.qty, 2)} {f.unit}
            </button>
          ))}
        </div>
      )}
      <details open={manual || missing || undefined}>
        <summary>Nährwerte pro 100 {f.unit}</summary>
        <div className="fields">
          {keys.map((k) => (
            <NumberBox
              key={k}
              text={names[k]}
              required={k === 'kcal'}
              unit={k === 'kcal' ? 'kcal' : 'g'}
              value={f[k]}
              max={k === 'kcal' ? 1000 : 100}
              onChange={(v) => change(k, v)}
            />
          ))}
        </div>
        {missing && (
          <small>Fehlende Makros werden in der Summe ausgelassen.</small>
        )}
      </details>
      <div className="total">
        <b key={fmt(calories(f))}>{fmt(calories(f))} kcal</b>
        <small>
          {keys
            .slice(1)
            .map(
              (k) =>
                (f[k] === '' ? '–' : fmt((f.qty * f[k]) / 100, 1) + ' g') +
                ' ' +
                macro[k],
            )
            .join(' · ')}
        </small>
      </div>
      <button disabled={!f.name.trim()} className="primary">
        <Check />
        {editing ? 'Änderungen speichern' : 'Zum Tagebuch hinzufügen'}
      </button>
      {editing && (
        <button className="danger" type="button" onClick={remove}>
          <Trash2 />
          Eintrag löschen
        </button>
      )}
    </form>
  )
}
export function Sheet({ motion:pageMotion, chooseMotion, modal, setModal, db, update, date, close, account, guest, moveGuest, syncing, problem, setProblem, instant }) {
  const { kind, food, meal, back } = modal
  const ref = useRef(null)
  const shade = useRef(null)
  const fromSettings = useRef(kind === 'settings').current
  const panel = useRef(null)
  const gear = useRef(null)
  const surface = () => panel.current || ref.current

  function setOrigin() {
    // The gear stays in the dialog's top layer, outside the scaled panel.
    const button = gear.current.getBoundingClientRect()
    const box = panel.current.getBoundingClientRect()
    const x = button.left + button.width / 2 - box.left
    const y = button.top + button.height / 2 - box.top
    panel.current.style.transformOrigin = x + 'px ' + y + 'px'
  }
  const closing = useRef(false)
  const lastModal = useRef(modal)
  const content = useRef(null)
  const motion = () => ref.current.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const dismiss = (swipe = 0) => {
    const pulled = typeof swipe === 'number' && swipe > 0
    const dialog = ref.current
    if (syncing || closing.current) return
    closing.current = true
    if (!motion()) return close()
    // Start from the current frame even when closed mid-entrance.
    const options = {duration: pulled ? 210 : 165, easing: 'cubic-bezier(.32,0,.4,1)', fill: 'forwards'}
    const target = surface()
    const style = getComputedStyle(target)
    const start = {opacity: style.opacity, transform: style.transform}
    if (fromSettings) {
      // Re-measure after resizing or navigating, but preserve an interrupted opening.
      if (start.transform === 'none') setOrigin()
      const rotation = getComputedStyle(gear.current).transform
      gear.current.animate([{transform: rotation}, {transform: 'rotate(0deg)'}], options)
    }
    const dim = getComputedStyle(shade.current).opacity
    dialog.inert = true
    shade.current.animate([{opacity: dim}, {opacity: 0}], options)
    const end = pulled
      ? 'translateY(' + (swipe + Math.max(60, innerHeight - target.getBoundingClientRect().top)) + 'px)'
      : fromSettings ? 'scale(.025)' : 'translateY(14px) scale(.985)'
    const exit = target.animate([start, {opacity: 0, transform: end}], options)
    exit.onfinish = exit.oncancel = close
  }
  useSwipeDismiss({root:ref, panel, shade, disabled:syncing || modal.leaving, view:kind, onDismiss:dismiss})
  const navigate = (kind, props = {}) =>
    setModal({ kind, meal, back: modal, ...props })
  const pick = (food) => navigate('add', { food })
  React.useLayoutEffect(() => {
    const dialog = ref.current
    const overflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    if (motion()) {
      const options = {duration: 215, easing: 'cubic-bezier(.2,.8,.25,1)'}
      if (fromSettings) {
        setOrigin()
        gear.current.animate([{transform: 'rotate(0deg)'}, {transform: 'rotate(180deg)'}],
          {...options, fill: 'forwards'})
      }
      shade.current.animate([{opacity: 0}, {opacity: 1}], options)
      const start = fromSettings ? 'scale(.025)' : 'translateY(18px) scale(.985)'
      surface().animate([{opacity: 0, transform: start}, {opacity: 1, transform: 'none'}], options)
    }
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
    }
  }, [])
  React.useLayoutEffect(() => {
    if (modal.leaving) {
      dismiss()
      return
    }
    const previous = lastModal.current
    lastModal.current = modal
    setProblem('')
    surface().scrollTop = 0
    ref.current.focus({preventScroll: true})
    if (previous === modal || !motion()) return
    const direction = modal.back === previous ? 1 : -1
    content.current.animate([
      {opacity: .3, transform: 'translateX(' + direction * 24 + 'px)'},
      {opacity: 1, transform: 'none'}
    ], {duration: 235, easing: 'cubic-bezier(.18,.75,.22,1)'})
  }, [modal])
  useEffect(()=>{if(problem)surface().scrollTop=0},[problem])
  const today = day()
  const search = () => navigate('search')
  const body = (
    <>
      <header className="sheethead" inert={syncing}>
        {back && (
          <button
            className="icon"
            aria-label="Zurück"
            onClick={() => setModal(back)}
          >
            <ChevronLeft />
          </button>
        )}
        <h2>{titles[kind]}</h2>
        <button className="icon" onClick={dismiss} aria-label="Schließen">
          <X />
        </button>
      </header>
      {problem&&<div className="saveIssue"><p role="alert">{problem}</p></div>}
      {syncing&&<div role="status" className="saving">Wird gespeichert …</div>}
      <div key={kind} ref={content} className="sheetbody" inert={syncing || modal.leaving}>
        {kind==='account'&&(account?<Account account={account} guest={guest} open={navigate}/>:<LoginForm/>)}
        {kind==='admin'&&account?.admin&&<AdminPanel/>}
        {kind==='transfer'&&account&&guest&&<div className="stack">
          <h3>{guest.entries.length} {guest.entries.length===1?'Gasteintrag':'Gasteinträge'} auf diesem Gerät</h3>
          <p>Auch deine {guest.saved?.length||0} gespeicherten Lebensmittel werden übernommen. Übertrage nur deine eigenen Daten in das Konto <b>{account.username}</b>. Vorhandene Kontoeinträge bleiben erhalten. Bei einem neuen Tagebuch werden auch die Tagesziele übernommen.</p>
          <small>Nach dem Speichern in deinem Konto wird die lokale Gastkopie entfernt. Du kannst dein Konto danach auf anderen Geräten nutzen.</small>
          <button className="primary" onClick={moveGuest}>In mein Konto verschieben</button><button className="link" onClick={dismiss}>Abbrechen</button>
        </div>}
        {kind === 'goals' && <Goals {...{ update, goals: db.goals }} />}
        {kind === 'settings' && (
          <div className="stack">
            <div className="results">
               {client&&<button onClick={()=>navigate('account')}><span>{account?'Mein Konto':'Anmelden oder registrieren'}<small>{account?account.username:'Gastmodus · nur auf diesem Gerät'}</small></span><ChevronRight/></button>}
              <button onClick={() => navigate('goals')}>
                <span>
                  Tagesziele ändern
                  <small>{fmt(db.goals.kcal)} kcal pro Tag</small>
                </span>
                <ChevronRight />
              </button>
            </div>
            <label>Seitenwechsel
              <select value={pageMotion} onChange={e=>chooseMotion(e.target.value)}>
                <option value="auto">Automatisch (Systemeinstellung)</option>
                <option value="slide">Immer seitlich gleiten</option>
              </select>
            </label>
            <InstallOption />
            <h3>Deine Daten</h3>
            <p>{account?'Deine Einträge und Ziele werden bei Supabase in Frankfurt gespeichert. Melde dich auf gemeinsam genutzten Geräten nach der Nutzung ab.':'Dein Gasttagebuch liegt nur in diesem Browser. Wenn du die Website-Daten löschst, gehen deine Gastdaten verloren.'}</p>
            <a
              className="secondary"
              href={
                'data:application/json;charset=utf-8,' +
                encodeURIComponent(JSON.stringify(db, null, 2))
              }
              download={'Portion-' + today + '.json'}
            >
              <Save />
              Daten exportieren
            </a>
            <small>
              Die KI verarbeitet Fotos lokal mit{' '}
              <a href="/CLIP-LICENSE.txt">CLIP</a> und{' '}
              <a href="/ORT-LICENSE.txt">ONNX Runtime</a>. Für den Produktabruf
              wird nur die Barcode-Nummer an{' '}
              <a href="https://world.openfoodfacts.org/data">
                Open Food Facts (ODbL)
              </a>{' '}
              gesendet. Die Datenbank kann Lücken enthalten.
            </small>
            <small>
              Nährwerte sind Näherungswerte. Daten der erweiterten Suche aus dem
              Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut (2025),{' '}
              <a href="https://doi.org/10.25826/Data20251217-134202-0">
                Quelle
              </a>
              , gekürzt und gerundet,{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/deed.de">
                CC BY 4.0
              </a>
              .
            </small>
          </div>
        )}
        {['saveFood','changeFood'].includes(kind)&&<FavoriteEditor food={food} meal={meal}
          save={item=>update({saved:[item,...(db.saved||[]).filter(f=>f.id!==item.id)]},'Lebensmittel gespeichert',null,false,back)}
          remove={()=>navigate('forgetFood',{food})}/>}
        {kind==='forgetFood'&&<div className="stack"><p>„{food.name}“ aus deinen Vorlagen entfernen? Bisherige Tagebucheinträge bleiben erhalten.</p>
          <button className="primary red" onClick={()=>update({saved:db.saved.filter(f=>f.id!==food.id)},'Vorlage gelöscht',null,false,back?.back)}>Löschen</button>
          <button className="link" onClick={()=>setModal(back)}>Abbrechen</button></div>}
        {kind === 'search' && (
          <FoodSearch
            {...{ pick, navigate, entries: db.entries, saved:db.saved,chosenMeal:modal.chosenMeal,instant,syncing,quick: true }}
          />
        )}
        {kind === 'photo' && <Photo {...{ pick, search }} />}
        {kind === 'barcode' && <Barcode {...{ pick }} />}
        {['edit', 'add'].includes(kind) && (
          <Editor entries={db.entries}
            {...{ food, meal, date }}
            remove={() => navigate('remove', { food })}
            save={(item) =>
              update(
                {
                  entries: [
                    ...db.entries.filter((f) => f.id !== item.id),
                    item,
                  ],
                },
                food?.id ? 'Eintrag geändert' : 'Eintrag gespeichert',
                item.date,
              )
            }
          />
        )}
        {kind === 'remove' && (
          <div className="stack">
            <p>„{food.name}“ aus dem Tagebuch entfernen?</p>
            <button
              className="primary red"
              onClick={() =>
                update(
                  { entries: db.entries.filter((f) => f.id !== food.id) },
                  'Eintrag gelöscht',
                )
              }
            >
              Löschen
            </button>
            <button className="link" onClick={() => setModal(back)}>
              Abbrechen
            </button>
          </div>
        )}
      </div>
    </>
  )
  return (
    <>
    <div ref={shade} className="sheetShade" aria-hidden="true" />
    <dialog
      ref={ref}
      className={fromSettings ? "settingsDialog" : undefined}
      aria-label={titles[kind]}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = e.target.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            dismiss()
        }
      }}
    >
      {fromSettings ? <>
        <div className="settingsPanel" ref={panel}>{body}</div>
        <div className="gearAnchor wrap">
          <button type="button" className="icon settings" aria-label="Einstellungen ausblenden"
            disabled={syncing} onClick={dismiss}>
            <Settings ref={gear}/>
          </button>
        </div>
      </> : body}
    </dialog>
    </>
  )
}
