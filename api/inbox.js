import {randomUUID,createHmac} from 'node:crypto'
import {record,imageType,equal} from '../lib/capture.js'
import {save,page,photo,remove} from '../lib/storage.js'
export default {async fetch(req){
 const env=process.env,key=env.INBOX_KEY
 const url=new URL(req.url),q=url.searchParams
 const headers={'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
 const reply=(data,status=200)=>Response.json(data,{headers,status})
 if(!key)return reply('Inbox unavailable',503)
 const sign=t=>createHmac('sha256',key).update('inbox:'+t).digest('hex')
 const cookie=(value,age)=>headers['Set-Cookie']='__Host-inbox='+value+'; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age='+age
 if(req.method!=='GET'&&req.headers.get('x-inbox')!=='1')return reply('Forbidden',403)
 if(req.method==='POST'&&q.has('logout')){cookie('',0);return reply(true)}
 if(req.method==='POST'&&q.has('login')){
  if(!equal(await req.text(),key))return reply('Incorrect access key',401)
  const exp=String(Date.now()+86400000)
  cookie(exp+'.'+sign(exp),86400)
  return reply(true)
 }
 const [,exp,sig]=req.headers.get('cookie')?.match(/(?:^|; )__Host-inbox=(\d+)\.([a-f0-9]+)/)||[]
 if(!(Number(exp)>Date.now()&&equal(sig,sign(exp))))return reply('Locked',401)
 try{
  const id=q.get('id')
  if(id!==null&&!/^[0-9a-f]{64}$/.test(id))return reply('Invalid item',400)
  if(req.method==='GET'&&id){
   const b=await photo(id)
   if(!b||!imageType(b))return reply('Missing image',404)
   return new Response(b,{headers:{...headers,'Content-Type':imageType(b)}})
  }
  if(req.method==='GET')return reply({...await page(q.get('cursor')),configured:!!(env.WA_TOKEN&&env.WA_APP_SECRET&&env.WA_PHONE_ID&&env.WA_FROM)})
  if(req.method==='DELETE'&&id){await remove(id);return reply(true)}
  if(req.method==='POST'){
   const form=await req.formData(),text=String(form.get('text')||'').trim(),file=form.get('image')
   const b=file?.size?Buffer.from(await file.arrayBuffer()):null
   if((!text&&!b)||text.length>50000||(b&&(!imageType(b)||b.length>4000000)))return reply('Enter text or attach a JPG, PNG or WebP up to 4 MB.',400)
   await save(record(randomUUID(),text,b?imageType(b):''),b)
   return reply(true)
  }
  return reply('Unsupported',405)
 }catch{return reply('Storage unavailable. Check the inbox database connection.',503)}
}}
