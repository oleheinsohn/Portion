import {createClient} from '@supabase/supabase-js'
import {newId,initial} from './nutrition.js'
const host=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const client=host&&key?createClient(host,key,{
 auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'portion-session-v1'}
}):null
export const guestKey='portion-v1'
export function guestData(){
 try{
  const data=JSON.parse(localStorage.getItem(guestKey))
  return data?.goals&&Array.isArray(data?.entries)?data:null
 }catch{return null}
}
export const alias=name=>name.trim().toLowerCase()+'@portion.invalid'
export const passwordValid=p=>p.trim().length>=12 && new TextEncoder().encode(p).length<=72
export async function register(username,password){
 const res=await fetch(host+'/functions/v1/portion-register',{
  method:'POST',headers:{apikey:key,'x-portion-key':key,'Content-Type':'application/json'},
  body:JSON.stringify({username,password}),signal:AbortSignal.timeout(24000)
 })
 if(!res.ok){
  const messages={409:'Registrierung nicht möglich. Prüfe deine Angaben oder wähle einen anderen Namen.',429:'Zu viele Versuche. Bitte versuche es später erneut.',403:'Neue Registrierungen sind derzeit geschlossen.',400:'Bitte prüfe deinen Benutzernamen und dein Passwort.'}
  return messages[res.status]||'Registrierung derzeit nicht möglich. Bitte versuche es später erneut.'
 }
 return null
}
export async function loadDiary(id) {
 const {data,error}=await client.from('portion_diaries').select('diary,revision').eq('user_id',id).maybeSingle()
 if(error)throw error
 return data||{diary:initial,revision:null}
}
export async function accountSnapshot(id) {
 const [member,role,snapshot]=await Promise.all([
  client.from('portion_members').select('username').eq('user_id',id).single(),
  client.from('portion_admins').select('user_id').eq('user_id',id).maybeSingle(),
  loadDiary(id)
 ])
 if(member.error||role.error)throw member.error||role.error
 return {...snapshot,username:member.data.username,admin:!!role.data,id}
}
export async function persistDiary(id,diary,previous){
 const revision=newId()
 const table=client.from('portion_diaries')
 const request=previous?table.update({diary,revision}).eq('user_id',id).eq('revision',previous):table.insert({user_id:id,diary,revision})
 const {data,error}=await request.select('revision').maybeSingle()
 if(error&&error.code!=='23505')throw error
 if(!data)throw new Error('conflict')
 return data.revision
}
