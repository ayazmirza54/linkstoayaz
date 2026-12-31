import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
export function equal(a,b){
 if(!a||!b)return false
 const x=Buffer.from(a), y=Buffer.from(b)
 return x.length===y.length && timingSafeEqual(x,y)
}
export function signed(raw,signature,secret){
 return secret && equal('sha256='+createHmac('sha256',secret).update(raw).digest('hex'),signature)
}
export function record(id,body,mime='',created=Date.now()){
 const text=body.trim()
 const links=[...new Set((text.match(/https?:\/\/[^\s<>"']+/gi)||[]).map(s=>s.replace(/[.,!?;]+$/,'')).filter(s=>URL.canParse(s)))]
 const category=mime?'Images':text.replace(/https?:\/\/\S+/gi,'').trim().length>240?'Articles':links.length?'Links':'Notes'
 return {id:createHash('sha256').update(id).digest('hex'),text,links,category,mime,created}
}
export function imageType(b){
 if(b.subarray(0,3).toString('hex')==='ffd8ff')return 'image/jpeg'
 if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'image/png'
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp'
 return ''
}
async function download(id,env){
 if(!/^\d+$/.test(id))throw Error('media id')
 const opts={headers:{Authorization:'Bearer '+env.WA_TOKEN},redirect:'error'}
 const info=await fetch('https://graph.facebook.com/'+(env.WA_VERSION||'v23.0')+'/'+id+'?phone_number_id='+encodeURIComponent(env.WA_PHONE_ID),opts)
 if(!info.ok)throw Error('metadata')
 const {url,file_size}=await info.json()
 const u=new URL(url)
 if(u.origin!=='https://lookaside.fbsbx.com'||file_size>6_000_000)throw Error('media')
 const res=await fetch(u,opts)
 if(!res.ok)throw Error('download')
 const bytes=Buffer.from(await res.arrayBuffer())
 if(!imageType(bytes)||bytes.length>6_000_000)throw Error('format')
 return bytes
}
export async function ingest(payload,env,save,media=download){
 if(payload.object!=='whatsapp_business_account'||!env.WA_FROM||!env.WA_PHONE_ID)return
 for(const entry of payload.entry||[])for(const {value} of entry.changes||[]){
  if(value?.metadata?.phone_number_id!==env.WA_PHONE_ID)continue
  for(const m of value.messages||[]){
   if(m.from!==env.WA_FROM||!m.id)continue
   const attachment=m.image||(m.document?.mime_type?.startsWith('image/')&&m.document)
   const text=m.text?.body||attachment?.caption||''
   if(!attachment&&!text.trim())continue
   const bytes=attachment?await media(attachment.id,env):null
   await save(record(m.id,text,bytes?imageType(bytes):'',Number(m.timestamp)*1000||Date.now()),bytes)
  }
 }
}
