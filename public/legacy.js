const isStudent=()=>user?.id.startsWith('stu_')
let cleanup=[],portraitIndex,portraitWatcher
function stopLegacy(){portraitIndex=null;portraitWatcher?.disconnect();portraitWatcher=null;for(const fn of cleanup)fn();cleanup=[];if(demo)$('audio').pause()}
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
function chapterLinks(){
 return '<div class="chapters">'+[['quiz','01','Class exercises'],['memories','02','Class memories'],['farewell','03','The final bell']].map(([r,n,t])=>link(r,'<small>'+n+'</small>'+t+icon('up'),route===r?'chosen':'')).join('')+'</div>'
}
function decorateHome(){
 $('.chapter').insertAdjacentHTML('beforeend',chapterLinks()+'<div class="bar diaryCall"><div>'+tag('Open to everyone · 2026–27')+'<h2>Second floor, last corner.</h2><p>44 students. Nine teachers. Two electives. One very optimistic request for games.</p></div><div class="stack">'+link('voices','Read student thoughts →','link')+link('diary','Open our school diary →','link')+'</div></div>')
 const hero=$('.hero')
 const call=$('.diaryCall')
 call.insertAdjacentHTML('beforeend','<figure class="deskPhoto"><img loading="lazy" src="thumb3.webp" alt="Friends reading together"><figcaption class="pen">Ek line mere liye bhi likh dena.</figcaption></figure>')
 $('.end').insertAdjacentHTML('beforeend',link('farewell','Watch the closing credits '+icon('arrow'),'pill plain'))
 hero.insertAdjacentHTML('beforeend','<div class="bellIntro">'+action('ring','Ring the school bell','')+action('skipBell','Skip','')+'</div>')
 const intro=$('.bellIntro')
 $('#skipBell').onclick=()=>{intro.remove();try{sessionStorage.setItem('bellDismissed','yes')}catch{}}
 try{if(sessionStorage.getItem('bellDismissed'))intro.hidden=true}catch{}
 $('#ring').onclick=async()=>{
  intro.innerHTML='<span class="pen">Present, Ma’am!</span>'
  if(!window.AudioContext){setTimeout(()=>intro.remove(),2000);return}
  const ctx=new AudioContext()
  await ctx.resume()
  for(const t of [0,.42])for(const [frequency,amp] of [[740,.11],[1479,.035],[2020,.017]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+t
   osc.frequency.value=frequency;osc.connect(gain);gain.connect(ctx.destination)
   gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(amp,at+.01);gain.gain.exponentialRampToValueAtTime(.0001,at+1.7)
   osc.start(at);osc.stop(at+1.75)
  }
  setTimeout(()=>{intro.remove();ctx.close()},2300)
 }
}
const subjectPaths=[
 'M4 10Q17 7 25 15Q34 7 46 10V38Q32 36 25 43Q16 36 4 38Z M25 15V43 M9 18L19 20 M9 24L19 26 M31 20L42 18',
 'M10 40Q25 24 36 9 M15 34Q9 15 40 4L42 19L34 21L38 24Q31 36 15 34 M5 43H42',
 'M6 10H44M30 10V40 M20 10V22H30 M20 22C1 23 11 40 23 34 M39 10V40',
 'M6 41L26 6L46 41Z M16 41A10 10 0 0 0 11 32 M26 6V41H33V34H26',
 'M40 9A19 19 0 1 1 10 32 M10 20a15 15 0 1 0 30 0a15 15 0 1 0-30 0 M10 20H40 M25 5Q10 20 25 35Q40 20 25 5V35 M25 39V45 M15 45H35',
 'M18 6H32 M21 6V21L8 41Q6 45 12 45H38Q44 45 42 41L29 21V6 M15 30Q25 26 35 30 M20 36h1 M29 40h1 M12 16a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 'M3 25L18 25L28 7L47 41H9L18 25L31 28L49 23 M31 28L49 30 M31 28L49 37',
 'M8 13L25 8L41 14L40 35L24 42L8 33Z M8 13L40 35 M41 14L8 33 M25 8L24 42 M20 25a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
 'M6 19H17L39 8V38L17 28H6Z M17 19V28L21 42H13L10 28 M44 17L49 13 M44 23H49 M44 29L49 33'
]
function subjectIcon(i){return '<svg class="subjectArt" viewBox="0 0 52 52" aria-hidden="true"><path d="'+(subjectPaths[i]||subjectPaths[0])+'"/></svg>'}
async function showPortraits(){
 portraitWatcher?.disconnect()
 portraitWatcher=null
 const list=$('#list')
 const ids=await(portraitIndex??=book.photos||api('directory').catch(()=>[]))
 if(!list?.isConnected)return
 const watcher=new IntersectionObserver(async entries=>{
  const buttons=entries.filter(e=>e.isIntersecting).map(e=>e.target)
  for(const b of buttons)watcher.unobserve(b)
  for(let i=0;i<buttons.length;i+=8){
   if(!list.isConnected||portraitWatcher!==watcher)return
   const part=buttons.slice(i,i+8),slots=part.map(b=>100+Number(b.dataset.person.slice(4)))
   try{
    const images=await cachedImages(slots)
    part.forEach((b,j)=>{
     const r=images[slots[j]],av=b.querySelector('.avatar')
     if(b.isConnected&&av&&r?.src)av.outerHTML='<img class="avatar" alt="" src="'+esc(r.src)+'">'
    })
   }catch{if(list.isConnected)setTimeout(()=>{if(portraitWatcher===watcher)part.filter(b=>b.isConnected).forEach(b=>watcher.observe(b))},15000)}
  }
 })
 portraitWatcher=watcher
 for(const b of all('[data-person]'))if(ids.includes(100+Number(b.dataset.person.slice(4))))watcher.observe(b)
}
async function messages(id,target){
 const list=(await api('messages',{id})).filter(m=>m.dest===id)
 if(!target.isConnected)return
 const staff=id.startsWith('t_'),myPost=list.find(m=>m.owner===user.id)
 target.innerHTML='<section class="messages"><h2>'+(staff?'From your students':'From the benches')+'</h2><div class="stack">'+list.map(m=>'<article class="post"><p class="pen">'+esc(m.body)+'</p><b>'+esc(nameOf(m.owner))+'</b>'+(m.live?'':' · Pending')+'<div class="row">'+(!m.live&&(admin()||user.id===id)?action('yes'+m.ref,'Publish','link'):'')+(admin()||user.id===id||m.owner===user.id?action('del'+m.ref,'Remove','link'):'')+'</div></article>').join('')+'</div>'+(isStudent()&&user.id!==id?'<form class="form" id="appreciate">'+field('body',staff?'Class thank-you':'Leave a message',myPost?.body||'','area',350)+'<small>Your name and note appear immediately for the class and in the teacher’s memory book. Sending again edits your earlier note.</small>'+submit(myPost?'Update thank-you':'Post thank-you')+'</form>':'')+'</section>'
 for(const m of list)for(const [prefix,value] of [['yes',true],['del',false]]){
  const b=document.getElementById(prefix+m.ref)
  if(b)b.onclick=async()=>{if(value||confirm('Remove this message?')){await api('moderate',{id:m.ref,value});await messages(id,target)}}
 }
 if($('#appreciate'))form('#appreciate',async d=>{if(!d.body.trim())return notify('Write a line first');await api('post',{id,value:d.body});await messages(id,target);notify('Shared with the class')})
}
const exercises=[
 ['Predict attendance on the day of a Maths class test.',['All 44 present','A suspicious dip','Extra students arrive'],'Ritesh Sir already solved this one. “Aaj test hai, isliye bacche nahi aaye.”',1],
 ['Convert “agli baar” to minutes.',['60 minutes','One lunch break','Insufficient data'],'Himanshu Sir never specified which period. We kept asking every period.',2],
 ['A student is told to write anything in Hindi CT 1. What is the missing condition?',['From the chapter','Use silver ink','Mention Chandu’s chacha'],'“Kuch bhi” has a syllabus. Ajay Sir had to clarify.',0],
 ['Locate the correct position of a water bottle during Geography.',['On the atlas','Below the desk','In the legend'],'Shalini Ma’am gave us the coordinates. “Paani neeche rakho.”',1],
 ['What belongs under a line in a Chemistry answer?',['The whole paper','Our roll number','Keywords'],'Naveen Sir left no doubt. Underline the keywords. Then check the PYQs.',2],
 ['Which matrix records true positives and true negatives?',['Confusion Matrix','Attendance register','Bag of Words'],'Abhishek Sir would want us to get this one right.',0],
 ['Complete the line. “Tum sab mere…”',['Pending notebooks','Bacche ho','Board results'],'Shonali Ma’am, this was our favourite answer.',1]]
function quiz(){
 shell('<div class="sheet exam">'+tag('Class 10 I · Supplementary reader')+'<h1>Exercise 10.<em>I</em></h1><p>Attempt all questions. Discussion with the last bench is encouraged.</p><div id="score"></div>'+exercises.map(([q,options],i)=>'<fieldset><legend><b>'+(i+1)+'.</b> '+esc(q)+'</legend>'+options.map((a,j)=>'<button type="button" data-q="'+i+'" data-a="'+j+'">'+String.fromCharCode(65+j)+'. &nbsp;'+esc(a)+'</button>').join('')+'<p class="explain" aria-live="polite"></p></fieldset>').join('')+'<details><summary>Answer key</summary>'+exercises.map((a,i)=>'<p>'+(i+1)+'. '+String.fromCharCode(65+a[3])+' · '+esc(a[2])+'</p>').join('')+'</details><br>'+action('again','Try again')+'</div>'+chapterLinks())
 let count=0,score=0
 all('[data-q]').forEach(b=>b.onclick=()=>{
  const item=exercises[+b.dataset.q],correct=+b.dataset.a===item[3]
  count++;score+=Number(correct)
  b.parentNode.querySelectorAll('button').forEach((x,j)=>{x.disabled=true;if(j===item[3])x.classList.add('right')})
  if(!correct)b.classList.add('wrong')
  b.parentElement.querySelector('p').textContent=item[2]
  $('#score').textContent=score+' correct · '+count+' of 7 attempted'
  if(count===7){
   $('#score').insertAdjacentHTML('beforeend',action('result','Print my result','pill plain'))
   $('#result').onclick=()=>{
    popup(tag('Army Public School · Class 10 I')+'<h2>Memories of X–I</h2><h3>'+esc(user.name)+'</h3><p>Annual exercise · 2026–27</p><h2>'+score+' / 7</h2><p>'+(score===7?'Make me proud!':'Revision at the last bench.')+'</p><small>Unofficial farewell result</small>'+action('printResult','Print / Save PDF','pill'))
    $('#printResult').onclick=()=>window.print()
   }
  }
  if(count===7)notify('Result · '+score+' / 7. '+(score===7?'Make me proud!':'Revision at the last bench.'))
 })
 $('#again').onclick=()=>{quiz();scrollTo(0,0)}
}
function finalBell(){
 const people=students.concat(teachers)
 shell('<section class="credits">'+tag('Class 10 I · Closing credits')+'<h1>The final <em>bell</em></h1><div class="creditWindow"><div class="roll">'+people.map((p,i)=>(i===0?'<h2>Our class</h2>':i===students.length?'<h2>Our teachers</h2>':'')+'<div>'+esc(p.name)+'</div>').join('')+'</div></div><div class="row">'+action('pause','Pause credits','pill plain')+action('endNow','Skip to the end','link')+'</div><div id="lastWords" hidden>Second floor.<br>Last corner.<br>Beside the stairs.<br><br>There used to be a classroom there.<br><em>For us, it was home.</em><div class="pen">Once an APSian, always an APSian.</div><div class="row">'+link('batch','Back to our class','pill')+action('replay','Replay','link')+'</div>'+'</div></section>')
 const roll=$('.roll'),box=$('.creditWindow'),pause=$('#pause')
 const animation=roll.animate([{transform:'translateY('+(box.clientHeight*.18)+'px)'},{transform:'translateY(-100%)'}],{duration:people.length*1500,fill:'both'})
 function end(){animation.cancel();box.hidden=true;pause.parentElement.hidden=true;$('#lastWords').hidden=false;$('#lastWords a').focus({preventScroll:true})}
 if(reduce()){animation.cancel();box.style.overflow='auto';pause.hidden=true}
 animation.onfinish=end
 pause.onclick=()=>{if(animation.playState==='paused'){animation.play();pause.textContent='Pause credits'}else{animation.pause();pause.textContent='Resume credits'}}
 $('#endNow').onclick=end;$('#replay').onclick=finalBell
 cleanup.push(()=>animation.cancel())
}

function followClass(){
 const list=$('#list'),query=$('#find')
 if(!list||!book.stamps||demo)return
 let checking=false
 const sync=async()=>{
  if(checking||!list.isConnected||document.hidden||$('dialog').open)return
  checking=true
  try{
   const changes=await api('registerCheck',{value:book.stamps})
   if(!list.isConnected||$('dialog').open)return
   list.removeAttribute('data-offline')
   if(!changes.length)return
   const selected=document.activeElement?.dataset?.person
   const ids=new Set(book.photos)
   for(const update of changes){
    const student=students.find(x=>x.id===update.id)
    if(!student)continue
    const slot=100+Number(student.id.slice(4))
    student.profile=update.profile
    book.stamps[update.id]=update.stamp
    clearImageCache('slot:'+slot)
    if(update.photo)ids.add(slot);else ids.delete(slot)
   }
   book.photos=portraitIndex=[...ids]
   query.runNow()
   if(selected)document.querySelector('[data-person="'+selected+'"]')?.focus({preventScroll:true})
   list.removeAttribute('data-offline')
  }catch{list.dataset.offline='true'}finally{checking=false}
 }
 const tick=setInterval(sync,7000)
 document.addEventListener('visibilitychange',sync)
 $('dialog').addEventListener('close',sync)
 cleanup.push(()=>{clearInterval(tick);document.removeEventListener('visibilitychange',sync);$('dialog').removeEventListener('close',sync)})
}
