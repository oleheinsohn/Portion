import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const headers=Object.fromEntries(JSON.parse(read('vercel.json')).headers[0].headers.map(x=>[x.key,x.value]))
test('Browser policies keep code local and allow the photo model',()=>{
 const policy=headers['Content-Security-Policy']
 assert.match(policy,/script-src 'self' 'wasm-unsafe-eval';/)
 for(const clause of ['frame-ancestors','object-src','base-uri'])assert.ok(policy.includes(clause+" 'none'"))
 assert.equal(headers['X-Content-Type-Options'],'nosniff')
 assert.match(headers['Permissions-Policy'],/camera=\(self\)/)
})
test('Only public Supabase configuration goes into the browser',()=>{
 const browser=read('src/account.js')
 assert.doesNotMatch(browser,/SERVICE_ROLE|sb_secret_|SUPABASE_SECRET/)
 assert.match(browser,/VITE_SUPABASE_PUBLISHABLE_KEY/)
 assert.match(read('.vercelignore'),/^\.env\*$/m)
})
