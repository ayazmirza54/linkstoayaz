import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import inbox from '../api/inbox.js'
import webhook from '../api/whatsapp.js'

const request=(path,init)=>new Request('https://localhost/api/'+path,init)
const api=(path,init)=>inbox.fetch(request('inbox'+path,init))
const hook=(path,init)=>webhook.fetch(request('whatsapp'+path,init))
test('private endpoints reject missing credentials and forged sessions',async()=>{
 process.env.INBOX_KEY='test-key'
 const headers={'x-inbox':'1'}
 assert.equal((await api('')).status,401)
 assert.equal((await api('?login',{method:'POST',body:'test-key'})).status,403)
 assert.equal((await api('?login',{method:'POST',headers,body:'wrong'})).status,401)
 const response=await api('?login',{method:'POST',headers,body:'test-key'})
 const cookie=response.headers.get('set-cookie')
 assert.match(cookie,/Secure; HttpOnly; Path=\/; SameSite=Strict/)
 headers.cookie=cookie.split(';')[0]
 assert.equal((await api('?id=bad',{headers})).status,400)
 assert.equal((await api('?id=bad',{headers:{cookie:headers.cookie+'a'}})).status,401)
 assert.equal((await api('?logout',{method:'POST',headers})).headers.get('set-cookie').endsWith('Max-Age=0'),true)
})
test('Meta challenge and signed delivery with an unrelated sender',async()=>{
 Object.assign(process.env,{WA_VERIFY_TOKEN:'verify',WA_TOKEN:'mock',WA_FROM:'123',WA_PHONE_ID:'456',WA_APP_SECRET:'secret'})
 const challenge='?hub.mode=subscribe&hub.challenge=12345&hub.verify_token='
 assert.equal((await hook(challenge+'wrong')).status,403)
 assert.equal(await (await hook(challenge+'verify')).text(),'12345')
 const body=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{value:{metadata:{phone_number_id:'456'},messages:[{id:'ignore',from:'000',text:{body:'ignored'}}]}}]}]})
 assert.equal((await hook('',{method:'POST',body})).status,403)
 const sig='sha256='+createHmac('sha256','secret').update(body).digest('hex')
 assert.equal((await hook('',{method:'POST',body,headers:{'x-hub-signature-256':sig}})).status,200)
})
