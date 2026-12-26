import {createClient} from 'npm:@supabase/supabase-js@2.121.0'

const cors={
 'Access-Control-Allow-Origin':'https://portion-kalorientracker.vercel.app',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Access-Control-Allow-Headers':'apikey, content-type, authorization, x-client-info, x-portion-key',
 'Cache-Control':'no-store'
}
function respond(status:number,code:string) {
 return Response.json({code},{status,headers:cors})
}
Deno.serve(async (req:Request)=>{
 const origin=req.headers.get('origin')
 if(origin&&origin!==cors['Access-Control-Allow-Origin'])return respond(403,'origin')
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors})
 if(req.method!=='POST')return respond(405,'method')
 try{
  // Publishable keys identify the project, they do not grant any user privileges.
  const allowed=Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}'))
  const key=req.headers.get('x-portion-key')||req.headers.get('apikey')
  if(!key||!allowed.includes(key))return respond(401,'project_key')
  if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>2048)return respond(400,'invalid')
  const stream=req.body?.getReader()
  if(!stream)return respond(400,'invalid')
  const payload=new Uint8Array(2048)
  let length=0
  while(true){
    const {value,done}=await stream.read()
    if(done)break
    if(value.length>payload.length-length){await stream.cancel();return respond(413,'invalid')}
    payload.set(value,length)
    length+=value.length
  }
  let body
  try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload.subarray(0,length)))}
  catch{return respond(400,'invalid')}
  if(typeof body?.username!=='string'||typeof body?.password!=='string')return respond(400,'invalid')
  const username=body.username.trim().toLowerCase(),password=body.password
  if(!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(username)||password.trim().length<12||new TextEncoder().encode(password).length>72)return respond(400,'invalid')
  const url=Deno.env.get('SUPABASE_URL')!
  const secret=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data:config,error:problem}=await admin.from('portion_settings').select('signups_open').eq('id',1).single()
  if(problem)return respond(503,'settings')
  if(!config?.signups_open)return respond(403,'closed')
  const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unavailable'
  const bytes=new TextEncoder().encode(Math.floor(Date.now()/3600000)+':'+ip)
  const bucket=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('')
  const {data:ok,error:limited}=await admin.rpc('portion_allow_signup',{ip_bucket:bucket})
  if(limited)return respond(503,'limit_unavailable')
  if(!ok)return respond(429,'limit')
  // Only an internal account alias is confirmed. Never accept email or role from callers.
  const {data,error}=await admin.auth.admin.createUser({email:username+'@portion.invalid',password,email_confirm:true})
  if(error||!data?.user){
    if(['email_exists','user_already_exists'].includes(error?.code||'')||error?.status===422)return respond(409,'unavailable')
    return respond(400,'registration')
  }
  const {error:insertError}=await admin.from('portion_members').insert({user_id:data.user.id,username})
  if(insertError){
   await admin.auth.admin.deleteUser(data.user.id)
   return respond(503,'membership')
  }
  return respond(201,'created')
 }catch{return respond(503,'temporarily_unavailable')}
})
