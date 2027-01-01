'use strict'
let ticket=location.hash.startsWith('#k=')?location.hash.slice(3):''
if(ticket)history.replaceState(null,'',location.pathname+location.search)
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)), root=$('#app')
const demo=window.tour!==undefined
let route,params,user,cover,book,students,teachers,copy,timer,lastFocusCheck=0
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const paths={arrow:'M3 12h18m-7-7 7 7-7 7',back:'M21 12H3m7-7-7 7 7 7',up:'M5 19 19 5M6 5h13v13',menu:'M2 5h20M2 12h20M2 19h20',login:'M15 21h5V3h-5M3 12h12m-5-5 5 5-5 5',play:'M6 4v16l14-8z',pause:'M7 4v16M17 4v16',user:'M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M4 21a8 7 0 0 1 16 0',qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4h-4m-3-3v3m7-7h.1',house:'M3 10l9-7 9 7v11H3zM9 21v-7h6v7',photo:'M2 4h20v16H2zM2 17l6-6 5 5 3-3 6 5M15 8h1',mail:'M2 4h20v16H2zM2 5l10 8L22 5',book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',shield:'M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const art=[
'M37 82V69Q38 52 61 49L75 62 89 49Q112 52 113 69V82ZM59 49l5 18 11-5 11 5 5-18M72 65l-3 17m9-17 3 17M59 26a16 17 0 1 0 32 0 16 17 0 1 0-32 0M59 26q14 1 21-10l11 10M42 48a12 13 0 1 1 7-23m-16 26Q10 55 11 76h19m78-28a12 13 0 1 0-7-23m16 26q23 4 22 25h-19M14 22l-5-7m13 0-1-9m109 11 2-10m5 15 7-6',
'M22 12h107v59H22zM16 71h119v6H16zM40 77l-6 14m72-14 6 14M43 37l-7 16m7-16 7 16m-10-6h7m10-8h10m-5-5v10M80 31h30M80 41h20M80 51h24M96 70V63h22v7M11 35l-7-4m8-4-6-8m129 13 10-6',
'M22 30Q22 24 29 24H52L58 14H91L98 24H121Q128 24 128 31V75Q128 82 121 82H29Q22 82 22 75ZM49 53a26 26 0 1 0 52 0 26 26 0 1 0-52 0M56 53a19 19 0 1 0 38 0 19 19 0 1 0-38 0M65 49q1-5 7-7M22 39h29m48 0h29m-97-15v-6h13v6m63 7h10M115 16l1-10m9 12 7-8m1 14 11-3',
'M19 35l56 38 56-38v53H19zM19 88l38-27m74 27L93 61M19 35l17-11m95 11-17-11M36 45V9h78v36M50 22h48M50 31h32M75 58q-22-15-8-17 5 0 8 6 3-6 8-6 14 2-8 17M9 30l-5-6m133 6 6-8'
]
const go=p=>demo?'#/'+p:'/'+p
const link=(p,label,cl='')=>'<a href="'+go(p)+'" class="'+cl+'">'+label+'</a>'
const action=(id,label,cl='pill')=>'<button type="button" id="'+id+'" class="'+cl+'">'+label+'</button>'
const field=(k,label,v='',type='text',max=500)=>'<label>'+label+(type==='area'?'<textarea rows="4" maxlength="'+max+'" name="'+k+'">'+esc(v)+'</textarea>':'<input type="'+type+'" name="'+k+'" maxlength="'+max+'" value="'+esc(v)+'">')+'</label>'
const submit=label=>'<button class="pill">'+label+'</button>'
const tag=t=>'<div class="eyebrow">'+esc(t)+'</div>'
const head=(a,b,c='')=>tag(a)+'<h1>'+esc(b)+'</h1><p class="intro">'+esc(c)+'</p>'
function notify(text){clearTimeout(timer);$('#toast').textContent=text;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,4200)}
function popup(html,wide=false){const d=$('dialog');$('#modalError').textContent='';d.className=wide?'wide':'';$('#panel').innerHTML=html;d.showModal()}
function closeBox(){if($('dialog')?.open)$('dialog').close()}
$('#close').onclick=closeBox
const imgCache=new Map()
function cachedImage(slot){
 const key='slot:'+slot
 if(!imgCache.has(key))imgCache.set(key,api('image',{slot}).catch(e=>{imgCache.delete(key);throw e}))
 return imgCache.get(key)
}
async function cachedImages(slots){
 const out={}
 const missing=[]
 for(const s of slots){
  if(imgCache.has('slot:'+s)){
   try{out[s]=await imgCache.get('slot:'+s)}catch{missing.push(s)}
  }else missing.push(s)
 }
 if(missing.length){
  const batch=await api('images',{value:missing})
  for(const s of missing){
   const item=batch[s]||{src:'',original:true}
   imgCache.set('slot:'+s,Promise.resolve(item))
   out[s]=item
  }
 }
 return out
}
function cachedFrame(id){
 const key='frame:'+id
 if(!imgCache.has(key))imgCache.set(key,api('frame',{id}).catch(e=>{imgCache.delete(key);throw e}))
 return imgCache.get(key)
}
function clearImageCache(key){if(key)imgCache.delete(key);else imgCache.clear()}
const files=new Map()
function include(file){
 if(!files.has(file))files.set(file,new Promise((resolve,reject)=>{
  const node=document.createElement('script');node.src=file
  node.onload=resolve;node.onerror=()=>{files.delete(file);reject(Error('Could not load '+file+'. Please try again.'))}
  document.head.append(node)
 }))
 return files.get(file)
}
const readOps=new Set(['start','homeVersion','book','diary','entryMedia','voices','classVoices','image','images','frame','albums','directory','friends','messages','chatList','thread','chatMedia','myVoice','recess','wall','session','devices','access','inbox','export','fullBackup','auditLog','portraitQueue','portraitCheck','voiceQueue'])
async function api(op,data={}){
 if(demo)return tour(op,data)
 const maxTries=readOps.has(op)?2:1
 let lastErr
 for(let attempt=0;attempt<maxTries;attempt++){
  const ctrl=new AbortController()
  const tid=setTimeout(()=>ctrl.abort(),15000)
  let r
  try{
   r=await fetch('/api/vault',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...data,viewer:user?.id}),signal:ctrl.signal})
  }catch(e){
   clearTimeout(tid)
   lastErr=Error(e?.name==='AbortError'?'Request timed out. Check your connection and try again.':'Connection lost. Check your internet and try again.')
   if(attempt+1<maxTries){await new Promise(res=>setTimeout(res,600));continue}
   throw lastErr
  }
  if(r.status>=500&&attempt+1<maxTries){clearTimeout(tid);await new Promise(res=>setTimeout(res,600));continue}
  const body=await r.json().catch(()=>({error:ctrl.signal.aborted?'Download timed out. Check your connection before retrying.':'Could not read the server response. Reload the page.'}))
  clearTimeout(tid)
  if(r.status===401){
   closeBox();root.replaceChildren();all('audio').forEach(a=>a.pause())
   cleanDrafts()
   const msg=body.error||'Please sign in again.'
   notify(msg)
   const dest=route&&route!=='login'?route+(location.search||''):''
   setTimeout(()=>location.replace(dest?'/login?next='+encodeURIComponent(dest):'/login'),1400)
   throw Error(msg)
  }
  if(!r.ok||body.error){
   const err=Error((body.error||'Please try again.')+(r.status>=500?' · Ref '+(r.headers.get('X-Request-ID')||'').slice(0,8):''))
   if(body.retryAfter)err.retryAfter=body.retryAfter
   throw err
  }
  if(['login','logout','forget','passwordChange'].includes(op)){
   cleanDrafts();clearImageCache()
   try{localStorage.setItem('bell-access-event',crypto.randomUUID())}catch{}
  }
  return body
 }
 throw lastErr||Error('Please try again.')
}
function fail(e){const msg=e?.message||'Please reconnect and try again.';if($('dialog').open)$('#modalError').textContent=msg;else notify(msg)}
window.addEventListener('unhandledrejection',e=>{fail(e.reason)})
function form(selector,fn){
 const f=$(selector)
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button:not([type=button])');if(b.disabled)return;b.disabled=true
 try{await fn(Object.fromEntries(new FormData(f)),f)}catch(e){fail(e)}finally{b.disabled=false}}
}
function togglePrivacy(force){
 const on=force!==undefined?!!force:!document.body.classList.contains('privacyBlur')
 document.body.classList.toggle('privacyBlur',on)
 let mask=$('#screenCover')
 if(!mask){
  mask=document.createElement('dialog');mask.id='screenCover'
  mask.innerHTML='<h2>Screen hidden</h2><p>Sign out before leaving a shared device.</p>'+action('showAgain','Show yearbook')
  document.body.append(mask)
  $('#showAgain').onclick=()=>togglePrivacy(false)
  mask.oncancel=e=>{e.preventDefault();togglePrivacy(false)}
 }
 if(on){
  all('audio').forEach(a=>a.pause())
  document.dispatchEvent(new Event('screenCovered'))
  if(!mask.open)mask.showModal()
 }else if(mask.open)mask.close()
 const btn=$('#privacyToggle')
 if(btn){btn.setAttribute('aria-pressed',String(on));btn.title=on?'Privacy shield on (Alt+L)':'Cover screen (Alt+L)'}
 try{sessionStorage.setItem('bellPrivacyBlur',on?'1':'')}catch{}
 if(force===undefined)notify(on?'Screen covered (Alt+L to toggle)':'Screen visible')
}
async function logout(){await api('logout');try{sessionStorage.removeItem('bellPrivacyBlur')}catch{};if(demo)location.hash='#/';else location.replace('/')}
const admin=()=>user?.id==='admin'
const tabs={'':'Home',batch:'Our Class',teachers:'Teachers',memories:'Memories',voices:'Voices',contact:'Contact'}
function header(){
 const shield=user?action('privacyToggle',icon('shield'),'round plain privacyBtn'):''
 return '<header><a class="brand" href="'+go('')+'"><img src="awes.jpg" alt="AWES" width="48" height="53"><div><strong>APS Lucknow</strong><small>L.B.S. Marg</small></div></a><nav>'+Object.entries(tabs).map(([p,l])=>link(p,l,route===p?'active':'')).join('')+'</nav><div class="row">'+shield+link(admin()?'admin':user?'desk':'login',icon(user?'user':'login')+(admin()?'Admin':user?'My desk':'Sign in'),'pill')+action('menu',icon('menu'),'menu')+'</div></header>'
}
function mobileDock(){
 const meRoute=admin()?'admin':user?'desk':'login'
 const meLabel=admin()?'Admin':user?'My desk':'Sign in'
 const items=[['','Home','house'],['batch','Class','user'],user&&!admin()?['diary','Diary','book']:['teachers','Teachers','book'],user&&!admin()?['inbox','Inbox','mail']:['memories','Memories','photo'],[meRoute,meLabel,user?'grid':'login']]
 return '<nav class="mobileDock" aria-label="Quick navigation">'+items.map(([p,l,ic])=>link(p,icon(ic)+'<span>'+l+'</span>',route===p?'active':'')).join('')+'</nav>'
}
function shell(content,home=false){
 document.body.dataset.view=route||'home'
 document.title=(tabs[route]||({login:'Sign in',diary:'School diary',desk:'My desk',inbox:'Messages',quiz:'Exercises',recess:'Lunch break',farewell:'Closing credits',thoughts:'Class thoughts',wall:'Sign my shirt',admin:'Committee'})[route]||'Yearbook')+' · Last Bell · Class 10 I'
 root.innerHTML=header()+(home?content:'<main class="page">'+content+'</main>')+'<footer><span>Made at 2 AM with chai &amp; exam panic · Class 10 I</span><div class="row">'+link('diary','School diary')+link('contact','Farewell desk')+(user?action('exit','Sign out','link'):link('admin','Admin'))+'</div></footer>'+mobileDock()
 $('#menu').setAttribute('aria-label','Menu')
 $('#menu').setAttribute('aria-expanded','false')
 $('nav').id='siteNav';$('#menu').setAttribute('aria-controls','siteNav')
 $('nav a.active')?.setAttribute('aria-current','page')
 $('.mobileDock a.active')?.setAttribute('aria-current','page')
 $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
 if($('#exit'))$('#exit').onclick=logout
 if($('#privacyToggle')){
  const btn=$('#privacyToggle')
  btn.setAttribute('aria-label','Toggle screen cover')
  btn.onclick=()=>togglePrivacy()
  try{if(sessionStorage.getItem('bellPrivacyBlur')==='1')togglePrivacy(true);else btn.setAttribute('aria-pressed','false')}catch{}
 }
 const banner={batch:[1,'Class register'],diary:[2,'School diary'],voices:[5,'Student writing'],contact:[2,'Farewell committee'],thoughts:[3,'Class thoughts'],quiz:[5,'Exercise book']}[route]
 if(banner&&!$('#gate')){
  const node=$('.register')||$('.voices')||$('.sheet')||$('main.page')
  node?.insertAdjacentHTML('afterbegin','<figure class="pagePhoto"><img src="'+banner[0]+'.jpg" alt="" loading="eager"><figcaption>APS Lucknow &nbsp; / &nbsp; '+banner[1]+' &nbsp; / &nbsp; 2026–27</figcaption></figure>')
 }
}
function music(){
 const a=$('audio'),b=$('#music')
 const show=()=>{
  const label=a.paused?'Play AWES song':'Pause AWES song'
  b.innerHTML='<span class="round">'+icon(a.paused?'play':'pause')+'</span><span>'+label+'</span>'
  b.setAttribute('aria-label',label)
 }
 b.onclick=async()=>{if(!a.paused)return a.pause()
  try{if(!a.getAttribute('src'))a.src='awes.mp3';await a.play()}catch{notify('Audio could not load. Check that awes.mp3 was uploaded.')}
 }
 a.onplay=a.onpause=a.onended=show;show()
}
let homeRevision='',homeTimer
const defaultSlides=['0.jpg','ride1.jpg','ride2.jpg'].map((src,i)=>({src,caption:['APS Lucknow campus','Everyone in the frame','The other side of the ride'][i],slot:i+10}))
async function home(state={}){
 const cards=[['batch','Our Class'],['teachers','Our Teachers'],['memories','Memories'],['desk','Letters']]
 shell('<main><section class="hero"><img fetchpriority="high" id="campus" src="cover.webp" alt="Army Public School, Lucknow"><div>'+tag(cover.tag||'Batch of 2026–27')+'<h1>'+esc(cover.title||'Class 10 I')+'<em>Yearbook</em></h1><p>'+esc(cover.intro||'Army Public School, L.B.S. Marg, Lucknow')+'</p><div class="row">'+link(user?'batch':'login?next=batch','Open yearbook '+icon('arrow'),'pill')+action('music','','music')+'</div></div><div id="contactSheet" hidden></div><div class="slide" hidden><span><strong id="num">01</strong><b> / 03</b></span><button type="button" class="round" aria-label="Previous photo" id="prev">'+icon('back')+'</button><button type="button" class="round" aria-label="Next photo" id="next">'+icon('arrow')+'</button></div></section><section class="chapter"><div class="bar"><div>'+tag('Contents')+'<h2>Inside the yearbook</h2></div></div><div class="tiles">'+cards.map(([p,l],i)=>link(p,'<div class="plate"><img loading="lazy" alt="" src="thumb'+[1,5,4,2][i]+'.webp"></div><div class="bar">'+tag('Chapter 0'+(i+1))+'<span class="round">'+icon('up')+'</span></div><svg class="art" viewBox="0 0 150 100"><path d="'+art[i]+'"/></svg><h3>'+l+'</h3>','tile')).join('')+'</div></section><section class="end">'+tag('Second floor · Last room by the stairs')+'<h2>“Sir, aaj games le chalo na?”</h2>44 students. Two electives. One unanimous request.<div class="pen">Once an APSian, always an APSian.</div></section></main>',true)
 music()
 const hero=$('.hero'), img=$('#campus')
 const slides=state.slides||defaultSlides
 homeRevision=state.pref?.revision||''
 if((state.version||0)<9)notify('Showing original photos. Check the V9 Worker deployment.')
 const strip=$('#contactSheet')
 strip.innerHTML=slides.map((photo,j)=>'<button type="button" aria-label="'+esc(photo.caption)+'"><img loading="lazy" decoding="async" src="'+esc(['0.jpg','ride1.jpg','ride2.jpg'].includes(photo.src)?'thumb'+photo.src.replace('.jpg','.webp'):photo.src)+'" alt=""></button>').join('')
 strip.hidden=$('.slide').hidden=slides.length===1
 let pos=0
 hero.insertAdjacentHTML('beforeend',action('fullPhoto','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>','round'))
 const full=$('#fullPhoto')
 full.setAttribute('aria-label','Open full photo')
 full.onclick=()=>photoReader(slides,pos,show)
 hero.onkeydown=e=>{if(e.key==='ArrowRight')show(pos+1);if(e.key==='ArrowLeft')show(pos-1)}
 function show(n){
  pos=(n+slides.length)%slides.length
  const slide=slides[pos];full.title='View '+slide.caption
  img.src=slide.src==='0.jpg'?'cover.webp':slide.src;img.alt=slide.caption
  hero.classList.toggle('ride',pos!==0)
  $('#num').textContent='0'+(pos+1);$('.slide b').textContent=' / 0'+slides.length
  all('#contactSheet button').forEach((b,j)=>b.setAttribute('aria-pressed',pos===j))
  const thumb=strip.children[pos]
  if(thumb&&strip.scrollWidth>strip.clientWidth)strip.scrollLeft=thumb.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.35},{opacity:1}],{duration:360})
 }
 all('#contactSheet button').forEach((b,j)=>b.onclick=()=>show(j))
 $('#next').onclick=()=>show(pos+1);$('#prev').onclick=()=>show(pos-1)
 let point
 hero.ontouchstart=e=>point=e.touches[0]
 hero.ontouchend=e=>{if(!point)return;const last=e.changedTouches[0],dx=last.clientX-point.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(last.clientY-point.clientY))show(pos+(dx<0?1:-1));point=null}
 const wanted=Number(params.get('slide'))||state.pref?.featured
 const initial=Math.max(0,slides.findIndex(x=>x.slot===wanted))
 show(initial);decorateHome()
 img.onerror=()=>{img.onerror=null;img.src='0.jpg';notify('Photo unavailable. Showing campus instead.')}
 clearInterval(homeTimer)
 homeTimer=setInterval(()=>refreshHome(false),7000)
 cleanup.push(()=>clearInterval(homeTimer))
}
function getRoute(){
 const [p,q]=demo?location.hash.slice(2).split('?'):[location.pathname.slice(1),location.search]
 route=(p||'').replace(/\.html$/,'').replace(/^index$/,'')
 params=new URLSearchParams(q)
}
async function start(){
 root.onclick=null;stopLegacy();getRoute();closeBox();window.scrollTo(0,0)
 if(location.protocol==='file:'&&!demo){root.innerHTML='<main class="page">'+head('Last Bell','Open the preview file','Use Last-Bell-Final-Preview.html for the offline tour. This folder runs with Cloudflare Workers.')+'</main>';return}
 if(ticket)route='login'
 try{
 const editor=route==='admin'&&params.get('tab')==='home'
 const state=await api('start',{page:route,value:!route?'home':editor?'editor':route==='admin'?'admin':['login','diary','voices'].includes(route)?null:'member'})
 ;({user,cover}=state)
 if(!route)return await home(state)
 if(route==='diary')return await diary()
 if(route==='voices')return await readVoices()
 if(route==='login'||!user)return login()
 if(route==='recess'&&!isStudent())return shell(head('Class 10 I','Page unavailable')+link('desk','My Desk','pill'))
 if(route==='admin'&&(state.version||0)<9)throw Error('Update worker.js and public/ together before editing. This site needs Last Bell V9.')
 if(route==='admin'&&!admin())return shell(head('Restricted','Committee access only','Sign out before switching accounts.')+link('desk','Return to my desk','pill'))
 if(editor&&state.slides&&admin()){copy={notice:state.notice};return await studio(state)}
 book=state.book||await api('book');book.resetAt=state.resetAt;copy=book.copy;students=book.members.filter(p=>p.id.startsWith('stu_'));teachers=book.members.filter(p=>p.id.startsWith('t_'))
 await ({inbox:()=>chatRoom(),recess:()=>recess(),quiz:()=>quiz(),admin:()=>studio(),batch:()=>batch(),teachers:()=>faculty(),memories:()=>memories(),desk:()=>desk(),contact:()=>contact(),wall:()=>wall(),thoughts:()=>thoughts(),photos:()=>memories(),fun:()=>wall(),farewell:()=>finalBell(),story:()=>memories()}[route]||home)()
 }catch(e){shell(head('Connection','We couldn’t open this page.',e.message)+action('retry','Try again'));$('#retry').onclick=start}
}
let syncing=false
async function refreshHome(force){
 if(demo||route||document.hidden||syncing||!$('.hero')||$('dialog').open)return
 syncing=true
 try{
  if(!force&&(await api('homeVersion')).revision===homeRevision)return
  const state=await api('start',{value:'home'})
  if(route||!state.slides||$('dialog').open)return
  const y=scrollY
  stopLegacy();user=state.user;cover=state.cover
  await home(state);scrollTo(0,y)
 }catch(e){if(force)fail(e)}finally{syncing=false}
}
window.addEventListener('storage',e=>{if(e.key==='bell-home-update')refreshHome(true)})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshHome(false)})
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='l'&&user){e.preventDefault();togglePrivacy()}})
if(demo)window.onhashchange=start
else {
 window.addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#k=')){
   ticket=location.hash.slice(3)
   history.replaceState(null,'',location.pathname+location.search)
   start()
  }
 })
 window.addEventListener('storage',e=>{
  if(e.key==='bell-access-event'&&user){
   cleanDrafts();clearImageCache()
   root.replaceChildren()
   closeBox()
   location.replace('/')
  }
 })
 window.addEventListener('focus',()=>{
  const now=Date.now()
  if(user&&route&&!ticket&&route!=='login'&&now-lastFocusCheck>15000){
   lastFocusCheck=now
   api('session').catch(fail)
  }
 })
}
window.onpageshow=e=>{
 if(e.persisted&&user&&route&&!ticket&&route!=='login')api('session').catch(fail)
}

function photoReader(photos,position,onChange){
 const dialog=$('dialog')
 popup('<div class="viewer"><img alt=""><div><button type="button" class="round" id="photoPrev" aria-label="Previous photograph">'+icon('back')+'</button><div aria-live="polite"><small></small><strong></strong></div><button type="button" class="round" id="photoNext" aria-label="Next photograph">'+icon('arrow')+'</button></div></div>',true)
 const viewer=$('.viewer'),prev=$('#photoPrev'),next=$('#photoNext')
 prev.disabled=next.disabled=photos.length<2
 const render=step=>{
  position=(position+photos.length+step)%photos.length
  const img=viewer.querySelector('img'), item=photos[position]
  img.src=item.src;img.alt=item.caption
  viewer.querySelector('strong').textContent=item.caption
  viewer.querySelector('small').textContent=String(position+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0')
  if(step)onChange(position)
 }
 prev.onclick=()=>render(-1);next.onclick=()=>render(1)
 const key=e=>{if(e.key==='ArrowRight')render(1);else if(e.key==='ArrowLeft')render(-1)}
 dialog.addEventListener('keydown',key)
 dialog.addEventListener('close',()=>{dialog.removeEventListener('keydown',key);if(!route)refreshHome(false)},{once:true})
 let point
 viewer.ontouchstart=e=>point=e.touches.length===1?e.touches[0]:null
 viewer.ontouchend=e=>{
  if(!point)return
  const dx=e.changedTouches[0].clientX-point.clientX,dy=e.changedTouches[0].clientY-point.clientY
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy))render(dx>0?-1:1)
  point=null
 }
 render(0)
}

function cleanDrafts(){
 try{for(const k of Object.keys(sessionStorage))if(/^bell_draft_(profile|chat|diary)_/.test(k))sessionStorage.removeItem(k)}catch{}
}
function migrateDraft(key){
 try{
  const saved=localStorage.getItem(key)
  if(saved!==null){
   if(sessionStorage.getItem(key)===null)sessionStorage.setItem(key,saved)
   localStorage.removeItem(key)
  }
 }catch{}
}
