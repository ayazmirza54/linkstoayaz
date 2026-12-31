import {get,put,list,del} from '@vercel/blob'
const options={access:'private',addRandomSuffix:false,allowOverwrite:true}
const key=id=>'inbox/meta/'+id+'.json'
const asset=id=>'inbox/images/'+id
async function read(path){
 const blob=await get(path,{access:'private',useCache:false})
 if(!blob)return null
 return Buffer.from(await new Response(blob.stream).arrayBuffer())
}
export const photo=id=>read(asset(id))
export async function save(row,bytes){
 if(bytes)await put(asset(row.id),bytes,{...options,contentType:row.mime})
 await put(key(row.id),JSON.stringify(row),{...options,contentType:'application/json'})
}
export async function page(cursor){
 // Sort by upload time before paging, since blob paths are ordered by hash.
 const all=[]
 let next
 do{
  const batch=await list({prefix:'inbox/meta/',cursor:next,limit:1000})
  all.push(...batch.blobs)
  next=batch.cursor
 }while(next)
 all.sort((a,b)=>b.uploadedAt-a.uploadedAt||a.pathname.localeCompare(b.pathname))
 const start=cursor?all.findIndex(b=>b.pathname===cursor)+1:0
 const rows=all.slice(start,start+24)
 const items=await Promise.all(rows.map(async b=>{
  const raw=await read(b.pathname)
  return raw?JSON.parse(raw.toString()):null
 }))
 return {items:items.filter(Boolean),cursor:start+rows.length<all.length?rows.at(-1).pathname:null}
}
export async function remove(id){await del([key(id),asset(id)])}
