import React, { useEffect, useRef, useState } from 'react'
import {
  Camera,
  Images,
  ScanBarcode,
  LoaderCircle,
  Search,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import { calories, fmt, gtin, lookup } from './nutrition'

function FileButton({ camera = false, children, choose }) {
  const ref = useRef(null)
  return (
    <>
      <button
        type="button"
        className={camera ? 'primary' : 'secondary'}
        onClick={() => ref.current.click()}
      >
        {children}
      </button>
      <input
        hidden
        ref={ref}
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        onChange={(e) => {
          const f = e.target.files[0]
          if (f) choose(f)
          e.target.value = ''
        }}
      />
    </>
  )
}
export function Photo({ pick, search }) {
  const [src, setSrc] = useState(''),
    [results, setResults] = useState(null),
    [progress, setProgress] = useState(0),
    [error, setError] = useState('')
  useEffect(() => {
    if (!src) return
    let alive = true
    const controller = new AbortController()
    import('./vision')
      .then((m) => m.recognize(src, (p) => alive && setProgress(p), controller.signal))
      .then((list) => {
        if (alive) setResults(list)
      })
      .catch(() => {
        if (alive)
          setError(
            'Das Foto oder die KI konnte nicht geladen werden. Prüfe deine Verbindung oder wähle ein JPEG- oder PNG-Foto.',
          )
      })
    return () => {
      alive = false
      controller.abort()
      URL.revokeObjectURL(src)
    }
  }, [src])
  function choose(file) {
    setError('')
    setResults(null)
    setProgress(0)
    setSrc(URL.createObjectURL(file))
  }
  const busy = src && !results && !error
  return (
    <div className="stack">
      <div className={'viewfinder ' + (src ? 'actual' : '')}>
        <img
          alt={src ? 'Ausgewähltes Essen' : 'Beispiel einer Poké Bowl'}
          src={src || '/bowl.webp'}
        />
        <Corners />
        {busy && <div className="scanline" />}
      </div>
      {!src && (
        <>
          <h3>Was liegt auf deinem Teller?</h3>
          <p>
            Fotografiere ein Gericht möglichst von oben und mittig. Die KI
            schlägt passende Lebensmittel und typische Portionsgrößen vor.
          </p>
        </>
      )}
      {busy && (
        <div role="status" className="status">
          <LoaderCircle className="spin" />
          {progress < 100
            ? 'Lokale KI wird geladen · ' + progress + ' %'
            : 'Gericht wird erkannt …'}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {results?.length > 0 && (
        <>
          <h3>Was passt am besten?</h3>
          <p>
            Schätzwerte für eine typische Portion. Prüfe danach die Menge und
            die Zutaten.
          </p>
          <div className="results">
            {results.map((f) => (
              <button
                key={f.name}
                onClick={() => pick({ ...f, source: 'KI-Schätzung' })}
              >
                <span>
                  {f.name}
                  <small>
                    {f.qty} {f.unit} · ca. {fmt(calories(f))} kcal
                  </small>
                </span>
                <ArrowRight size={18} />
              </button>
            ))}
          </div>
        </>
      )}
      {results?.length === 0 && (
        <p>
          Kein Gericht eindeutig erkannt. Versuche ein anderes Foto oder suche
          das Lebensmittel.
        </p>
      )}
      {!busy && (
        <>
          <div className="pair">
            <FileButton choose={choose} camera>
              <Camera />
              Kamera
            </FileButton>
            <FileButton choose={choose}>
              <Images />
              Galerie
            </FileButton>
          </div>
          <button className="link" onClick={search}>
            <Search />
            Lebensmittel suchen
          </button>
        </>
      )}
      <small className="info">
        <ShieldCheck />
        Dein Foto bleibt auf diesem Gerät. Beim ersten Scan lädt der Browser
        rund 100 MB für die KI.
      </small>
    </div>
  )
}
export function Corners() {
  return (
    <span className="corners" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
export function Barcode({ pick }) {
  const [code, setCode] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(''),
    [mode, setMode] = useState('start')
  const video = useRef(null),
    locked = useRef(false),
    alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    [],
  )
  async function find(value) {
    if (locked.current) return
    value = value.replace(/\s/g, '')
    setCode(value)
    setMode('stop')
    if (!gtin(value)) {
      setError(
        'Bitte prüfe die Ziffern unter dem Strichcode. Die Prüfziffer oder Länge stimmt nicht.',
      )
      return
    }
    locked.current = true
    setError('')
    setBusy('Produkt wird gesucht …')
    try {
      const product = await lookup(value)
      if (!alive.current) return
      if (!product)
        setError(
          'Dieses Produkt fehlt bei Open Food Facts. Du kannst es selbst eintragen.',
        )
      else pick(product)
    } catch (e) {
      if (alive.current) setError(e.message)
    } finally {
      locked.current = false
      setBusy('')
    }
  }
  useEffect(() => {
    if (mode !== 'start') return
    let active = true,
      stream,
      timer
    async function camera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        if (!active) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const el = video.current
        el.srcObject = stream
        await el.play()
        const { decode } = await import('./decode')
        if (!active) return
        timer = setInterval(() => {
          if (document.hidden || !active || el.readyState < 2 || locked.current) return
          const value = decode(el)
          if (value && gtin(value)) find(value)
        }, 330)
      } catch {
        if (active) setMode('denied')
      }
    }
    camera()
    return () => {
      active = false
      clearInterval(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [mode])
  async function photo(file) {
    setMode('stop')
    setError('')
    setBusy('Barcode wird gelesen …')
    const src = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = src
      await img.decode()
      const { decode } = await import('./decode')
      const value = decode(img)
      if (!value) throw Error()
      if (alive.current) await find(value)
    } catch {
      setError(
        'Kein lesbarer Barcode. Fotografiere den gesamten Strichcode gerade und bei gutem Licht.',
      )
    } finally {
      URL.revokeObjectURL(src)
      setBusy('')
    }
  }
  return (
    <div className="stack">
      {mode === 'start' ? (
        <div className="viewfinder live">
          <video ref={video} playsInline muted autoPlay />
          <Corners />
          <div className="scanline" />
        </div>
      ) : (
        <div className="nocam">
          <ScanBarcode size={46} />
          {mode === 'denied' && (
            <p>
              Keine Kamera verfügbar. Erlaube den Zugriff oder nutze ein Foto
              des Barcodes.
            </p>
          )}
          {!busy && (
            <button
              className="link"
              onClick={() => {
                setError('')
                setMode('start')
              }}
            >
              Kamera starten
            </button>
          )}
        </div>
      )}
      {busy ? (
        <div className="status" role="status">
          <LoaderCircle className="spin" />
          {busy}
        </div>
      ) : (
        <>
          {mode === 'start' && (
            <p>
              Halte den Strichcode waagerecht und vollständig in den Rahmen.
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              find(code)
            }}
          >
            <label>
              Barcode-Nummer
              <div className="inline">
                <input
                  placeholder="z. B. 4008400404127"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 14))
                    setError('')
                  }}
                />
                <button className="primary" aria-label="Barcode suchen">
                  <Search />
                </button>
              </div>
            </label>
          </form>
          {error && <p role="alert">{error}</p>}
          <FileButton choose={photo}>
            <Images />
            Barcode-Foto auswählen
          </FileButton>
          <button className="link" onClick={() => pick(null)}>
            Produkt selbst eintragen
          </button>
        </>
      )}
      <small>
        Nur die Nummer wird für die Produktsuche an{' '}
        <a
          href="https://de.openfoodfacts.org/"
          target="_blank"
          rel="noreferrer"
        >
          Open Food Facts
        </a>{' '}
        übermittelt. Prüfe die Angaben auf der Packung.
      </small>
    </div>
  )
}
