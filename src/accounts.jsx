import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,Check,ChevronLeft,ChevronRight,Cloud,Eye,EyeOff,KeyRound,LoaderCircle,LogOut,ShieldCheck,UserRound,UsersRound} from 'lucide-react'
import {client,accountSnapshot,alias,passwordValid,register} from './account'
import './account.css'

export function Session({children}){
 const [id,setId]=useState(client?undefined:null)
 const [account,setAccount]=useState(null)
 const [failure,setFailure]=useState(false)
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  if(!client)return
  const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
   setId(session?.user?.id||null)
   if(!session){setAccount(null);setFailure(false)}
  })
  return ()=>subscription.unsubscribe()
 },[])
 useEffect(()=>{
  if(!id)return
  let active=true
  setFailure(false)
  client.auth.getUser().then(({data,error})=>{
    if(error||data.user?.id!==id)throw Error('session')
    return accountSnapshot(id)
  }).then(result=>{if(active)setAccount(result)}).catch(()=>{if(active)setFailure(true)})
  return ()=>{active=false}
 },[id,retry])
 if(id===null)return children(null)
 if(id&&account?.id===id)return children(account)
 return <main className="accountLoading stack">
  <img src="/leaf.svg" alt="" width="58"/>
  {failure?<><h2>Dein Konto konnte nicht geladen werden</h2><p>Prüfe deine Verbindung und versuche es erneut.</p><button className="primary" onClick={()=>setRetry(r=>r+1)}>Erneut versuchen</button><button className="secondary" onClick={()=>client.auth.signOut({scope:'local'})}>Abmelden</button></>:<div role="status" className="status"><LoaderCircle className="spin"/>Tagebuch laden …</div>}
 </main>
}
function Secret({label='Passwort',value,onChange,fresh=false}){
 const [visible,setVisible]=useState(false)
 return <label>{label}<span className="secret"><input type={visible?'text':'password'} required name={fresh?'new-password':'password'} autoComplete={fresh?'new-password':'current-password'} value={value} onChange={e=>onChange(e.target.value)}/><button type="button" className="icon" aria-label={visible?'Passwort ausblenden':'Passwort anzeigen'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</button></span></label>
}
const pwNote='Verwende mindestens 12 Zeichen und höchstens 72 Byte.'
export function LoginForm(){
 const [create,setCreate]=useState(false),[username,setName]=useState(''),[password,setPassword]=useState(''),[again,setAgain]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 function select(value){if(value!==create){setCreate(value);setPassword('');setAgain('');setError('')}}
 async function submit(e){
  e.preventDefault()
  const name=username.trim().toLowerCase()
  if(!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(name))return setError('Wähle 3 bis 24 Zeichen aus a–z, 0–9, _ und -. Beginne mit einem Buchstaben oder einer Zahl.')
  if(create&&!passwordValid(password))return setError(pwNote)
  if(create&&password!==again)return setError('Die Passwörter stimmen nicht überein.')
  setBusy(true);setError('')
  try{
   if(create){
    const reason=await register(name,password)
    if(reason){setError(reason);return}
   }
   const {error:err}=await client.auth.signInWithPassword({email:alias(name),password})
   if(err){
    if(create){select(false);setError('Konto angelegt. Bitte melde dich erneut an.')}
    else setError(err.status===429?'Zu viele Versuche. Bitte warte etwas.':err.status===400?'Benutzername oder Passwort stimmt nicht.':'Anmeldung fehlgeschlagen. Prüfe deine Verbindung.')
   }
  }catch{setError('Verbindung fehlgeschlagen. Bitte versuche es noch einmal.')}
  finally{setBusy(false)}
 }
 return <form className="stack" onSubmit={submit}>
  <div className="accountTabs">{['Anmelden','Registrieren'].map((name,i)=><button type="button" key={name} disabled={busy} aria-pressed={create===!!i} onClick={()=>select(!!i)}>{name}</button>)}</div>
  <div className="accountIntro"><span className="accountSymbol"><Cloud/></span><div><h3>{create?'Dein eigenes Konto':'Willkommen zurück'}</h3><small>Ein Tagebuch für all deine Geräte.</small></div></div>
  <label>Benutzername<input name="username" required value={username} maxLength={24} placeholder="z. B. alex_45" autoComplete="username" autoCapitalize="none" spellCheck={false} onChange={e=>setName(e.target.value)}/></label>
  <Secret value={password} onChange={setPassword} fresh={create}/>
  {create&&<><Secret label="Passwort wiederholen" value={again} onChange={setAgain} fresh/><small>Mindestens 12 Zeichen. Speichere deine Zugangsdaten sicher. Ohne E-Mail-Adresse ist kein Zurücksetzen per Mail möglich.</small></>}
  {error&&<p role="alert">{error}</p>}
  <button className="primary" disabled={busy}>{busy?<LoaderCircle className="spin"/>:<ArrowRight/>}{create?'Konto erstellen':'Einloggen'}</button>
  <small className="info"><ShieldCheck size={18}/>{create?'Portion speichert Benutzername, Ziele und Einträge bei Supabase in Frankfurt. Deine Essensfotos bleiben auf diesem Gerät.':'Gastdaten bleiben getrennt. Du kannst sie nach dem Anmelden ins Konto übertragen.'}</small>
 </form>
}
function ChangePassword({username,finish}){
 const [old,setOld]=useState(''),[next,setNext]=useState(''),[again,setAgain]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 async function submit(e){
  e.preventDefault()
  if(!passwordValid(next))return setError(pwNote)
  if(next!==again)return setError('Die neuen Passwörter stimmen nicht überein.')
  if(old===next)return setError('Wähle ein anderes Passwort.')
  setBusy(true);setError('')
  try{
   const {error}=await client.auth.signInWithPassword({email:alias(username),password:old})
   if(error)return setError('Bitte prüfe dein aktuelles Passwort.')
   const {error:updateError}=await client.auth.updateUser({password:next,current_password:old})
   if(updateError)return setError('Das neue Passwort wurde nicht übernommen. Bitte versuche es erneut.')
   const {error:revokeError}=await client.auth.signOut({scope:'others'})
   finish(true,!!revokeError)
  }catch{setError('Verbindung fehlgeschlagen. Bitte versuche es erneut.')}
  finally{setBusy(false)}
 }
 return <form className="stack" onSubmit={submit}>
 <input type="text" name="username" autoComplete="username" value={username} readOnly hidden/>
 <Secret label="Aktuelles Passwort" value={old} onChange={setOld}/>
 <Secret label="Neues Passwort" value={next} onChange={setNext} fresh/>
 <Secret label="Passwort wiederholen" value={again} onChange={setAgain} fresh/>
 <small>{pwNote}</small>
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} className="primary">{busy?<LoaderCircle className="spin"/>:<Check/>}Passwort speichern</button>
 <button disabled={busy} type="button" className="link" onClick={()=>finish(false)}>Abbrechen</button>
 </form>
}
export function Account({account,open,guest}){
 const [editing,setEditing]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 if(editing)return <ChangePassword username={account.username} finish={(ok=true,warning=false)=>{setEditing(false);setMessage(warning?'Passwort geändert. Bitte melde dich zusätzlich auf allen Geräten ab.':ok?'Passwort geändert.':'')}}/>
 async function logout(scope){
  setBusy(true)
  try{
   const {error}=await client.auth.signOut({scope})
   if(error)throw error
  }catch{setMessage('Abmeldung fehlgeschlagen. Bitte prüfe die Verbindung.')}
  finally{setBusy(false)}
 }
 return <div className="stack">
  <div className="accountIntro"><span className="accountSymbol"><UserRound/></span><div><h3>{account.username}</h3><small>{account.admin?'Administrator':'Mitglied'} · Synchronisierung aktiv</small></div></div>
  {message&&<p role="status">{message}</p>}
  <div className="results menu">
   {account.admin&&<button onClick={()=>open('admin')}><ShieldCheck/><span>Adminbereich</span><ChevronRight/></button>}
   {guest&&<button onClick={()=>open('transfer')}><Cloud/><span>Gastdaten übernehmen</span><ChevronRight/></button>}
   <button onClick={()=>{setEditing(true);setMessage('')}}><KeyRound/><span>Passwort ändern</span><ChevronRight/></button>
  </div>
  <button disabled={busy} className="secondary" onClick={()=>logout('local')}><LogOut/>Auf diesem Gerät abmelden</button>
 <button disabled={busy} className="link" onClick={()=>{if(window.confirm('Alle Sitzungen einschließlich dieser Sitzung abmelden?'))logout('global')}}>Auf allen Geräten abmelden</button>
 <small>Auf anderen Geräten kann die Abmeldung bis zum Ablauf der aktuellen Zugriffsberechtigung dauern.</small>
 </div>
}
export function AdminPanel(){
 const [page,setPage]=useState(0),[list,setList]=useState(null),[count,setCount]=useState(0),[enabled,setEnabled]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const limit=10
 useEffect(()=>{
  let active=true
  setError('');setList(null)
  Promise.all([
    client.from('portion_members').select('username,joined_at',{count:'exact'}).order('joined_at',{ascending:false}).range(page*limit,(page+1)*limit-1),
    client.from('portion_settings').select('signups_open').eq('id',1).single()
  ]).then(([people,config])=>{
   if(!active)return
   if(config.error||people.error)throw Error()
   setList(people.data);setCount(people.count);setEnabled(config.data.signups_open)
  }).catch(()=>{if(active)setError('Der Adminbereich konnte nicht geladen werden.')})
  return ()=>{active=false}
 },[page])
 async function toggle(){
  setBusy(true);setError('')
  try{
   const {data,error}=await client.from('portion_settings').update({signups_open:!enabled}).eq('id',1).select('signups_open').single()
   if(error)throw error
   setEnabled(data.signups_open)
  }catch{setError('Änderung fehlgeschlagen. Bitte lade die Seite neu.')}
  finally{setBusy(false)}
 }
 return <div className="stack">
  {error&&<p role="alert">{error}</p>}
  {list?<><div className="accountIntro"><span className="accountSymbol"><UsersRound/></span><div><h3>{count} {count===1?'Konto':'Konten'}</h3><small>Persönliche Tagebücher sind privat.</small></div></div>
   <div className="row"><b>Neue Registrierungen</b><button role="switch" aria-checked={enabled} disabled={busy} className="signupSwitch" type="button" onClick={toggle} aria-label="Neue Registrierungen">{enabled?'Offen':'Geschlossen'}</button></div>
   <small>Bestehende Konten können sich jederzeit anmelden.</small>
   <div className="people"><div className="row"><small>Benutzername</small><small>Registriert am</small></div>
   {list.map(person=><div key={person.username} className="row"><b>{person.username}</b><small>{new Date(person.joined_at).toLocaleDateString('de-DE')}</small></div>)}</div>
   {count>limit&&<div className="row"><button disabled={page===0} className="icon" aria-label="Zurückblättern" onClick={()=>setPage(page-1)}><ChevronLeft/></button><small>{page+1} / {Math.ceil(count/limit)}</small><button aria-label="Weiterblättern" className="icon" disabled={(page+1)*limit>=count} onClick={()=>setPage(page+1)}><ChevronRight/></button></div>}
  </>:!error&&<div className="status"><LoaderCircle className="spin"/>Konten laden …</div>}
 </div>
}
