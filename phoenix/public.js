(()=>{
 const panel=document.getElementById('org-search')
 if(panel){
  const rows=Array.from(panel.querySelectorAll('.pub-row'))
  const selects=Array.from(panel.querySelectorAll('[data-filter]'))
  const text=panel.querySelector('#org-term')
  const norm=s=>s.normalize('NFKD').replace(/\p{Mark}/gu,'').toLowerCase()
  const terms=rows.map(e=>norm(e.textContent+' '+e.dataset.keys))
  const params=new URLSearchParams(location.search)
  for(const field of selects){
   const value=params.get(field.dataset.filter)
   if(value&&Array.from(field.options).some(o=>o.value===value))field.value=value
  }
  function update(){
   let count=0
   const query=norm(text.value).trim().split(/\s+/)
   const chosen=selects.filter(f=>f.value)
   rows.forEach((el,i)=>{
    el.hidden=!chosen.every(f=>el.dataset[f.dataset.filter].split(' ').includes(f.value))||!query.every(q=>terms[i].includes(q))
    if(!el.hidden)count++
   })
   panel.querySelector('#org-total').textContent=count+' / '+rows.length
   panel.querySelector('#org-empty').hidden=!!count
   const filters=new URLSearchParams(chosen.map(f=>[f.dataset.filter,f.value]))
   for(const a of document.querySelectorAll('.switch')){
    const url=new URL(a.href)
    url.search=filters.toString()
    a.href=url.href
   }
   if(location.protocol!=='file:'){
    const current=new URL(location.href)
    for(const f of selects)current.searchParams.delete(f.dataset.filter)
    for(const [k,v] of filters)current.searchParams.set(k,v)
    history.replaceState(history.state,'',current)
   }
  }
  text.addEventListener('input',update)
  for(const f of selects)f.addEventListener('change',update)
  panel.querySelector('#org-clear').addEventListener('click',()=>{
   for(const field of selects)field.value=''
   text.value=''
   update()
  })
  update()
 }
 const openTopic=()=>{
  const item=document.getElementById(location.hash.slice(1))
  if(item?.matches('details[id]'))item.open=true
 }
 openTopic()
 addEventListener('hashchange',openTopic)
 const intake=document.querySelector('#intake')
 if(intake)for(const a of document.querySelectorAll('[data-intent]')){
  a.addEventListener('click',()=>{
   if(intake.hidden)document.querySelector('#draft .edit').click()
   const {area,who,scope}=intake.elements
   const role=a.dataset.for
   intake.dataset.subject=a.closest('details').querySelector('summary').textContent.trim()
   area.value=a.dataset.intent
   who.value=role==='overseas'?(area.value==='company'?'export':'chinese'):role
   scope.value=role==='overseas'?'localLaw':'both'
   area.dispatchEvent(new Event('change',{bubbles:true}))
  })
 }
})()
