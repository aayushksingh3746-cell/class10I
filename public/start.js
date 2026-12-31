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
 host.insertAdjacentHTML('afterend',link('diary','Contribute a photo or voice memory →','link'))
 const v=await api('myVoice')
 host.open=location.hash==='#myVoice'
 host.innerHTML='<summary>Voices of 10 I · '+({private:'Private draft',pending:'Awaiting review',live:'Public',class:'Class only'}[v.state]||'Write a thought')+'</summary><form class="form" id="compose"><p>What will you miss about the last corner beside the stairs? Keep personal details out. This is separate from your class profile.</p>'+field('body','My thought',v.body,'area',1200)+'<label>Credit<select name="credit"><option value="first">First name</option><option value="full">Full name</option></select></label><label>Visibility<select name="state"><option value="private">Private draft</option><option value="class">Class only</option><option value="pending">Public after review</option></select></label><label hidden id="permission"><input type="checkbox" name="consent"> I have permission to publish my words and selected credit on the public website. The committee can see my name.</label><small>Saving replaces your previous submission and removes any published version immediately.</small>'+submit('Save thought')+(v.ref?action('withdraw','Remove my thought','link'):'')+'</form>'
 const f=$('#compose'),state=f.elements.state
 f.elements.credit.value=v.byline===user.name?'full':'first'
 state.value=v.state==='live'?'pending':v.state||'private'
 state.onchange=()=>{$('#permission').hidden=state.value!=='pending';f.elements.consent.required=state.value==='pending'}
 state.onchange()
 form('#compose',async d=>{await api('writeVoice',{value:{...d,consent:!!d.consent}});notify('Thought saved');await start()})
 if($('#withdraw'))$('#withdraw').onclick=async()=>{if(confirm('Remove your thought from the yearbook?')){await api('writeVoice',{value:null});await start()}}
 if(host.open)host.scrollIntoView()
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
   let line=''
   for(const ch of v.body){if(ch==='\n'||g.measureText(line+ch).width>910){lines.push(line);line=''}if(ch!=='\n')line+=ch}
   lines.push(line);c.height=380+lines.length*60
   g.fillStyle='#faf8f1';g.fillRect(0,0,c.width,c.height);g.fillStyle='#882622';g.font='26px DM';g.fillText('VOICES OF 10 I    /    APS LUCKNOW    /    2026–27',80,94);g.fillStyle='#17342f';g.font='48px Book';lines.forEach((l,k)=>g.fillText(l,80,210+60*k));g.font='32px DM';g.fillText('— '+v.byline,80,c.height-88)
   const a=document.createElement('a');a.download='Voices-of-10-I.png';a.href=c.toDataURL();a.click()
  }
 }
 show(i)
 $('#archive').innerHTML='<h2>All thoughts</h2><input type="search" placeholder="Search by credit or words" aria-label="Find a thought"><div></div>'
 const search=$('#archive input')
 search.oninput=()=>{
  $('#archive div').innerHTML=rows.map((v,k)=>(v.byline+' '+v.body).toLowerCase().includes(search.value.toLowerCase())?'<button class="bar" data-index="'+k+'"><span>'+esc(v.body.slice(0,80))+'</span><b>'+esc(v.byline)+'</b></button>':'').join('')||'No matching thoughts.'
  all('[data-index]').forEach(b=>b.onclick=()=>{show(+b.dataset.index);$('#voicePage').scrollIntoView()})
 }
 search.oninput()
}
async function diary(tools){
 const rows=await api('diary')
 if(!tools)shell('<div class="voices">'+tag('Army Public School · L.B.S. Marg, Lucknow')+'<h1>School <i>diary</i></h1><p>Second floor. Turn at the stairs. Keep walking till you hear someone asking for games.</p><div id="journal"></div><section class="lexicon"><h2>The 10 I dictionary</h2>'+[['Agli baar','A unit of time used by Himanshu Sir. Somewhere between the next period and the next academic year.'],['Daal chawal','The meal Ritesh Sir suspects comes immediately before an unplanned study break.'],['Mind map','The destination of every decent SST chapter. Paani ki bottle neeche, please.'],['PYQ','A message from Naveen Sir that usually arrives with more messages from Naveen Sir.']].map(([w,d])=>'<div><h3>'+w+'</h3><p>'+d+'</p></div>').join('')+'</section></div>')
 const el=tools||$('#journal')
 const items=rows.filter(r=>tools||r.live||r.mine)
 el.innerHTML=(user?'<details class="card"><summary>Contribute a memory</summary><form class="form" id="entryForm">'+field('day','When was it?',new Date().toISOString().slice(0,10),'date')+field('title','A short title','','text',90)+field('body','Story or transcript','','area',900)+'<label>Who can see it after approval?<select name="audience"><option value="class">Class only</option><option value="public">Everyone on the internet</option></select></label><label>Optional photo or short audio clip<input type="file" name="clip" accept="image/jpeg,image/png,image/webp,audio/webm,audio/mpeg,audio/mp4,audio/ogg,audio/wav"></label><small>Audio up to 300 KB. Use one attachment per story.</small><div id="recording"></div><label><input type="checkbox" required> I have permission from everyone included to share with the audience above.</label>'+submit('Send for review')+'</form></details>':link('login?next=diary','Sign in to contribute','link'))+'<div class="entries">'+items.map((r,i)=>'<article>'+tag(r.day+' · '+r.audience+(r.live?'':' · In review'))+'<h3>'+esc(r.title)+'</h3><p class="written">'+esc(r.body)+'</p><div class="row">'+(r.kind==='text'?'':action('media'+i,'Open '+r.kind,'link'))+(tools?action('publish'+i,r.live?'Unpublish':'Approve for '+r.audience,'pill'):'')+(tools||r.mine?action('delete'+i,'Remove','link'):'')+'</div></article>').join('')+(items.length?'':'<p>Our first entry is waiting for a date. When did we play UNO with Shonali Ma’am?</p>')+'</div>'
 items.forEach((r,i)=>{
  const m=$('#media'+i)
  if(m)m.onclick=async()=>{
   const x=await api('entryMedia',{id:r.ref})
   if(!x.media)return notify('This attachment is no longer available.')
   popup('<h3>'+esc(r.title)+'</h3>'+(r.kind==='photo'?'<img style="width:100%" alt="Diary photograph" src="'+esc(x.media)+'">':'<audio controls src="'+esc(x.media)+'"></audio>'))
  }
  if(tools)$('#publish'+i).onclick=async()=>{if(!r.live&&!confirm('Permission checked for '+r.audience+' sharing, including any attachment?'))return;await api('editEntry',{id:r.ref,value:r.live?'hide':'publish'});await diary(tools)}
  if(tools||r.mine)$('#delete'+i).onclick=async()=>{if(confirm('Permanently delete this memory?')){await api('editEntry',{id:r.ref,value:'delete'});await diary(tools)}}
 })
 if(!user)return
 let recorded,rec,stream,timeout
 const f=$('#entryForm'),box=$('#recording')
 for(const k of ['day','title','body'])f.elements[k].required=true
 function stop(){clearTimeout(timeout);if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(t=>t.stop())}
 if(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia){
  box.innerHTML=action('record','Record up to 20 seconds','link')+'<div></div>'
  const btn=$('#record')
  btn.onclick=async()=>{
   if(rec?.state==='recording')return stop()
   btn.disabled=true
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(!btn.isConnected||document.hidden)return stop()
    rec=new MediaRecorder(stream,{audioBitsPerSecond:48000})
    const parts=[]
    rec.ondataavailable=e=>parts.push(e.data)
    rec.onstop=()=>{
     recorded=new Blob(parts,{type:rec.mimeType})
     f.elements.clip.value=''
     btn.textContent='Record again'
     box.lastChild.innerHTML='<audio controls></audio>'+action('discard','Discard recording','link')
     box.querySelector('audio').src=URL.createObjectURL(recorded)
     $('#discard').onclick=()=>{recorded=null;box.lastChild.replaceChildren()}
    }
    rec.start();btn.textContent='Stop recording';timeout=setTimeout(stop,20000)
   }catch{stop();notify('Microphone unavailable. You can upload a recording instead.')}finally{btn.disabled=false}
  }
  f.elements.clip.onchange=()=>{recorded=null;box.lastChild.replaceChildren()}
  const pauseRecording=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',pauseRecording)
  window.addEventListener('pagehide',stop,{once:true});cleanup.push(()=>{stop();document.removeEventListener('visibilitychange',pauseRecording)})
 }
 form('#entryForm',async d=>{
  if(rec?.state==='recording')throw Error('Stop recording before submitting.')
  const file=recorded||d.clip
  let media=''
  if(file?.size){
   if(file.type.startsWith('image/'))media=await jpeg(file)
   else{
    if(file.size>307200)throw Error('Choose an audio clip under 300 KB.')
    media=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:'+file.type.split(';')[0]+';base64,'+reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Cannot open audio.'));reader.readAsDataURL(file)})
   }
  }
  await api('sendEntry',{value:{day:d.day,title:d.title,body:d.body,media,audience:d.audience,consent:true}})
  await diary(tools);notify('Sent for review')
 })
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
async function studentExtras(){
 const spot=document.createElement('section')
 $('.secureDesk').after(spot)
 spot.innerHTML='<div class="breaklink">'+tag('Students only · 10 I')+link('recess','Lunch break ↗','serif')+'<p>A little masti between periods.</p></div><details id="uploadMe"><summary>My profile photo</summary><div></div></details>'
 spot.insertAdjacentHTML('afterbegin','<div class="souvenir"><div>'+tag('Class 10 I · Keepsake')+'<h3>My yearbook page</h3><small>Your saved profile and stories you approved.</small></div>'+action('myPage','Preview & print','pill plain')+'</div>')
 $('#myPage').onclick=studentBook
 const inner=spot.querySelector('#uploadMe div')
 async function draw(){
  const x=await api('portraitCheck')
  inner.innerHTML=(x.src?'<img class="avatar" alt="Your submission" src="'+esc(x.src)+'"><p>Waiting for committee approval. Your current photo stays in place.</p>'+action('cancelPhoto','Withdraw submission','link'):'')+'<form class="form" id="minePic"><label>Pick a clear photo of yourself'+uploadField+'</label>'+consent+submit(x.src?'Replace submission':'Submit for approval')+'</form>'
  form('#minePic',async d=>{await api('portraitRequest',{value:await jpeg(d.file,900)});await draw()})
  if(x.src)$('#cancelPhoto').onclick=async()=>{await api('portraitRequest',{value:null});await draw()}
 }
 await draw()
}
async function photoQueue(tools){
 const area=document.createElement('section')
 area.className='card';tools.prepend(area)
 async function refresh(){
  const rows=await api('portraitQueue')
  area.innerHTML='<h3>Photo submissions · '+rows.length+'</h3><div class="row">'+rows.map(({owner})=>action('check'+owner,esc(nameOf(owner)),'pill plain')).join('')+'</div>'
  rows.forEach(({owner:id})=>$('#check'+id).onclick=async()=>{
   const x=await api('portraitCheck',{id})
   if(!x.src)return refresh()
   popup(tag('Class photo · '+id)+'<h3>'+esc(nameOf(id))+'</h3><img style="max-height:45vh;max-width:100%" src="'+esc(x.src)+'" alt="Pending portrait"><p>Confirm the person and permission to show this photo to the class.</p><div class="row">'+action('allowPic','Approve photo')+action('denyPic','Decline','link')+'</div>')
   for(const k of ['allowPic','denyPic'])$('#'+k).onclick=async()=>{
    await api('portraitReview',{id,value:{ref:x.ref,allow:k==='allowPic'}})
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
   return '<button data-game="'+i+'" data-answer="'+j+'" aria-pressed="'+picks.some(r=>r.owner===user.id)+'"><b>'+esc(opt)+' · '+picks.length+'</b><small>'+picks.map(r=>esc(nameOf(r.owner))).join(', ')+'</small></button>'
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
  const entries=(await api('messages')).filter(m=>m.dest===user.id)
  const notes=entries.filter(m=>m.live)
  const i=teachers.findIndex(t=>t.id===user.id)
  const html='<article class="memoryBook">'+tag('Army Public School · Lucknow / 2026–27')+'<h1>Dear '+esc(user.name)+',</h1><p class="pen">With love, from Class 10 I</p><section>'+tag('A line we’ll always remember')+'<h2>“'+esc(copy['quote'+i]||lessons[i][1])+'”</h2><p>'+esc(copy['remark'+i]||rubrics[i][3])+'</p></section>'+notes.map((n,j)=>'<section>'+tag('Letter '+String(j+1).padStart(2,'0'))+'<p class="written">'+esc(n.body)+'</p><b>— '+esc(nameOf(n.owner))+'</b></section>').join('')+'<p class="pen">Second floor, last corner. Beside the stairs.</p></article>'
  popup('<div class="row">'+action('keepBook','Print / Save PDF')+link('teachers?teacher='+i,'Review tributes ('+(entries.length-notes.length)+' pending)','link')+'</div><small>Only published tributes appear in your book. Students can write from your Teachers page.</small>'+html,true)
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
 const [photo,stories]=await Promise.all([api('image',{slot:100+Number(id.slice(4))}),api('friends',{id})])
 const member=students.find(p=>p.id===id),profile=member.profile
 const details=Object.entries(profileFields).filter(([key])=>profile[key]).map(([key,label])=>'<section>'+tag(label)+'<p class="written">'+esc(profile[key])+'</p></section>').join('')
 const notes=stories.filter(n=>n.live).map(n=>'<section>'+tag('From '+nameOf(n.writer))+(n.nick?'<h3>'+esc(n.nick)+'</h3>':'')+'<p class="written">'+esc(n.story)+'</p></section>').join('')
 popup('<div class="row">'+action('keepStudent','Print / Save PDF')+'</div><small>Private letters and pending suggestions are excluded. Keep this page for yourself.</small><article class="memoryBook">'+tag('Army Public School · L.B.S. Marg, Lucknow')+'<div class="pageHead">'+(photo.src?'<img alt="My portrait" src="'+esc(photo.src)+'">':'')+'<div><h1>'+esc(member.name)+'</h1>'+tag('Class 10 I / 2026–27')+'</div></div>'+details+notes+'<section><p class="pen">Second floor, last corner. Beside the stairs.</p><small>THE LAST BELL &nbsp; / &nbsp; APS LUCKNOW</small></section></article>',true)
 $('#keepStudent').onclick=printKeepsake
}
