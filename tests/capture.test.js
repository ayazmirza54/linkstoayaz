import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {signed,ingest,record} from '../lib/capture.js'
test('raw message authentication',()=>{
 const raw='{"test": 1}',sig='sha256='+createHmac('sha256','secret').update(raw).digest('hex')
 assert.ok(signed(raw,sig,'secret'))
 assert.ok(!signed(raw+' ',sig,'secret'))
 assert.ok(!signed(raw,'',''))
})
test('text and web links',()=>{
 assert.equal(record('a','word '.repeat(80)).category,'Articles')
 assert.deepEqual(record('a','https://a.com https://b.org javascript:void(0)').links,['https://a.com','https://b.org'])
})
test('allowlisted sender, destination, image, retries',async()=>{
 const messages=[{from:'1',id:'abc',text:{body:'hi'}},{from:'2',id:'bad',text:{body:'spam'}},{from:'1',id:'img',image:{id:'5',caption:'screen'}}]
 const data={object:'whatsapp_business_account',entry:[{changes:[{value:{metadata:{phone_number_id:'3'},messages}}]}]}
 const rows=new Map()
 for(const phone of ['4','3','3']){
  await ingest(data,{WA_FROM:'1',WA_PHONE_ID:phone},r=>rows.set(r.id,r),async()=>Buffer.from('89504e470d0a1a0a','hex'))
  assert.equal(rows.size,phone==='4'?0:2)
 }
 assert.equal([...rows.values()][1].mime,'image/png')
})
