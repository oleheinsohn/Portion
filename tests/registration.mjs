import {stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=readFileSync('supabase/functions/portion-register/index.ts','utf8').replace(/^import .*$/m,'')
let handler
const Deno={serve:fn=>handler=fn,env:{get:k=>k==='SUPABASE_PUBLISHABLE_KEYS'?'{"default":"demo"}':undefined}}
const stub=()=>({from:()=>({select:()=>({eq:()=>({single:()=>({data:{signups_open:false}})})})})})
Function('Deno','createClient',stripTypeScriptTypes(code))(Deno,stub)
for(const [origin,body,status] of [['https://portion-kalorientracker.vercel.app',JSON.stringify({username:'example',password:'Example-Test-Only'}),403],['https://portion-kalorientracker.vercel.app',' '.repeat(2050),413],['https://portion-kalorientracker.vercel.app','{}',400],['https://other.invalid','{}',403]]){
 const res=await handler(new Request('https://unit.invalid/',{method:'POST',headers:{origin,'content-type':'application/json',apikey:'demo'},body}))
 assert.equal(res.status,status)
}
console.log('Edge local checks OK')
