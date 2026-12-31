const $=id=>document.getElementById(id)
let items=[],cursor
function show(open){
 $('gate').hidden=open
 $('lock').hidden=$('desk').hidden=!open
 if(!open){items=[];$('cards').replaceChildren();$('add').reset();$('search').value=''}
}
async function request(path='',method='GET',body){
 $('notice').textContent=''
 const res=await fetch('/api/inbox'+path,{method,body,headers:{'X-Inbox':'1'}})
 if(res.status===401){show(false);if(method==='GET')return}
 if(!res.ok)throw Error(await res.json().catch(()=> 'Request failed. Please retry.'))
 return res.json()
}
function run(fn){return async event=>{
 event?.preventDefault()
 try{await fn()}catch(e){$('notice').textContent=e.message}
}}
function render(){
 const cards=$('cards'),filter=$('filter').value
 const matches=items.filter(i=>(filter==='All'||i.category===filter)&&i.text.toLowerCase().includes($('search').value.trim().toLowerCase()))
 $('count').textContent=items.length?matches.length+' of '+items.length+' loaded items':'Your inbox is empty. Save your first item above.'
 cards.replaceChildren()
 for(const i of matches){
  const card=document.createElement('article')
  function add(tag,text='',parent=card){
   const node=document.createElement(tag)
   node.textContent=text
   parent.append(node)
   return node
  }
  add('small',i.category)
  if(i.mime){
   const link=add('a')
   link.href='/api/inbox?id='+i.id
   link.target='_blank'
   link.rel='noopener'
   const img=add('img','',link)
   img.loading='lazy';img.alt='Open saved image';img.src=link.href
  }
  if(i.text&&!i.links.includes(i.text))add('div',i.text)
  for(const url of i.links){
   const link=add('a',url+' ↗')
   link.href=url;link.target='_blank';link.rel='noopener noreferrer'
  }
  const foot=add('footer')
  add('span',new Date(i.created).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}),foot)
  add('button','Delete',foot).onclick=run(async()=>{
   if(confirm('Permanently delete this item?')){
    await request('?id='+i.id,'DELETE')
    items=items.filter(x=>x.id!==i.id);render()
   }
  })
  cards.append(card)
 }
 $('more').hidden=!cursor
}
async function load(older=false){
 const data=await request(older?'?cursor='+encodeURIComponent(cursor):'')
 if(!data)return
 items=older?items.concat(data.items):data.items
 cursor=data.cursor
 $('state').textContent=data.configured?'WhatsApp configured':'WhatsApp setup pending'
 show(true);render()
}
$('gate').onsubmit=run(async()=>{
 await request('?login','POST',$('key').value.trim())
 $('gate').reset()
 await load()
})
$('lock').onclick=run(async()=>{show(false);await request('?logout','POST');location.reload()})
$('more').onclick=run(()=>load(true))
$('refresh').onclick=run(()=>load())
$('search').oninput=$('filter').onchange=render
$('add').onsubmit=run(async()=>{
 const form=$('add'),data=new FormData(form)
 if(data.get('image').size>4000000)throw Error('Choose an image under 4 MB.')
 form.querySelector('button').disabled=true
 try{
  await request('','POST',data)
  form.reset();form.parentNode.open=false;$('search').value='';$('filter').value='All'
  await load()
 }finally{form.querySelector('button').disabled=false}
})
run(load)()
