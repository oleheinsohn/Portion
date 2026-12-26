import React, { useState, useSyncExternalStore } from 'react'
import { Check, Download, Smartphone } from 'lucide-react'

// Keep the one-shot browser event even when the settings sheet is closed.
const mode = matchMedia('(display-mode: standalone)')
let available = null
let installed = false
let busy = false
const subscribers = new Set()
let snapshot = { available, installed: mode.matches || !!navigator.standalone, busy }
function publish() {
  snapshot = { available, installed: installed || mode.matches || !!navigator.standalone, busy }
  subscribers.forEach(fn => fn())
}
function subscribe(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  available = event
  publish()
})
window.addEventListener('appinstalled', () => {
  available = null
  installed = true
  publish()
})
if (mode.addEventListener) mode.addEventListener('change', publish)
else mode.addListener?.(publish)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {})
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}

export function InstallOption() {
  const state = useSyncExternalStore(subscribe, () => snapshot)
  const [help, setHelp] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  async function install() {
    if (busy) return
    if (!available) { setHelp(value => !value); return }
    const prompt = available
    available = null
    busy = true
    publish()
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      setConfirmed(choice?.outcome === 'accepted')
      setHelp(choice?.outcome !== 'accepted')
    } catch { setHelp(true) }
    finally { busy = false; publish() }
  }
  return <section className="installOption" aria-label="Web-App">
    <div className="installIntro">
      <img src="/leaf.svg" alt="" width="44" height="44"/>
      <div><h3>Portion als App</h3><small>Direkt vom Homescreen öffnen – ohne Browserleiste.</small></div>
    </div>
    {state.installed ? <span className="installStatus" role="status"><Check size={18}/> App installiert</span> : <>
      <button type="button" className="secondary" disabled={state.busy}
        aria-expanded={state.available || state.busy ? undefined : help}
        onClick={install}><Download size={19}/>{state.busy ? 'Installation läuft …' : 'App installieren'}</button>
      {confirmed && !help && <small role="status">Die Installationsanfrage wurde bestätigt. Schau auf deinem Homescreen nach.</small>}
      {help && <div className="installHelp">
        <Smartphone size={19} aria-hidden="true"/>
        <div><b>So installierst du Portion</b>
          {apple ?
            <p>Öffne Portion in Safari. Tippe auf Teilen, dann auf „Zum Home-Bildschirm“ und „Hinzufügen“.</p> :
            <p>Öffne Portion in Chrome, Edge oder Samsung Internet. Wähle im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“. Falls du einen In-App-Browser nutzt, öffne Portion zuerst im normalen Browser.</p>}
        </div>
      </div>}
    </>}
  </section>
}
