const lessons=[
 ['English · Class teacher','Tum sab mere bacche ho.','The Boss. Coffee, a stack of answer sheets and “I’m gonna die for sure by reading your answers.” Five minutes later, “I love you all. Make me proud.”'],
 ['English · Class teacher of 10 H','Why does the narrator call Bholi Sulekha at the end?','Our version of the question Sir dropped in to ask. Shonali Ma’am and Sir, official staffroom besties.'],
 ['Hindi','Beta, jo tum keh rahe ho woh galat nahi hai… par sahi bhi nahi hai!','Someone said “Kuch bhi likh do, marks mil jayenge.” Sujal wrote “Chandu ke chacha…” in CT 1. Sir meant something from the chapter.'],
 ['Mathematics','Aaj test hai, isliye bacche nahi aaye.','We’d take another surprise quiz with Sir. Just give us a day’s warning. And yes, kal study hours bhar ke laayenge.'],
 ['Social Science','Paani neeche rakho.','A bottle on the desk was easier to locate than the answer on our geography map. Then came the mind map.'],
 ['Chemistry','Exam mein keywords underline kar diya karo.','One more PYQ from Sir. By boards, our chat had turned into a question bank.'],
 ['Physics','Agli baar games leke chalunga.','We asked for games and got a round of Werewolf. Nobody was that good at defending an answer in numericals.'],
 ['Artificial Intelligence','Bag of Words & the Confusion Matrix','True positives, true negatives and forty-four different ways of saying “Sir, ek baar aur.”'],
 ['Marketing','One class, two electives','When AI and Marketing split for the period, someone always had to save a seat for the way back.']
]
const nameOf=id=>book.members.find(p=>p.id===id)?.name||id
const initials=name=>name.split(' ').slice(0,2).map(x=>esc(x[0])).join('')
const notesFor=id=>book.notes.filter(n=>n.author===id&&n.target==='batch'&&n.published).map(n=>'<hr>'+tag('To all 44 students')+'<p class="written">'+esc(n.body)+'</p>').join('')
const filter=(selector,fn)=>{const input=$(selector);input.oninput=()=>fn(input.value.trim().toLowerCase());input.oninput()}
const search='<input type="search" class="search" id="find" aria-label="Search members" placeholder="Search by name, ID or roll number">'
const matches=(p,q)=>[p.name,p.id,p.profile.nick,p.roll].join(' ').toLowerCase().includes(q)
const profileFields={nick:'Nickname',quote:'My quote',likely:'Most likely to',memory:'Favourite memory',thought:'My thoughts'}
function batch(){
 shell(head('Chapter 01 · '+students.length+' students','Our class','AI and Marketing, together by the stairs. Open a name to read their page.')+'<div class="bar">'+search+link('thoughts','Read class thoughts →','link')+'</div><div class="grid" id="list"></div>')
 filter('#find',q=>{
  $('#list').innerHTML=students.filter(p=>matches(p,q)).map(p=>'<button class="card profile" data-person="'+p.id+'"><span class="avatar">'+initials(p.name)+'</span><h3>'+esc(p.name)+'</h3><small>'+esc(p.profile.nick||p.profile.elective||'Class 10 I')+'</small></button>').join('')||'No matches.'
  all('[data-person]').forEach(b=>b.onclick=async()=>{
   const p=students.find(a=>a.id===b.dataset.person)
   popup('<div id="face"></div>'+tag('Class 10 I')+'<h2>'+esc(p.name)+'</h2>'+Object.entries(profileFields).map(([k,l])=>p.profile[k]?tag(l)+'<p class="written">'+esc(p.profile[k])+'</p>':'').join('')+(!p.profile.memory&&!p.profile.thought?'<p>Still saving a space for their story.</p>':'')+(user.id===p.id?link('desk','Edit my page','pill'):''))
   const face=$('#face'),img=await api('image',{slot:100+Number(p.id.slice(4))})
   if(img.src)face.innerHTML='<img class="avatar" alt="" src="'+esc(img.src)+'">'
  })
 })
}
function thoughts(){
 const posts=students.filter(p=>p.profile.thought)
 shell('<div class="sheet stack">'+head('Our class · In their words','Class thoughts')+link('batch','← All classmates','link')+(posts.map(p=>'<article class="card"><h3>'+esc(p.name)+'</h3><p class="written">'+esc(p.profile.thought)+'</p></article>').join('')||'<p>No thoughts published yet. Add yours from My desk.</p>')+'</div>')
}
async function faculty(){
 shell(head('Chapter 02 · Nine teachers','The legends who survived us','Ajay Sir, Himanshu Sir and Abhishek Sir. Three subjects, one Trivedi Trio.')+'<div class="grid">'+teachers.map((p,i)=>'<article class="card"><div id="face'+i+'"><span class="avatar">'+initials(p.name)+'</span></div>'+tag(lessons[i][0])+'<h3>'+esc(p.name)+'</h3><blockquote>'+esc(copy['quote'+i]||lessons[i][1])+'</blockquote><p>'+esc(copy['memory'+i]||lessons[i][2])+'</p>'+notesFor(p.id)+'</article>').join('')+'</div>')
 await Promise.all(teachers.map(async(p,i)=>{const el=$('#face'+i),photo=await api('image',{slot:21+i});if(photo.src)el.innerHTML='<img class="picture portrait" src="'+esc(photo.src)+'" alt="'+esc(p.name)+'">'}))
}
function desk(){
 if(admin())return shell(head('Chapter 04','Batch letters','Only published class letters appear here.')+link('admin','Open admin','pill')+teachers.map(p=>notesFor(p.id)?'<h3>'+esc(p.name)+'</h3>'+notesFor(p.id):'').join(''))
 const id=user.id
 if(id.startsWith('t_'))return teaching()
 const p=students.find(a=>a.id===id)
 shell('<div class="sheet stack">'+head('My desk · '+id,p.name,copy.notice||'Your page is visible to the batch. Personal letters are just for you.')+'<details><summary>Edit my class page</summary><form id="edit" class="form">'+Object.entries(profileFields).map(([k,l])=>field(k,l,p.profile[k],['thought','memory'].includes(k)?'area':'text',750)).join('')+submit('Publish to class')+'</form></details><h2>My letters</h2>'+(book.notes.map(n=>'<article class="card">'+tag(n.target==='batch'?'To the batch':'For you only')+'<h3>'+esc(nameOf(n.author))+'</h3><p class="written">'+esc(n.body)+'</p></article>').join('')||'<p>Letters will appear here when your teachers publish them.</p>')+link('batch','Open our class →','link')+'</div>')
 form('#edit',async value=>{await api('profile',{value});notify('Published to Our Class');await start()})
}
function teaching(){
 const mine=book.notes.filter(n=>n.author===user.id)
 shell('<div class="sheet stack">'+head('Teacher desk',user.name,copy.notice)+action('everyone','Write to all 44 students')+'<h2>Individual letters</h2>'+tag(mine.filter(n=>n.target!=='batch').length+' / 44 written')+search+'<div id="students" class="stack"></div></div>')
 const find=id=>mine.find(n=>n.target===id)
 function write(id){
  const old=find(id)
  popup(tag(id==='batch'?'Batch letter':'Private letter')+'<h3>'+esc(id==='batch'?'All 44 students':nameOf(id))+'</h3><form class="form" id="letter">'+field('body','Message',old?.body,'area',3000)+'<label class="row"><input type="checkbox" name="live" '+(old?.published?'checked':'')+'>Publish · leave off to save a draft</label>'+submit('Save letter')+'</form>')
  form('#letter',async value=>{if(!value.body.trim()&&!confirm('Delete this letter?'))return;await api('note',{id,value});closeBox();notify(value.body.trim()?value.live?'Published':'Draft saved':'Deleted');await start()})
 }
 $('#everyone').onclick=()=>write('batch')
 filter('#find',q=>{
  $('#students').innerHTML=students.filter(p=>matches(p,q)).map(p=>'<button data-write="'+p.id+'" class="card bar"><b>'+esc(p.name)+'</b><small>'+(find(p.id)?.published?'Published':find(p.id)?'Draft':'Write →')+'</small></button>').join('')||'No matches.'
  all('[data-write]').forEach(b=>b.onclick=()=>write(b.dataset.write))
 })
}
const captions=['Before assembly','The last bench','One more revision','Group project','After the bell','Library period']
const awards=['Best attendance forecast · Ritesh Sir’s test calendar','Longest negotiation · One games period','Best plot twist · Werewolf in Physics']
const farewell='Kal se second floor pe seedhiyan chadh ke last corner tak jaana zaroori nahi hoga. Phir bhi, agar kabhi school aaye, pehle wahin chalenge. Tum sab milna.'
const external=(key,label)=>/^https:\/\//.test(book.links[key])?'<a class="pill plain" target="_blank" rel="noopener noreferrer" href="'+esc(book.links[key])+'">'+label+' ↗</a>':''
async function memories(){
 shell(head('Chapter 03 · Caught on camera','Our memories',copy.notice)+'<div class="row">'+link('wall','Sign my shirt →','pill')+external('album','Download originals')+'</div><br><div class="grid gallery">'+captions.map((v,i)=>'<button data-pic="'+i+'"><img loading="lazy" src="'+i+'.jpg" alt="">'+esc(copy['photo'+i]||v)+'</button>').join('')+'</div><br><br><h2>Class awards</h2><div class="grid">'+awards.map((a,i)=>'<div class="card">'+tag('Award 0'+(i+1))+'<h3>'+esc(copy['award'+i]||a)+'</h3></div>').join('')+'</div><br><div class="end">'+tag('One last thing')+'<h3 class="written">'+esc(copy.letter||farewell)+'</h3></div>')
 await Promise.all(all('[data-pic]').map(async(b,i)=>{
 b.onclick=()=>popup('<img src="'+esc(b.querySelector('img').src)+'" alt=""><p>'+esc(b.textContent)+'</p>',true)
 const r=await api('image',{slot:30+i});if(r.src)b.querySelector('img').src=r.src
 }))
}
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
 async function list(){const target=$('#wall');const entries=await api('wall');target.innerHTML=entries.map(p=>'<div class="card"><img style="height:auto" alt="Signature" src="'+esc(p.signature)+'">'+esc(p.name)+'</div>').join('')}
 $('#pin').onclick=async()=>{if(!ink)return notify('Draw your signature first');await api('sign',{value:c.toDataURL('image/jpeg',.85)});notify('Signature saved');await list()}
 $('#erase').onclick=async()=>{if(confirm('Remove your signature?')){await api('sign',{value:''});await list()}}
 await list()
}
function contact(){
 const email=book.links.email
 shell(head('Class 10 I','Farewell desk','Missing a photo or spotted a typo? Leave a note for the committee.')+'<div class="grid"><div class="stack"><div class="card">'+tag('Farewell committee')+'<h3>Class 10 I · APS Lucknow</h3><p>Second floor, last corner beside the stairs.</p>'+(email&&email!=='committee@example.com'?'<a class="link" href="mailto:'+esc(email)+'">'+esc(email)+'</a>':'Use the committee inbox here.')+'</div><div class="card">'+tag('Photo submissions & group')+'<div class="row">'+(external('photos','Submit a photo')+external('group','Join group')||'Ask the committee for access using the form.')+'</div></div></div><form class="card form" id="feedback">'+tag('Private to committee')+'<h3>Send a message</h3>'+field('msg','Message','','area',1200)+submit('Send message →')+'</form></div>')
 form('#feedback',async(d,f)=>{if(!d.msg.trim())return notify('Enter a message');await api('message',{value:d.msg});f.reset();notify('Sent to the committee')})
}
