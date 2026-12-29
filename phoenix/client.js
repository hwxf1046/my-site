(() => {
  'use strict'
  const $ = (selector,root=document) => root.querySelector(selector)
  const all = (selector,root=document) => Array.from(root.querySelectorAll(selector))
  const en = document.documentElement.lang !== 'zh-CN'
  const messages=JSON.parse(document.body.dataset.script)
  const t = (zh,english) => messages[english] ?? (en ? english : zh)
  const query = new URLSearchParams(location.search)
  const local = location.protocol === 'file:'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (local) {
    for (const el of all('a[href],form.search')) {
      const attr = el.tagName === 'A' ? 'href' : 'action'
      const dest = el.getAttribute(attr)
      if (!dest.startsWith('.')) continue
      const url = new URL(dest,location.href)
      if (url.pathname.endsWith('/')) url.pathname += 'index.html'
      el.setAttribute(attr, url.href)
    }
  }
  // Only fixed language codes go to reception. Keep drafts, personal data and filters local.
  const reception = "https://170.106.147.219/consult/?lang="
  if(reception){
    const locale = document.documentElement.lang.split('-')[0]
    const target = reception+(['zh','en','ja','ko','de','fr','es','pt','ru','it'].includes(locale)?locale:'zh')
    for(const a of all('a[href*="/consult/"]:not(.switch),a[href*="?site=globalphoenixlaw.com&lang="]')){
      if(a.classList.contains('backup-support'))continue
      const href = new URL(a.href)
      if(href.href===target || (href.origin==='https://suki.lenaaai.com' && href.searchParams.get('site')==='globalphoenixlaw.com') || (href.origin===location.origin && /\/consult\/(?:index\.html)?$/.test(href.pathname))){
        a.href = target
        a.referrerPolicy = 'no-referrer'
      }
    }
  }
  const toggles = all('[data-toggle]')
  function toggle(control,open) {
    control.setAttribute('aria-expanded',String(open))
    const panel = document.getElementById(control.dataset.toggle)
    if(open)for(const other of toggles)if(other!==control && !document.getElementById(other.dataset.toggle).contains(control))toggle(other,false)
    if (panel.id === 'nav') panel.classList.toggle('open',open)
    else panel.hidden = !open
  }
  for (const control of toggles) {
    control.addEventListener('click',() => toggle(control,control.getAttribute('aria-expanded') !== 'true'))
    const close = e => {
      if (!control.parentElement.contains(e.target) && !document.getElementById(control.dataset.toggle).contains(e.target)) toggle(control,false)
    }
    document.addEventListener('click', close)
    document.addEventListener('focusin', close)
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    const open = toggles.find(button => button.getAttribute('aria-expanded') === 'true')
    if (open) {toggle(open,false); open.focus()}
  })

  // Keep background media local and attach the source only when it is viewed.
  const saveData=Boolean(navigator.connection?.saveData)
  const playFilm=async (container,start)=>{
    const video=$('video',container)
    if(start){
      if(!video.hasAttribute('src'))video.src=video.dataset.src
      try{await video.play()}catch{container.classList.remove('playing')}
    }else video.pause()
  }
  const visible = new IntersectionObserver(entries=>{
    for (const item of entries){
      const el=item.target
      if(!item.isIntersecting || item.intersectionRatio<0.2) playFilm(el,false)
      else if(!el.closest('[hidden]') && !reduce && !saveData && !el.dataset.paused)playFilm(el,true)
    }
  },{threshold:[0,.2,.55]})
  for(const el of all('.film')){
    const video=$('video',el),button=$('.play',el)
    const sync=()=>{
      el.classList.toggle('playing',!video.paused)
      button.setAttribute('aria-label',video.paused?button.dataset.start:button.dataset.stop)
    }
    video.addEventListener('play',sync)
    video.addEventListener('pause',sync)
    button.addEventListener('click',()=>{
      if(video.paused)delete el.dataset.paused
      else el.dataset.paused='1'
      playFilm(el,video.paused)
    })
    visible.observe(el)
  }
  const panel=$('#reel')
  if(panel){
    const video=$('video',panel)
    const playlist=video.dataset.queue.split('|')
    let current=0
    const showPart=()=>{
      video.src=playlist[current]
      video.play().catch(()=>{})
    }
    $('[data-open-reel]').addEventListener('click',()=>{
      current=0
      panel.showModal()
      showPart()
    })
    video.addEventListener('ended',()=>{
      if(++current<playlist.length)showPart()
      else panel.close()
    })
    panel.addEventListener('close',()=>video.pause())
    panel.addEventListener('click',e=>{if(e.target===panel)panel.close()})
    $('.dismiss',panel).addEventListener('click',()=>panel.close())
  }
  const cover=$('.cover')
  const mast=$('.mast')
  const tint=$('meta[name="theme-color"]')
  function setTint(dark){
    const value=dark?'#101620':'#ffffff'
    if(tint&&tint.content!==value)tint.content=value
  }
  setTint(Boolean(cover))
  const scope=$('.scope')
  const cards=all('.show'),folio=$('.folio b')
  let queued=false
  const updateView=()=>{
    queued=false
    const height=innerHeight
    if(cover){
      const visible=cover.getBoundingClientRect().bottom>mast.offsetHeight
      setTint(visible)
      mast.classList.toggle('over-photo',visible)
      mast.classList.toggle('scrolled',scrollY>30)
    }
    if(folio){
      const selected=cards.filter(card=>card.getBoundingClientRect().top<height*.52).at(-1)||cards[0]
      if(selected&&folio.textContent!==selected.dataset.folio)folio.textContent=selected.dataset.folio
    }
  }
  if(cover||folio){
    const nextFrame=()=>{if(!queued){queued=true;requestAnimationFrame(updateView)}}
    addEventListener('scroll',nextFrame,{passive:true})
    addEventListener('resize',nextFrame)
    updateView()
  }
  if(!reduce&&'IntersectionObserver' in window){
    const reveal=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){
        reveal.unobserve(e.target)
        e.target.animate([{transform:'translateY(28px)',opacity:.25},{transform:'none',opacity:1}],{duration:680,easing:'cubic-bezier(.22,.74,.27,1)'})
      }
    },{rootMargin:'0px 0px -3% 0px'})
    all('.service-photo,.caption,.section-head,.samples a,.feature-copy,.featured-help,.edition-card,.issue-head').forEach(el=>reveal.observe(el))
  }
  const sheet=$('#copy-sheet')
  // The directory is fetched only when a visitor opens the search dialog.
  const quick=$('#guide-search'),trigger=$('.open-search')
  const fold=text=>text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim()
  const aliases=[
    ['授权','许可','使用权','版权','著作权'],['摄影','照片','图片'],['物流','运输','货运'],['装修','家装'],['移民','签证','居留'],
    ['licensing','licence','license','copyright'],['photography','photograph','photo','image'],
    ['許諾','ライセンス','著作権'],['版権','著作権'],['이용 허락','라이선스','저작권'],
    ['lizenz','urheberrecht','nutzungsrecht'],['licence','autorisation'],['licencia','autorizacion'],
    ['licenca','autorizacao','licenciamento'],['aluguel','arrendamento','locacao'],['fotografia','foto','imagem'],
    ['лицензирование','лицензия','лицензию','лицензии'],['аренда','аренды','аренду','наем жилья'],['фото','фотография','снимок'],
    ['licenza','autorizzazione'],['affitto','locazione','canone di affitto'],['foto','fotografia','immagine']
  ]
  const words=value=>fold(value).split(/\s+/u).filter(Boolean)
  // Short Latin abbreviations must match a word, not a piece of a place or name.
  const contains=(text,t)=>/^[a-z]{1,2}$/.test(t)?new RegExp('(?:^|[^a-z])'+t+'(?![a-z])').test(text):text.includes(t)
  const matches=(text,terms)=>terms.every(t=>contains(text,t)||aliases.some(group=>group.includes(t)&&group.some(word=>text.includes(word))))
  if(quick&&trigger&&quick.showModal&&!local){
    let catalog,loading
    const input=$('input',quick),results=$('.quick-results',quick),count=$('.quick-count',quick),empty=$('.no-hits',quick)
    const showMore=document.createElement('button')
    const language=document.documentElement.lang.split('-')[0]
    showMore.type='button'
    showMore.className='quick-more'
    showMore.textContent=({zh:'显示更多结果',en:'Show more results',ja:'検索結果をもっと見る',ko:'검색 결과 더 보기',de:'Weitere Treffer',fr:'Plus de résultats',es:'Ver más resultados',pt:'Mostrar mais resultados',ru:'Показать ещё',it:'Mostra altri risultati'})[language]||'Show more results'
    let limit=10
    function renderHits(expand=false){
      const previous=expand===true?limit:0
      limit=previous+10
      if(!catalog)return
      const terms=words(input.value)
      const matched=terms.length?catalog.filter(x=>matches(x.index,terms)).sort((a,b)=>Number(terms.every(t=>b.index.includes(t)))-Number(terms.every(t=>a.index.includes(t)))):catalog.filter(x=>x.industry).sort((a,b)=>a.sequence-b.sequence)
      const list=terms.length?matched.slice(0,limit):matched.slice(0,5)
      count.textContent=terms.length?quick.dataset.count+' · '+list.length+' / '+matched.length:quick.dataset.curated
      empty.hidden=matched.length!==0
      const fragment=document.createDocumentFragment()
      for(const hit of list){
        const a=document.createElement('a'),title=document.createElement('span'),topic=document.createElement('small')
        a.href=hit.url
        title.textContent=hit.title
        topic.textContent=hit.topic
        a.append(title,topic)
        fragment.append(a)
      }
      const top=results.scrollTop
      results.replaceChildren(fragment)
      if(terms.length&&matched.length>limit)results.append(showMore)
      results.scrollTop=previous?top:0
      if(previous)results.children[previous]?.focus({preventScroll:true})
    }
    showMore.addEventListener('click',()=>renderHits(true))
    async function openQuick(){
      if(quick.open)return
      for(const toggleButton of toggles)if(toggleButton.getAttribute('aria-expanded')==='true')toggle(toggleButton,false)
      quick.showModal()
      input.focus({preventScroll:true})
      if(catalog){renderHits();return}
      count.textContent='…'
      if(loading)return
      loading=true
      try{
        const base=new URL(quick.dataset.url,location.href)
        const fromPage=document.body.dataset.page==='guides'
        let root=document
        if(!fromPage){
          const res=await fetch(base,{credentials:'omit',referrerPolicy:'no-referrer'})
          if(!res.ok)throw Error('unavailable')
          const temp=document.createElement('template')
          temp.innerHTML=await res.text()
          root=temp.content
        }
        const rows=all('.entry',root)
        const tally=new Map()
        catalog=rows.map(row=>{
          const url=new URL(row.getAttribute('href'),base)
          const group=url.pathname.match(/industry-(trade|creative|consumer)-/)?.[1]
          const sequence=tally.get(group)||0
          tally.set(group,sequence+1)
          return {sequence,url:url.href,title:$('h2',row).textContent,topic:$('small',row).textContent,industry:url.pathname.includes('/guides/industry-'),index:fold(row.textContent)}
        }).filter(x=>new URL(x.url).origin===location.origin)
        if(!catalog.length)throw Error('empty')
        renderHits()
      }catch{catalog=null;count.textContent=quick.dataset.fail}
      finally{loading=false}
    }
    trigger.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();openQuick()})
    input.addEventListener('input',()=>renderHits())
    input.addEventListener('keydown',e=>{
      if(e.isComposing)return
      if(e.key==='Escape'){e.preventDefault();quick.close();return}
      if(e.key==='ArrowDown'){e.preventDefault();$('a',results)?.focus()}
      if(e.key==='Enter'){e.preventDefault();$('a',results)?.click()}
    })
    results.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        if(e.key==='ArrowDown')e.target.nextElementSibling?.focus()
        else (e.target.previousElementSibling||input).focus()
      }
    })
    quick.addEventListener('click',e=>{if(e.target===quick)quick.close()})
    $('[data-cancel]',quick).addEventListener('click',()=>quick.close())
    quick.addEventListener('close',()=>{input.value='';trigger.focus({preventScroll:true})})
    document.addEventListener('keydown',e=>{
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!$('dialog[open]')){e.preventDefault();openQuick()}
    })
  }
  const reader=$('.reader-tools')
  if(reader){
    const share=$('[data-share]',reader),shareLabel=$('span',share),initial=shareLabel.textContent
    const fallback=$('input',reader)
    let clear
    share.addEventListener('click',async()=>{
      const url=$('link[rel=canonical]').href
      try{
        await navigator.clipboard.writeText(url)
        shareLabel.textContent=share.dataset.done
        clearTimeout(clear);clear=setTimeout(()=>{shareLabel.textContent=initial},2400)
      }catch{fallback.hidden=false;fallback.value=url;fallback.select()}
    })
    $('[data-print]',reader).addEventListener('click',()=>window.print())
    const line=$('.reading-line'),note=$('.note-body')
    let locked=false
    const progress=()=>{
      locked=false
      const rect=note.getBoundingClientRect()
      const pct=Math.max(0,Math.min(1,scrollY/Math.max(1,scrollY+rect.bottom-innerHeight+32)))
      line.style.transform='scaleX('+pct+')'
    }
    const schedule=()=>{if(!locked){locked=true;requestAnimationFrame(progress)}}
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);progress()
  }
  const journey=$('.journey')
  if(journey){
    const initial=journey.dataset.current,nav=$('.issue-links',journey)
    for(const anchor of all('a',nav)){
      const change=()=>{journey.dataset.current=anchor.getAttribute('href').match(/industry\/(trade|creative|consumer)/)?.[1]||'trade'}
      anchor.addEventListener('pointerenter',change)
      anchor.addEventListener('focus',change)
    }
    nav.addEventListener('pointerleave',()=>{journey.dataset.current=initial})
    nav.addEventListener('focusout',()=>{journey.dataset.current=initial})
  }
  if(sheet)sheet.addEventListener('click',async()=>{
    const node=$('#sheet')
    try{await navigator.clipboard.writeText(node.textContent);$('span',sheet).textContent=sheet.dataset.ok}
    catch{
      const range=document.createRange();range.selectNodeContents(node)
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range)
      $('span',sheet).textContent=sheet.dataset.manual
    }
  })
  const rail=$('#cities')
  if (rail) for(const button of all('[data-slider=cities] button')){
    button.addEventListener('click',() => {
      const delta=Number(button.dataset.step)
      const max=rail.scrollWidth-rail.clientWidth
      const width=rail.children[1].offsetLeft-rail.children[0].offsetLeft
      let left=rail.scrollLeft+width*delta
      if(delta===1 && rail.scrollLeft>=max-2)left=0
      if(delta===-1 && rail.scrollLeft<2)left=max
      rail.scrollTo({left,behavior:reduce?'instant':'smooth'})
    })
  }

  const search=$('.search')
  const intake=$('#intake')
  const alternate=all('.switch')
  const abroad=query.get('abroad')==='1'
  const filters=['place','area','lang']
  const valid={}
  for(const key of filters){
    const select=$('select[name='+key+']')
    if(select && query.has(key) && all('option',select).some(o=>o.value===query.get(key))){
      select.value=valid[key]=query.get(key)
    }
  }
  function applyTo(el,values) {
    if(Array.isArray(el))return el.forEach(link=>applyTo(link,values))
    const url=new URL(el.href)
    url.search=new URLSearchParams(Object.entries(values).filter(([,v])=>v)).toString()
    el.href=url.href
  }
  if($('#topic')){
    const topic=$('#topic'),keyword=$('#keyword'),more=$('#more-guides')
    const entries=all('.entry'),tabs=all('[data-tab]')
    const normalize=fold
    const index=entries.map(row=>normalize(row.textContent))
    if(all('option',topic).some(o=>o.value===query.get('topic')))topic.value=query.get('topic')
    for(const tab of tabs)tab.addEventListener('click',()=>{topic.value=tab.dataset.tab;filter(true)})
    let perPage=Math.max(12,Math.min(entries.length,Number(history.state?.guideLimit)||12))
    function filter(reset){
      if(reset)perPage=12
      if(!local&&history.state?.guideLimit!==perPage)history.replaceState({...history.state,guideLimit:perPage},'')
      let total=0
      const term=words(keyword.value)
      for(const [n,row] of entries.entries()){
        const match=(!topic.value || row.dataset.topic===topic.value) && matches(index[n],term)
        if(match)total++
        row.hidden=!match || total>perPage
      }
      $('#total').textContent=total+' / '+entries.length
      $('#no-guides').hidden=total!==0
      more.hidden=total<=perPage
      for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.tab===topic.value))
      applyTo(alternate,{topic:topic.value})
      if(!local&&new URLSearchParams(location.search).get('topic')!==topic.value){
        const url=new URL(location.href)
        if(topic.value)url.searchParams.set('topic',topic.value)
        else url.searchParams.delete('topic')
        history.replaceState(history.state,'',url)
      }
    }
    topic.addEventListener('change',()=>filter(true))
    keyword.addEventListener('input',()=>filter(true))
    more.addEventListener('click',()=>{
      const firstNew=perPage
      perPage+=12
      filter(false)
      entries.filter(row=>!row.hidden)[firstNew]?.focus({preventScroll:true})
    })
    $('#reset-guides').addEventListener('click',()=>{topic.value='';keyword.value='';filter(true);keyword.focus()})
    filter(false)
  }
  if(search){
    const values=()=>Object.fromEntries(new FormData(search))
    const count=$('#count')
    if(count){
      const cards=all('.lawyer')
      const overseas=abroad && !valid.place
      if(overseas){
        const control=search.elements.place
        control.options[0].textContent=t('海外地区','Overseas')
        valid.abroad='1'
        const extra=new Option(t('全部地区','All locations'),'all')
        control.add(extra,1)
      }
      const matches=cards.filter(card=>{
        const included=(!overseas || !card.dataset.place.split(' ').includes('cn')) &&
          filters.every(key=>!valid[key] || card.dataset[key].split(' ').includes(valid[key]))
        card.hidden=!included
        return included
      })
      count.textContent=matches.length
      $('#empty').hidden=matches.length>0
      applyTo(alternate,valid)
      if(!reception)for(const a of all('.gate a,.nav-consult'))applyTo(a,valid)
    }
    const selected=()=>{
      const data=values()
      if(data.place==='all')data.place=''
      else if(abroad && !data.place)data.abroad='1'
      return data
    }
    search.addEventListener('change',()=>applyTo(alternate,selected()))
    search.addEventListener('submit',e=>{
      e.preventDefault()
      const url=new URL(search.action)
      url.search=new URLSearchParams(Object.entries(selected()).filter(([,v])=>v)).toString()
      location.assign(url.href)
    })
  }

  if(intake){
    const draft=$('#draft')
    const preview=$('pre',draft)
    const feedback=$('[role=status]',draft)
    const fields=all('input,select,textarea',intake)
    const locationName=query.get('place')
    const cities=JSON.parse(intake.dataset.places)
    if(Object.hasOwn(cities,locationName)){
      intake.elements.location.value=cities[locationName]
      valid.place=locationName
    }
    applyTo(alternate,valid)
    intake.addEventListener('change',()=>applyTo(alternate,{...valid,area:intake.elements.area.value,lang:intake.elements.lang.value}))
    for(const field of fields)field.addEventListener('input',()=>field.setCustomValidity(''))
    intake.addEventListener('submit',e=>{
      e.preventDefault()
      for(const field of fields){
        if(!field.value.trim()) {
          field.setCustomValidity(t('请填写此项','Please complete this field.'))
          return field.reportValidity()
        }
      }
      preview.textContent=fields.map(f=>{
        const label=f.closest('label').firstChild.textContent
        const value=f.tagName==='SELECT'?f.selectedOptions[0].textContent:f.value.trim()
        return label+(en?': ':'：')+value
      }).join('\n\n')
      const compose=$('.compose',draft)
      compose.href=compose.href.split('?')[0]+'?subject='+encodeURIComponent(intake.dataset.subject)+'&body='+encodeURIComponent(preview.textContent)
      feedback.textContent=''
      intake.hidden=true
      draft.hidden=false
      draft.focus()
    })
    $('.edit',draft).addEventListener('click',()=>{
      draft.hidden=true
      intake.hidden=false
      fields[0].focus()
    })
    $('.copy',draft).addEventListener('click',async()=>{
      try{
        await navigator.clipboard.writeText(preview.textContent)
        feedback.textContent=t('已复制，仍需自行发送。','Copied. You still need to send it.')
      }catch{
        const range=document.createRange()
        range.selectNodeContents(preview)
        const selection=window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        feedback.textContent=t('已选中草稿，请手动复制。','Draft selected. Please copy it manually.')
      }
    })
    $('button[type=submit]',intake).disabled=false
  }
})()

