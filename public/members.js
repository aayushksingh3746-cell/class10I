const lessons=[
 ['English · Class teacher','Tum sab mere bacche ho.','The Boss. Coffee, a stack of answer sheets and “I’m gonna die for sure by reading your answers.” Five minutes later, “I love you all. Make me proud.”'],
 ['English · Class teacher of 10 H','Why does the narrator call Bholi Sulekha at the end?','Our version of the question Sir dropped in to ask. Shonali Ma’am and Sir, official staffroom besties.'],
 ['Hindi','Beta, jo tum keh rahe ho woh galat nahi hai… par sahi bhi nahi hai!','Someone said “Kuch bhi likh do, marks mil jayenge.” Sujal wrote “Chandu ke chacha…” in CT 1. Sir meant something from the chapter.'],
 ['Mathematics','Aaj test hai, isliye bacche nahi aaye.','We remember Sir’s devotion to Hanuman ji, his quizzes and how quickly he could spot a test-day absence. Sir, kal study hours bhar ke laayenge.'],
 ['Social Science','Paani neeche rakho.','A bottle on the desk was easier to locate than the answer on our geography map. Then came the mind map.'],
 ['Chemistry','Exam mein keywords underline kar diya karo.','One more PYQ from Sir. By boards, our chat had turned into a question bank.'],
 ['Physics','Agli baar games leke chalunga.','“Sir, aapne games bola tha!” Sir remembered the numericals. We remembered the promise.'],
 ['Artificial Intelligence','Haan, sir!','We’d call out “Sir?” and get a smiling “Haan, sir!” right back. Our favourite Shukla ji moment, as we remember it — “Aisa kaam karo ki examiner bhi dua de. MCQ hi kiya hai, baaki chhod diya!”'],
 ['Marketing','Beta, aapka viva lena hai.','“Question poochta kuch aur hai, likh kuch aur aate ho!” The Marketing half of 10 I can still hear Ma’am reading our answers.']
]
const nameOf=id=>book.members.find(p=>p.id===id)?.name||id
const initials=name=>String(name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>esc(x[0])).join('')
const notesFor=id=>book.notes.filter(n=>n.author===id&&n.target==='batch'&&n.published).map(n=>'<hr>'+tag('To all 44 students')+'<p class="written">'+esc(n.body)+'</p>').join('')
const filter=(selector,fn)=>{
 const input=$(selector)
 let t
 const run=()=>fn(input.value.trim().toLowerCase())
 input.oninput=()=>{clearTimeout(t);t=setTimeout(run,120)}
 input.runNow=run
 run()
}
const search='<input type="search" class="search" id="find" aria-label="Search members" placeholder="Search by name, ID or roll number">'
const matches=(p,q)=>[p.name,p.id,p.profile.nick,p.roll].join(' ').toLowerCase().replace(/\s+/g,' ').includes(q.replace(/\s+/g,' '))
const profileFields={nick:'Nickname',quote:'My quote',likely:'Most likely to',memory:'Favourite memory',thought:'My thoughts'}
function batch(){
 shell('<div class="register">'+tag('Chapter 01 · The class register')+'<h1>Our class<span> '+students.length+' voices</span></h1><p>AI &amp; Marketing · Last corner by the stairs, second floor.</p></div>'+'<div class="bar">'+search+link('thoughts','Read class thoughts →','link')+'</div><div class="registerList" id="list"></div>')
 filter('#find',q=>{
  $('#list').innerHTML=students.filter(p=>matches(p,q)).map(p=>'<button type="button" class="profile" data-person="'+p.id+'"><span class="avatar">'+initials(p.name)+'</span><div><h3>'+esc(p.name)+'</h3><small>'+esc(p.profile.nick||p.profile.elective||p.profile.quote||'')+'</small></div>'+icon('up')+'</button>').join('')||'No matches.'
  showPortraits();all('[data-person]').forEach(b=>b.onclick=async()=>{
   const p=students.find(a=>a.id===b.dataset.person)
   popup('<div id="face"></div>'+tag('Class 10 I')+'<h2>'+esc(p.name)+'</h2>'+Object.entries(profileFields).map(([k,l])=>p.profile[k]?tag(l)+'<p class="written">'+esc(p.profile[k])+'</p>':'').join('')+(!p.profile.memory&&!p.profile.thought?'<p>Still saving a space for their story.</p>':'')+(user.id===p.id?link('desk','Edit my page','pill'):''))
   const notes=document.createElement('section');$('#panel').append(notes);friends(notes,p.id).catch(fail)
   const face=$('#face'),img=await cachedImage(100+Number(p.id.slice(4))).catch(()=>({}))
   if(img.src&&face.isConnected)face.innerHTML='<img class="avatar" alt="" src="'+esc(img.src)+'">'
  })
 })
 followClass()
}
async function thoughts(){
 const extra=await api('classVoices')
 const posts=students.filter(p=>p.profile.thought).concat(extra.map(v=>({name:v.byline,profile:{thought:v.body}})))
 shell('<div class="sheet stack">'+head('Our class · In their words','Class thoughts')+link('batch','← All classmates','link')+(posts.map(p=>'<article class="card"><h3>'+esc(p.name)+'</h3><p class="written">'+esc(p.profile.thought)+'</p></article>').join('')||'<p>No thoughts published yet. Add yours from My desk.</p>')+'</div>')
}
function desk(){
 if(admin())return shell(head('Chapter 04','Batch letters','Only published class letters appear here.')+link('admin','Open admin','pill')+teachers.map(p=>notesFor(p.id)?'<h3>'+esc(p.name)+'</h3>'+notesFor(p.id):'').join(''))
 const id=user.id
 if(id.startsWith('t_')){teaching();securityDesk();teacherBookButton();return}
 return studentDesk(students.find(a=>a.id===id))
}
function teaching(){
 const myNotes=()=>book.notes.filter(n=>n.author===user.id)
 shell('<div class="sheet stack">'+head('Teacher desk',user.name,copy.notice)+link('inbox','Private messages '+icon('mail'),'pill plain')+action('everyone','Write to all 44 students')+'<h2>Individual letters</h2><div id="letterCount">'+tag(myNotes().filter(n=>n.target!=='batch').length+' / 44 written')+'</div>'+search+'<div id="students" class="stack privateArea"></div></div>')
 $('#find').insertAdjacentHTML('beforebegin','<label>Show letters<select id="letterFilter"><option value="all">All students</option><option value="new">Not started</option><option value="draft">Drafts</option><option value="live">Published</option></select></label>')
 $('#letterFilter').onchange=()=>$('#find').runNow()
 const find=id=>book.notes.find(n=>n.author===user.id&&n.target===id)
 function write(id){
  const old=find(id)
  popup(tag(id==='batch'?'Batch letter':'Private letter')+'<h3>'+esc(id==='batch'?'All 44 students':nameOf(id))+'</h3><form class="form" id="letter">'+field('body','Message',old?.body,'area',3000)+'<label class="row"><input type="checkbox" name="live" '+(old?.published?'checked':'')+'>Publish · leave off to save a draft</label>'+submit('Save letter')+'</form>')
  const draft=$('#letter textarea'),liveBox=$('#letter input[name=live]')
  const changed=()=>draft.value!==(old?.body||'')||liveBox.checked!==!!old?.published
  const before=e=>{if(draft.isConnected&&changed()){e.preventDefault();e.returnValue=''}}
  window.addEventListener('beforeunload',before)
  const guard=e=>{if(changed()&&!confirm('Discard unsaved changes to this letter?')){e.preventDefault();e.stopImmediatePropagation()}}
  const dialog=$('dialog')
  dialog.addEventListener('cancel',guard)
  $('#close').addEventListener('click',guard,true)
  dialog.addEventListener('close',()=>{window.removeEventListener('beforeunload',before);dialog.removeEventListener('cancel',guard);$('#close').removeEventListener('click',guard,true)},{once:true})
  form('#letter',async value=>{
   const trimmed=value.body.trim()
   if(!trimmed&&!confirm('Delete this letter?'))return
   if(!trimmed&&!old){closeBox();return}
   if(value.live&&trimmed&&!confirm('Publish this letter to '+(id==='batch'?'all signed-in members':nameOf(id))+'?'))return
   await api('note',{id,value:{body:trimmed,live:!!value.live,previous:old?{body:old.body,published:old.published}:null}})
   const idx=book.notes.findIndex(n=>n.author===user.id&&n.target===id)
   if(trimmed){
    const updated={author:user.id,target:id,body:trimmed,published:value.live?1:0}
    if(idx>=0)book.notes[idx]=updated;else book.notes.push(updated)
   }else if(idx>=0)book.notes.splice(idx,1)
   closeBox()
   notify(trimmed?value.live?'Published':'Draft saved':'Deleted')
   progress()
   $('#find')?.runNow()
   document.querySelector('[data-write="'+id+'"]')?.focus()
  })
 }
 const progress=()=>{
  const notes=myNotes().filter(n=>n.target!=='batch'),sent=notes.filter(n=>n.published).length
  $('#letterCount').innerHTML='<div class="issue9">'+tag('Individual letters')+'<h3>'+sent+' published · '+(notes.length-sent)+' drafts</h3><progress max="'+students.length+'" value="'+sent+'"></progress>'+action('nextStudent','Next unwritten letter · '+(students.length-notes.length),'link')+'</div>'
  const next=students.find(x=>!find(x.id))
  $('#nextStudent').disabled=!next
  $('#nextStudent').onclick=()=>next&&write(next.id)
 }
 progress()
 const inboxLink=$('.sheet a[href="/inbox"]')
 if(inboxLink)api('chatList').then(rows=>{
  const count=rows.reduce((n,r)=>n+r.unread,0)
  if(count)inboxLink.append(' · '+count+' unread')
 }).catch(()=>{})
 $('#everyone').onclick=()=>write('batch')
 filter('#find',q=>{
  const mode=$('#letterFilter').value
  $('#students').innerHTML=students.filter(p=>matches(p,q)&&(mode==='all'||(find(p.id)?.published?'live':find(p.id)?'draft':'new')===mode)).map(p=>'<button type="button" data-write="'+p.id+'" class="card bar"><b>'+esc(p.name)+'</b><small>'+(find(p.id)?.published?'Published':find(p.id)?'Draft':'Write →')+'</small></button>').join('')||'No matches.'
  all('[data-write]').forEach(b=>b.onclick=()=>write(b.dataset.write))
 })
}
const awards=['Best attendance forecast · Ritesh Sir’s test calendar','Longest negotiation · One games period','Best soundtrack · Swasvit singing for non-negative marks in Shalini Ma’am’s class']
const farewell='Kal se second floor pe seedhiyan chadh ke last corner tak jaana zaroori nahi hoga. Phir bhi, agar kabhi school aaye, pehle wahin chalenge. Tum sab milna.'
const external=(key,label)=>/^https:\/\//.test(book.links[key])?'<a class="pill plain" target="_blank" rel="noopener noreferrer" href="'+esc(book.links[key])+'">'+label+' ↗</a>':''
async function wall(){
 shell('<div class="sheet stack">'+head('Memories','Sign my shirt','Pick a marker and leave one signature for the batch. Saving replaces your last signature.')+'<div class="drawer"><canvas width="760" height="440"></canvas></div><div class="row"><label>Marker<input type="color" value="#892e2b"></label>'+action('clear','Clear','pill plain')+action('pin','Save signature')+action('erase','Remove mine','link')+'</div><div id="wall" class="grid"></div></div>')
 const c=$('canvas'),ctx=c.getContext('2d');let down=false,ink=false
 function reset(){
 ctx.fillStyle='#ebeae4';ctx.fillRect(0,0,760,440);ctx.fillStyle='white';ctx.strokeStyle='#b7b7b1';ctx.lineWidth=3
 const shape=new Path2D('M290 22Q380 128 470 22L585 45 714 165 611 249 555 199V420H205V199L149 249 46 165 175 45Z')
 ctx.fill(shape);ctx.stroke(shape);ink=false
 }
 reset();$('#clear').onclick=reset
 c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.lineCap='round';ctx.lineWidth=5;ctx.strokeStyle=$('input[type=color]').value;c.onpointermove(e)}
 c.onpointermove=e=>{if(!down)return;ctx.lineTo(e.offsetX*760/c.clientWidth,e.offsetY*440/c.clientHeight);ctx.stroke();ink=true}
 c.onpointerup=c.onpointercancel=()=>down=false
 async function list(){const target=$('#wall');const entries=await api('wall');target.innerHTML=entries.map(p=>'<div class="card"><img loading="lazy" style="height:auto" alt="Signature" src="'+esc(p.signature)+'">'+esc(p.name)+'</div>').join('')}
 $('#pin').onclick=async()=>{if(!ink)return notify('Draw your signature first');await api('sign',{value:c.toDataURL('image/jpeg',.85)});notify('Signature saved');await list()}
 $('#erase').onclick=async()=>{if(confirm('Remove your signature?')){await api('sign',{value:''});await list()}}
 await list()
}
function contact(){
 const email=book.links.email
 shell(head('Class 10 I','Farewell desk','Missing a photo or spotted a typo? Leave a note for the committee.')+'<div class="grid"><div class="stack"><div class="card">'+tag('Farewell committee')+'<h3>Class 10 I · APS Lucknow</h3><p>Second floor, last corner beside the stairs.</p>'+(email&&email!=='committee@example.com'?'<a class="link" href="mailto:'+esc(email)+'">'+esc(email)+'</a>':'Use the committee inbox here.')+'</div><div class="card">'+tag('Photo submissions & group')+'<div class="row">'+(external('photos','Submit a photo')+external('group','Join group')||'Ask the committee for access using the form.')+'</div></div></div><form class="card form" id="feedback">'+tag('Private to committee')+'<h3>Send a message</h3>'+field('msg','Message','','area',1200)+submit('Send message →')+'</form></div>')
 form('#feedback',async(d,f)=>{if(!d.msg.trim())return notify('Enter a message');await api('message',{value:d.msg});f.reset();notify('Sent to the committee')})
}
