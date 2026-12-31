import {equal,signed,ingest} from '../lib/capture.js'
import {save} from '../lib/storage.js'
export default {async fetch(req){
 const env=process.env
 const q=new URL(req.url).searchParams
 const respond=(status,body='')=>new Response(body,{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain'}})
 if(req.method==='GET'){
  if(q.get('hub.mode')==='subscribe' && equal(env.WA_VERIFY_TOKEN,q.get('hub.verify_token')))return respond(200,q.get('hub.challenge'))
  return respond(403)
 }
 if(req.method!=='POST')return respond(405)
 const raw=Buffer.from(await req.arrayBuffer())
 if(!signed(raw,req.headers.get('x-hub-signature-256'),env.WA_APP_SECRET))return respond(403)
 if(!env.WA_TOKEN||!env.WA_PHONE_ID||!env.WA_FROM)return respond(503)
 try{await ingest(JSON.parse(raw),env,save);return respond(200,'OK')}
 catch{return respond(503)}
}}
