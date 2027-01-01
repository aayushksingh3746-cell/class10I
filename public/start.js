$('dialog').addEventListener('close',()=>{if($('dialog').open)return;$('#panel').innerHTML='';$('#modalError').textContent=''})
function dismissMenu(){
 const menu=$('#menu')
 if(menu){menu.setAttribute('aria-expanded','false');$('nav').classList.remove('open')}
}
document.addEventListener('click',e=>{if(!e.target.closest('header'))dismissMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav.open')){dismissMenu();$('#menu').focus()}})
start()
function installActivation(el,data){
 const area=document.createElement('details')
 area.className='card'
 area.innerHTML='<summary>Activate printed cards</summary><p>Choose Activate.json from your private pack. Check the list before continuing. Replaced QR codes stop working immediately.</p><input type="file" accept=".json" id="pack"><div id="checkPack" role="status"></div>'
 el.prepend(area)
 $('#pack').onchange=async e=>{
  const panel=$('#checkPack')
  panel.replaceChildren()
  try{
   const pack=JSON.parse(await e.target.files[0].text())
   if(pack.origin!==location.origin)throw Error('Open Admin on the exact website printed on the cards.')
   const normal=n=>n.toLowerCase().replace(/[^a-z]/g,'').replace(/(maam|sir)$/,'')
   const ok=[],skip=[]
   for(const row of pack.rows){
    const a=data.find(p=>p.id===row.id)
    if(!a||a.claimed||normal(nameOf(row.id))!==normal(row.name))skip.push(row.id)
    else ok.push(row)
   }
   panel.innerHTML='<p>'+ok.length+' matching accounts. Personal passwords are preserved. Skipped IDs · '+esc(skip.join(', ')||'None')+'</p>'+ok.map(r=>'<label class="row"><input type="checkbox" checked value="'+esc(r.id)+'">'+esc(r.id+' · '+r.name)+'</label>').join('')+action('activate','Activate selected cards')
   $('#activate').onclick=async e=>{
    const rows=ok.filter(r=>Array.from(panel.querySelectorAll('input:checked')).some(x=>x.value===r.id))
    if(!rows.length||!confirm('Replace passes for '+rows.length+' members? Their old cards and sessions will stop working.'))return
    e.target.disabled=true
    try{
     const result=await api('activate',{value:rows})
     const skipped=skip.concat(rows.filter(r=>!result.ids.includes(r.id)).map(r=>r.id))
     await passes(el)
     popup(tag('Card activation')+'<h3>'+result.ids.length+' activated</h3><p>Hand out only these newly activated cards. Keep any skipped cards aside.</p><p>'+esc(result.ids.join(', ')||'No new cards')+'</p><b>Skipped or already processed</b><p>'+esc(skipped.join(', ')||'None')+'</p>')
    }catch(err){fail(err);e.target.disabled=false}
   }
  }catch(err){panel.textContent=err.message}
 }
}
async function voiceEditor(){
 const host=document.createElement('details')
 host.id='myVoice'
 $('.secureDesk').after(host)
 host.innerHTML='<summary>Voices of 10 I</summary><p role="status">Opening your thought…</p>'
 host.open=location.hash==='#myVoice'
 async function loadEditor(){
  const v=await api('myVoice')
  if(!host.isConnected)return
  host.innerHTML='<summary>Voices of 10 I · '+({private:'Private draft',pending:'Awaiting review',live:'Public',class:'Class only'}[v.state]||'Write a thought')+'</summary><form class="form socialComposer" id="compose"><label>Your thought<textarea required rows="3" name="body" maxlength="1200" placeholder="What will you miss about the last corner by the stairs?">'+esc(v.body)+'</textarea></label><small class="socialCount" aria-live="off"></small><div class="socialPair"><label>Share with<select name="state"><option value="class">Our class</option><option value="private">Only me</option><option value="pending">Public after review</option></select></label><label>Sign with<select name="credit"><option value="first">First name</option><option value="full">Full name</option></select></label></div><small class="scopeNote"></small><label hidden id="permission" class="socialConsent"><input type="checkbox" name="consent"><span>I have permission to share this thought and my chosen name on the public website.</span></label>'+(v.ref?'<small>Saving replaces your previous thought'+(v.state==='live'?' and takes the current public version down':'')+'.</small>':'')+'<div class="socialActions">'+submit('Post to class')+(v.ref?action('withdraw','Remove thought','link'):'')+'</div></form>'
  const f=host.querySelector('#compose'), {body,state,credit,consent}=f.elements
  credit.value=v.byline===user.name?'full':'first'
  state.value=v.state==='live'?'pending':v.state||'class'
  function changeAudience(){
   const pending=state.value==='pending'
   f.querySelector('#permission').hidden=!pending
   consent.required=pending
   consent.checked=false
   credit.disabled=state.value==='private'
   f.querySelector('.scopeNote').textContent={class:'Goes straight to Class thoughts. Only signed-in members can read it.',private:'Save a draft here in My Desk.',pending:'The committee reviews public posts. Keep personal details out.'}[state.value]
   f.querySelector('.pill').textContent={class:v.state==='class'?'Update thought':'Post to class',private:'Save draft',pending:'Send for review'}[state.value]
  }
  state.onchange=credit.onchange=changeAudience
  changeAudience()
  body.oninput=()=>{f.querySelector('.socialCount').textContent=body.value.length+' / 1200';consent.checked=false}
  body.oninput()
  form('#compose',async d=>{
   if(!d.body.trim())throw Error('Write a thought first.')
   await api('writeVoice',{value:{...d,credit:credit.value,consent:!!d.consent}})
   await loadEditor()
   host.open=false
   notify({class:'Posted to Class thoughts',pending:'Sent for review',private:'Draft saved'}[d.state])
  })
  if(v.ref)host.querySelector('#withdraw').onclick=async()=>{
   if(!confirm('Remove your thought from the yearbook?'))return
   await api('writeVoice',{value:null})
   await loadEditor()
   host.open=false
   notify('Thought removed')
  }
 }
 try{await loadEditor()}catch(e){
  host.innerHTML='<summary>Voices of 10 I</summary><p>Could not load your thought.</p>'+action('retryThought','Try loading again','link')
  host.querySelector('#retryThought').onclick=()=>loadEditor().catch(fail)
  throw e
 }
 if(host.open)host.scrollIntoView({block:'start'})
}
async function reviewVoices(el){
 const rows=await api('voiceQueue')
 el.innerHTML='<p>Verify permission for the words and credit before publishing. Check for names, contact information and private details.</p>'+rows.map((v,i)=>'<article class="card">'+tag(v.state+' · submitted by '+nameOf(v.owner))+'<h3>'+esc(v.byline)+'</h3><p class="written">'+esc(v.body)+'</p><div class="row">'+(v.state==='pending'?action('yes'+i,'Publish'):'')+action('no'+i,'Return to private','link')+'</div></article>').join('')+(rows.length?'':'No submissions to review.')
 rows.forEach((v,i)=>{for(const a of ['yes','no']){
  const b=$('#'+a+i)
  if(b)b.onclick=async()=>{if(a==='yes'&&!confirm('Permission verified? Anyone will be able to read this.'))return;await api('reviewVoice',{id:v.ref,value:a==='yes'});await reviewVoices(el)}
 }})
}
async function readVoices(){
 const rows=await api('voices')
 shell('<div class="voices">'+tag('The student edition   /   2026–27')+'<h1>Voices of <i>10 I</i></h1><div class="bar"><p>Second floor, last corner. In our own words.</p>'+(!user||user.id.startsWith('stu_')?link(user?'desk#myVoice':'login?next=desk','Write a thought ↗','link'):'')+'</div><section id="voicePage" aria-live="polite"></section><div id="archive"></div></div>')
 if(!rows.length){$('#voicePage').innerHTML='<h2>The first page is open.</h2><p>Which ordinary day would you go back to? Sign in and open Voices in My Desk to leave the first memory.</p>';return}
 let i=rows.findIndex(v=>v.ref===params.get('post'))
 if(i<0)i=Math.floor(Date.now()/86400000)%rows.length
 function show(n){
  i=(n+rows.length)%rows.length
  const v=rows[i],url=location.origin+'/voices?post='+v.ref;history.replaceState(null,'','/voices?post='+v.ref)
  $('#voicePage').innerHTML=tag('No. '+String(i+1).padStart(2,'0')+'   /   '+rows.length)+'<blockquote class="written">'+esc(v.body)+'</blockquote><strong>— '+esc(v.byline)+'</strong><div class="row">'+(rows.length>1?action('older','← Previous','link')+action('shuffle','Surprise me','link')+action('newer','Next →','link'):'')+action('shareVoice','Share','link')+action('saveVoice','Save quote','link')+action('expand','Read full screen','link')+'</div>'
  if(rows.length>1){$('#older').onclick=()=>show(i-1);$('#newer').onclick=()=>show(i+1);$('#shuffle').onclick=()=>show(i+1+Math.floor(Math.random()*(rows.length-1)))}
  $('#shareVoice').onclick=async()=>{if(navigator.share){try{await navigator.share({url})}catch{}}else{await navigator.clipboard.writeText(url);notify('Link copied')}}
  $('#expand').onclick=()=>popup('<article class="voices"><blockquote class="written">'+esc(v.body)+'</blockquote>— '+esc(v.byline)+'</article>',true)
  $('#saveVoice').onclick=async()=>{
   await document.fonts.ready
   const c=document.createElement('canvas'),g=c.getContext('2d'),lines=[]
   c.width=1080;g.font='48px Book'
   for(const para of v.body.split('\n')){
    let line=''
    for(const word of para.split(' ')){
     const test=line?line+' '+word:word
     if(g.measureText(test).width<=910){line=test;continue}
     if(line){lines.push(line);line=''}
     if(g.measureText(word).width<=910){line=word;continue}
     for(const ch of word){if(g.measureText(line+ch).width>910){lines.push(line);line=''}line+=ch}
    }
    lines.push(line)
   }
   c.height=380+lines.length*60
   g.fillStyle='#faf8f1';g.fillRect(0,0,c.width,c.height);g.fillStyle='#882622';g.font='26px DM';g.fillText('VOICES OF 10 I    /    APS LUCKNOW    /    2026–27',80,94);g.fillStyle='#17342f';g.font='48px Book';lines.forEach((l,k)=>g.fillText(l,80,210+60*k));g.font='32px DM';g.fillText('— '+v.byline,80,c.height-88)
   const a=document.createElement('a');a.download='Voices-of-10-I.png';a.href=c.toDataURL();a.click()
  }
 }
 show(i)
 $('#archive').innerHTML='<h2>All thoughts</h2><input type="search" placeholder="Search by credit or words" aria-label="Find a thought"><div></div>'
 const search=$('#archive input')
 let st
 const renderArchive=()=>{
  const q=search.value.toLowerCase()
  $('#archive div').innerHTML=rows.map((v,k)=>(v.byline+' '+v.body).toLowerCase().includes(q)?'<button type="button" class="bar" data-index="'+k+'"><span>'+esc(v.body.slice(0,80))+'</span><b>'+esc(v.byline)+'</b></button>':'').join('')||'No matching thoughts.'
  all('[data-index]').forEach(b=>b.onclick=()=>{show(+b.dataset.index);$('#voicePage').scrollIntoView()})
 }
 search.oninput=()=>{clearTimeout(st);st=setTimeout(renderArchive,120)}
 renderArchive()
}
async function diary(tools){
 const mine=!!user&&params.get('mine')==='1'&&!tools
 const PAGE=20
 const page1=await api('diary',{value:{mine,paged:true,limit:PAGE,offset:0}})
 const allRows=Array.isArray(page1)?page1:(page1.items||[])
 let hasMore=Array.isArray(page1)?false:!!page1.hasMore
 let cursor=page1.cursor
 let nextOffset=Array.isArray(page1)?allRows.length:(page1.nextOffset||allRows.length)
 let totalCount=Array.isArray(page1)?allRows.length:(page1.total||allRows.length)
 if(!tools)shell('<div class="voices">'+tag('Army Public School · L.B.S. Marg, Lucknow')+'<h1>School <i>diary</i></h1><p>Second floor. Turn at the stairs. Keep walking till you hear someone asking for games.</p><div id="journal"></div><section class="lexicon"><h2>The 10 I dictionary</h2>'+[['Agli baar','A unit of time used by Himanshu Sir. Somewhere between the next period and the next academic year.'],['Daal chawal','The meal Ritesh Sir suspects comes immediately before an unplanned study break.'],['Mind map','The destination of every decent SST chapter. Paani ki bottle neeche, please.'],['PYQ','A message from Naveen Sir that usually arrives with more messages from Naveen Sir.']].map(([w,d])=>'<div><h3>'+w+'</h3><p>'+d+'</p></div>').join('')+'</section></div>')
 const el=tools||$('#journal')
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
 const composer='<details class="card" id="newMemory"><summary>Share a story, photo or voice note</summary><form class="form socialComposer" id="entryForm"><label>Your memory<textarea rows="3" maxlength="900" name="body" placeholder="Bhai, yaad hai…"></textarea></label><small id="diaryDraftHint"></small><div class="socialActions"><label class="attachLabel"><span>＋ Photo or audio</span><input type="file" name="clip" accept="image/jpeg,image/png,image/webp,audio/webm,audio/mpeg,audio/mp4,audio/ogg,audio/wav,.m4a,.mp3"></label><div id="recording"></div></div><div id="attachmentPreview" hidden></div><small id="clipHint">One photo or audio clip per memory. Audio up to 300 KB. Photo location/EXIF metadata is stripped automatically.</small><div class="socialPair"><label>Memory date<input type="date" required name="day" value="'+today+'"></label><label>Share with<select name="audience"><option value="class">Our class</option><option value="public">Public after review</option></select></label></div><label>Title (optional)<input type="text" name="title" maxlength="90" placeholder="We’ll use the first line"></label><small class="scopeNote"></small><label class="socialConsent"><input required type="checkbox" name="permission"><span>I have permission from everyone included to share with this audience.</span></label>'+submit('Post to class')+'</form></details>'
 el.innerHTML=(user?composer:link('login?next=diary','Sign in to contribute','link'))+'<div class="entries" id="diaryEntries"></div><div class="diaryPager" id="diaryPager"></div>'
 if(user&&!tools)el.insertAdjacentHTML('afterbegin','<div class="row issue9">'+link('diary','All entries',mine?'link':'pill')+link('diary?mine=1','My contributions',mine?'pill':'link')+'</div>')
 let dispose=()=>{}
 function renderEntries(){
  const items=allRows.filter(r=>tools||r.live||r.mine)
  const listEl=$('#diaryEntries')
  listEl.innerHTML=items.map((r,i)=>'<article class="storyEntry">'+tag(r.day+' · '+(r.audience==='class'?'Our class':'Public')+(r.live?'':' · In review'))+'<h3>'+esc(r.title)+'</h3>'+(r.body===r.title?'':'<p class="written">'+esc(r.body)+'</p>')+(r.byline&&r.audience==='class'?'<b>— '+esc(r.byline)+'</b>':'')+'<div class="row">'+(r.kind==='text'?'':action('media'+i,r.kind==='audio'?'▷ Listen to voice note':'View photo','pill plain'))+(user&&!tools&&!r.mine?action('flag'+i,'Report or hide','link'):'')+(tools?action('publish'+i,r.live?'Unpublish':'Approve for '+r.audience,'pill'):'')+(tools||r.mine?action('edit'+i,'Edit','link'):'')+(tools||r.mine?action('delete'+i,'Remove','link'):'')+'</div></article>').join('')+(items.length?'':'<p>When did we play UNO with Shonali Ma’am? Leave the first entry.</p>')
  items.forEach((r,i)=>{
   const flag=$('#flag'+i)
   if(flag){
    const panel=flag.closest('article')
    const key='hide9/'+user.id+'/'+r.ref
    const hide=()=>{
     panel.innerHTML='<p>Hidden in this tab</p>'+action('undoHide'+i,'Show again','link')
     try{sessionStorage.setItem(key,'1')}catch{}
     $('#undoHide'+i).onclick=()=>{try{sessionStorage.removeItem(key)}catch{};renderEntries()}
    }
    try{if(sessionStorage.getItem(key)){hide();return}}catch{}
    flag.onclick=()=>{
     popup('<h3>Report or hide</h3><p>Hide this entry for this tab, or send its title and your name to the farewell committee. No private chats are included.</p>'+action('hideEntry','Hide in this tab','pill plain')+action('reportEntry','Report to committee'))
     $('#hideEntry').onclick=()=>{hide();closeBox()}
     $('#reportEntry').onclick=async e=>{
      e.target.disabled=true
      try{await api('message',{value:'Diary report · '+r.title+' · '+r.ref});hide();closeBox();notify('Sent to the committee.')}finally{e.target.disabled=false}
     }
    }
   }
   const m=$('#media'+i)
   if(m)m.onclick=async()=>{
    m.disabled=true
    try{
     const x=await api('entryMedia',{id:r.ref})
     if(!x.media)return notify('This attachment is no longer available.')
     if(r.kind==='photo')return popup('<h3>'+esc(r.title)+'</h3><img style="width:100%" alt="Diary photograph" src="'+esc(x.media)+'">')
     const audio=document.createElement('audio')
     audio.controls=true
     audio.src=x.media
     m.replaceWith(audio)
     audio.play().catch(()=>{})
    }finally{m.disabled=false}
   }
   if(tools)$('#publish'+i).onclick=async()=>{if(!r.live&&!confirm('Permission checked for '+r.audience+' sharing, including any attachment?'))return;await api('editEntry',{id:r.ref,value:r.live?'hide':'publish'});dispose();await diary(tools)}
   if(tools||r.mine)$('#edit'+i).onclick=()=>{
    popup(tag('Edit memory')+'<h3>Update diary entry</h3><form class="form" id="editEntryForm">'+field('day','Memory date',r.day,'date',10)+field('title','Title',r.title,'text',90)+field('body','Your memory',r.body,'area',900)+submit('Save changes')+'</form>')
    form('#editEntryForm',async d=>{
     if(!d.body.trim()||!d.title.trim())throw Error('Title and memory cannot be empty.')
     const changed=await api('updateEntry',{id:r.ref,value:{day:d.day,title:d.title.trim(),body:d.body.trim()}})
     r.ref=changed.ref;if(r.audience==='public')r.live=0
     r.day=d.day;r.title=d.title.trim();r.body=d.body.trim()
     closeBox();renderEntries();notify(r.audience==='public'?'Edited · Waiting for public review':'Memory updated')
    })
   }
   if(tools||r.mine)$('#delete'+i).onclick=async()=>{if(confirm('Permanently delete this memory?')){await api('editEntry',{id:r.ref,value:'delete'});dispose();await diary(tools)}}
  })
  const pager=$('#diaryPager')
  if(pager){
   pager.innerHTML=(items.length?'<small class="muted">Showing '+items.length+' of '+Math.max(totalCount,items.length)+' memories</small>':'')+(hasMore?action('loadMoreDiary','Load older memories','pill plain'):'')
   if($('#loadMoreDiary'))$('#loadMoreDiary').onclick=async e=>{
    const b=e.target;b.disabled=true;b.textContent='Loading…'
    try{
     const more=await api('diary',{value:{mine,cursor,paged:true,limit:PAGE,offset:nextOffset}})
     const seen=new Set(allRows.map(x=>x.ref))
     for(const row of (more.items||[]))if(!seen.has(row.ref))allRows.push(row)
     hasMore=!!more.hasMore
     cursor=more.cursor
     nextOffset=more.nextOffset||allRows.length
     if(more.total)totalCount=more.total
     renderEntries()
    }catch(err){fail(err);b.disabled=false;b.textContent='Load older memories'}
   }
  }
 }
 renderEntries()
 if(!user)return
 const f=$('#entryForm'),host=$('#newMemory'),box=$('#recording')
 const {clip,audience,permission,body,title,day}=f.elements
 const preview=$('#attachmentPreview'),post=f.querySelector('.pill')
 const journalNonce=crypto.randomUUID()
 const draftKey='bell_draft_diary_'+user.id
 migrateDraft(draftKey)
 try{
  const saved=JSON.parse(sessionStorage.getItem(draftKey)||'null')
  if(saved&&(saved.body||saved.title)){
   if(saved.body)body.value=saved.body
   if(saved.title)title.value=saved.title
   if(saved.day)day.value=saved.day
   if(saved.audience)audience.value=saved.audience
   $('#diaryDraftHint').textContent='Unsaved draft restored.'
  }
 }catch{}
 const saveDraft=()=>{
  try{
   if(body.value.trim()||title.value.trim())sessionStorage.setItem(draftKey,JSON.stringify({body:body.value,title:title.value,day:day.value,audience:audience.value}))
   else sessionStorage.removeItem(draftKey)
  }catch{}
 }
 f.addEventListener('input',saveDraft)
 const beforeUnload=e=>{if(f.isConnected&&(body.value.trim()||title.value.trim())){e.preventDefault();e.returnValue=''}}
 window.addEventListener('beforeunload',beforeUnload)
 function audienceChanged(){
  const local=audience.value==='class'
  f.querySelector('.scopeNote').textContent=local?'Shared immediately with signed-in members.':'The committee reviews this for everyone on the internet.'
  post.textContent=local?'Post to class':'Send for review'
  permission.checked=false
 }
 audience.onchange=()=>{audienceChanged();saveDraft()}
 audienceChanged()
 let attached=null,objectUrl='',mic,rec,tick,stopped=false,preparing=false
 function clearClip(){
  if(objectUrl)URL.revokeObjectURL(objectUrl)
  attached=null;objectUrl='';clip.value='';permission.checked=false
  preview.replaceChildren();preview.hidden=true
 }
 function showClip(file){
  clearClip()
  if(!file?.size)return
  const picture=file.type.startsWith('image/')
  if(!picture&&file.size>307200)return notify('Audio must be 300 KB or smaller.')
  attached=file;objectUrl=URL.createObjectURL(file)
  preview.hidden=false
  preview.innerHTML=(picture?'<img alt="Selected photo">':'<audio controls></audio>')+action('discard','Remove attachment','link')
  preview.firstElementChild.src=objectUrl
  $('#discard').onclick=clearClip
 }
 clip.onchange=()=>{if(clip.files.length)showClip(clip.files[0])}
 function stop(){
  clearInterval(tick)
  if(rec?.state==='recording')rec.stop()
  mic?.getTracks().forEach(t=>t.stop())
 }
 if(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia){
  box.innerHTML=action('record','Record voice','socialRecord')
  const btn=$('#record')
  function reset(){
   preparing=false
   post.disabled=btn.disabled=clip.disabled=false
   btn.textContent='Record voice';btn.classList.remove('active')
  }
  btn.onclick=async()=>{
   if(rec?.state==='recording'){btn.disabled=true;return stop()}
   btn.disabled=post.disabled=clip.disabled=preparing=true
   try{
    mic=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!btn.isConnected||document.hidden||document.body.classList.contains('privacyBlur')||stopped||!host.open){stop();return reset()}
    rec=new MediaRecorder(mic,{audioBitsPerSecond:48000})
    const parts=[]
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    rec.onerror=()=>{stop();reset();notify('Recording failed. Please try again.')}
    rec.onstop=()=>{
     if(!stopped&&btn.isConnected&&parts.length)showClip(new Blob(parts,{type:parts[0].type||rec.mimeType}))
     stop();reset()
    }
    rec.start()
    btn.disabled=false
    btn.classList.add('active')
    const begun=Date.now()
    btn.textContent='Stop · 0 / 20s'
    tick=setInterval(()=>{
     const elapsed=Math.floor((Date.now()-begun)/1000)
     if(elapsed>=20)return stop()
     btn.textContent='Stop · '+elapsed+' / 20s'
    },250)
   }catch{stop();reset();notify('Microphone unavailable. You can upload a recording instead.')}
  }
  host.ontoggle=()=>{if(!host.open)stop()}
 }
 const pause=()=>{if(document.hidden)stop()}
 document.addEventListener('screenCovered',stop)
 dispose=()=>{
  stopped=true;stop();clearClip();document.removeEventListener('screenCovered',stop)
  document.removeEventListener('visibilitychange',pause)
  window.removeEventListener('pagehide',stop)
  window.removeEventListener('beforeunload',beforeUnload)
 }
 document.addEventListener('visibilitychange',pause)
 window.addEventListener('pagehide',stop)
 cleanup.push(dispose)
 form('#entryForm',async d=>{
  if(preparing)throw Error('Finish your recording before posting.')
  const file=attached
  let media=''
  if(file?.size){
   if(file.type.startsWith('image/'))media=await jpeg(file)
   else{
    let type=(file.type||'').split(';')[0].toLowerCase().replace('audio/x-m4a','audio/mp4').replace('audio/x-wav','audio/wav').replace('audio/mp3','audio/mpeg')
    if(!type&&file.name){const ext=file.name.split('.').pop().toLowerCase();type={mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',ogg:'audio/ogg',wav:'audio/wav',webm:'audio/webm'}[ext]||''}
    if(!/^audio\/(webm|mp4|mpeg|ogg|wav)$/.test(type))throw Error('Use a short audio clip in MP3, MP4, OGG, WAV or WebM format.')
    media=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:'+type+';base64,'+reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Cannot open audio.'));reader.readAsDataURL(file)})
   }
  }
  const text=d.body.trim()||d.title.trim()||(file?(file.type.startsWith('image/')?'A photo from 10 I':'A voice note from 10 I'):'')
  if(!text){body.focus();throw Error('Write a memory or add a photo or voice note.')}
  const entryTitle=d.title.trim()||text.split('\n')[0].slice(0,65)
  if(!d.permission||!permission.checked||attached!==file||d.audience!==audience.value)throw Error('Confirm permission for this audience before posting.')
  await api('sendEntry',{value:{nonce:journalNonce,day:d.day,title:entryTitle,body:text,media,audience:d.audience,consent:true}})
  try{sessionStorage.removeItem(draftKey)}catch{}
  dispose()
  if(!tools&&params.has('compose')){params.delete('compose');history.replaceState(null,'',go('diary'))}
  await diary(tools);notify(d.audience==='class'?'Posted to the class diary':'Sent for public review')
 })
 if(!tools&&params.has('compose')){
  host.open=true
  host.scrollIntoView({block:'start'})
 }
}
async function friends(el,id,box){
 const entries=await api('friends',{id})
 const self=id===user.id
 const prev=entries.find(x=>x.writer===user.id)
 if(box)box.querySelector('summary').textContent='Stories & nicknames · '+entries.filter(x=>!x.live).length+' to review'
 el.innerHTML='<hr>'+tag('From the benches')+(self?'<p>Only you and the writer can see a suggestion until you approve it for the class. You can remove it later.</p>':'')+
 entries.map((r,i)=>'<article class="card">'+tag((r.live?'In class':'For review')+' · '+nameOf(r.writer))+(r.nick?'<h3>'+esc(r.nick)+'</h3>':'')+'<p class="written">'+esc(r.story)+'</p><div class="row">'+(self&&!r.live?action('ok'+i,'Show to class'):'')+(self||r.writer===user.id?action('remove'+i,'Remove','link'):'')+'</div></article>').join('')+
 (isStudent()&&!self?'<details><summary>'+(prev?'Edit your contribution':'Add a story or nickname')+'</summary><form class="form">'+field('nick','What do you call them?',prev?.nick,'text',40)+field('story','A day you remember together',prev?.story,'area',750)+'<small>Keep it kind. '+esc(nameOf(id))+' can share this with the class after review. Editing sends it back for review.</small>'+submit('Send to '+esc(nameOf(id)))+'</form></details>':'')
 el.querySelectorAll('article').forEach((article,i)=>{
  const r=entries[i]
  if(!r.live||!r.nick||!isStudent())return
  const button=document.createElement('button')
  button.type='button';button.className='pill plain vote'
  button.textContent=r.votes+' vote'+(r.votes===1?'':'s')+' · '+(self?'Use this nickname':r.voted?'Undo vote':'Vote')
  article.append(button)
  button.onclick=async()=>{
   if(self&&!confirm('Use “'+r.nick+'” on your class profile?'))return
   button.disabled=true
   try{
    await api(self?'nickChoose':'nickVote',{id,value:!self&&r.voted?null:r.ref})
    if(self){students.find(p=>p.id===id).profile.nick=r.nick;if($('#edit'))$('#edit').elements.nick.value=r.nick;button.textContent='Saved to your profile'}
    else await friends(el,id,box)
   }finally{button.disabled=false}
  }
 })
 const formEl=el.querySelector('form')
 if(formEl)formEl.onsubmit=async e=>{
  e.preventDefault()
  await api('suggest',{id,value:Object.fromEntries(new FormData(formEl))})
  await friends(el,id,box)
 }
 entries.forEach((r,i)=>['ok','remove'].forEach(k=>{
  const b=el.querySelector('#'+k+i)
  if(b)b.onclick=async()=>{
   if(k==='remove'&&!confirm('Delete this contribution?'))return
   await api('decide',{id,value:{ref:r.ref,approve:k==='ok'}})
   await friends(el,id,box)
  }
 }))
}
if('serviceWorker' in navigator&&!demo)navigator.serviceWorker.register('/sw.js').catch(()=>{})
async function photoQueue(tools){
 const area=document.createElement('section')
 area.className='card';tools.prepend(area)
 async function refresh(){
  const rows=await api('portraitQueue')
  if(!rows.length){area.hidden=true;return}
  area.hidden=false
  area.innerHTML='<h3>Previous photo requests · '+rows.length+'</h3><div class="row">'+rows.map(({owner})=>action('check'+owner,esc(nameOf(owner)),'pill plain')).join('')+'</div>'
  rows.forEach(({owner:id})=>$('#check'+id).onclick=async()=>{
   const x=await api('portraitCheck',{id})
   if(!x.src)return refresh()
   popup(tag('Class photo · '+id)+'<h3>'+esc(nameOf(id))+'</h3><img style="max-height:45vh;max-width:100%" src="'+esc(x.src)+'" alt="Pending portrait"><p>Confirm the person and permission to show this photo to the class.</p><div class="row">'+action('allowPic','Approve photo')+action('denyPic','Decline','link')+'</div>')
   for(const k of ['allowPic','denyPic'])$('#'+k).onclick=async()=>{
    await api('portraitReview',{id,value:{ref:x.ref,allow:k==='allowPic'}})
    clearImageCache('slot:'+(100+Number(id.slice(4))))
    closeBox();await refresh()
    if($('#pickStudent').value===id)await $('#pickStudent').onchange()
   }
  })
 }
 await refresh()
}
async function recess(){
 let data=await api('recess')
 shell('<section class="voices">'+tag('Class 10 I · Students only')+'<h1>Lunch <i>break.</i></h1><p>Choose your reply. Your classmates can see your name. Tap your choice again to remove it.</p><div id="breaks"></div>'+link('desk','← Back to my desk','link')+'</section>')
 function draw(){
  $('#breaks').innerHTML=data.games.map((g,i)=>'<article class="masti">'+tag('0'+(i+1)+' / '+g.label)+'<h2>'+esc(g.title)+'</h2><p>'+esc(g.story)+'</p><strong>'+esc(g.ask)+'</strong><div>'+g.options.map((opt,j)=>{
   const picks=data.picks.filter(r=>r.game===i&&r.pick===j)
   return '<button type="button" data-game="'+i+'" data-answer="'+j+'" aria-pressed="'+picks.some(r=>r.owner===user.id)+'"><b>'+esc(opt)+' · '+picks.length+'</b><small>'+picks.map(r=>esc(nameOf(r.owner))).join(', ')+'</small></button>'
  }).join('')+'</div></article>').join('')
  all('[data-game]').forEach(b=>b.onclick=async()=>{
   all('[data-game]').forEach(x=>x.disabled=true)
   try{
    data=await api('recessPick',{slot:+b.dataset.game,value:b.getAttribute('aria-pressed')==='true'?null:+b.dataset.answer})
    draw()
   }finally{all('[data-game]').forEach(x=>x.disabled=false)}
  })
 }
 draw()
}
function teacherBookButton(){
 $('.secureDesk').insertAdjacentHTML('afterend','<div class="breaklink">'+tag('From your students')+action('openBook','My memory book ↗','serif')+'<p>Read your class tributes and save a copy.</p></div>')
 $('#openBook').onclick=async()=>{
  const entries=(await api('messages',{id:user.id})).filter(m=>m.dest===user.id)
  const notes=entries.filter(m=>m.live)
  const i=teachers.findIndex(t=>t.id===user.id),ti=teacherSlotIndex(teachers[i])
  const html='<article class="memoryBook">'+tag('Army Public School · Lucknow / 2026–27')+'<h1>Dear '+esc(user.name)+',</h1><p class="pen">With love, from Class 10 I</p><section>'+tag('A line we’ll always remember')+'<h2>“'+esc(copy['quote'+ti]||lessons[ti][1])+'”</h2><p>'+esc(copy['remark'+ti]||rubrics[ti][3])+'</p></section>'+notes.map((n,j)=>'<section>'+tag('Letter '+String(j+1).padStart(2,'0'))+'<p class="written">'+esc(n.body)+'</p><b>— '+esc(nameOf(n.owner))+'</b></section>').join('')+'<p class="pen">Second floor, last corner. Beside the stairs.</p></article>'
  popup('<div class="row">'+action('keepBook','Print / Save PDF')+link('teachers?teacher='+i,'Class tributes ('+(entries.length-notes.length)+' older pending)','link')+'</div><small>Only published tributes appear in your book. Students can write from your Teachers page.</small>'+html,true)
  $('#keepBook').onclick=printKeepsake
 }
}
function printKeepsake(){
 const print=$('.memoryBook').cloneNode(true)
 print.id='memoryPrint';document.body.append(print)
 const clear=()=>print.remove()
 window.addEventListener('afterprint',clear,{once:true});$('dialog').addEventListener('close',clear,{once:true})
 window.print()
}
async function studentBook(){
 const id=user.id
 const [photo,stories]=await Promise.all([cachedImage(100+Number(id.slice(4))).catch(()=>({})),api('friends',{id})])
 const member=students.find(p=>p.id===id),profile=member.profile
 const details=Object.entries(profileFields).filter(([key])=>profile[key]).map(([key,label])=>'<section>'+tag(label)+'<p class="written">'+esc(profile[key])+'</p></section>').join('')
 const notes=stories.filter(n=>n.live).map(n=>'<section>'+tag('From '+nameOf(n.writer))+(n.nick?'<h3>'+esc(n.nick)+'</h3>':'')+'<p class="written">'+esc(n.story)+'</p></section>').join('')
 popup('<div class="row">'+action('keepStudent','Print / Save PDF')+'</div><small>Private letters and pending suggestions are excluded. Keep this page for yourself.</small><article class="memoryBook">'+tag('Army Public School · L.B.S. Marg, Lucknow')+'<div class="pageHead">'+(photo.src?'<img alt="My portrait" src="'+esc(photo.src)+'">':'')+'<div><h1>'+esc(member.name)+'</h1>'+tag('Class 10 I / 2026–27')+'</div></div>'+details+notes+'<section><p class="pen">Second floor, last corner. Beside the stairs.</p><small>THE LAST BELL &nbsp; / &nbsp; APS LUCKNOW</small></section></article>',true)
 $('#keepStudent').onclick=printKeepsake
}
