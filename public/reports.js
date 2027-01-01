const rubrics=[
 ['Knowing when we need a pep talk','Reading our answers without giving up','Making 44 kids feel understood','Ma’am, even after the worst paper, you called us “mere bacche”. That’s the part we’re taking with us.'],
 ['Questions that follow us home','Dropping in from 10 H','Staffroom friendship','One visit and we were back at the last line of Bholi, trying to work it out together.'],
 ['Spotting creative answers','Comic timing','Giving us a second try','Sir, we finally understand. “Kuch bhi” still has to be from the chapter.'],
 ['Predicting test-day attendance','Turning revision into a quiz','Remembering our study hours','Sir, you knew who was missing before you opened the register. We owe you a full house for one quiz.'],
 ['Spotting a bottle from the board','Getting us to draw mind maps','Making geography stick','Ma’am, we can still hear “Paani neeche rakho” every time a bottle lands on a desk.'],
 ['Finding just the right PYQ','Making us underline keywords','Clearing last-minute doubts','Sir, somewhere between “kal copy” and that last PYQ, Chemistry started making sense.'],
 ['Making Physics feel like games','Getting us to practise numericals','Keeping hope alive with “agli baar”','Sir, we asked for games before you could say “Copy nikalo”. Thank you for always hearing us out.'],
 ['Explaining the Confusion Matrix','Making Bag of Words memorable','Answering “Sir?” with a smiling “Haan, sir!”','Sir, if we made a Bag of Words for 10 I, “Sir”, “games” and “please” would be right on top.'],
 ['Catching answers to the wrong question','Making room for a sales pitch','Getting us to speak up','Ma’am, if the Marketing half ever needs a product to pitch, we’ve got one. One extra games period.']
]
const defaultMarks=['A+','10/10','∞']
const teacherSlotIndex=p=>{const n=Number(String(p?.id||'').slice(2))-1;return Number.isInteger(n)&&n>=0&&n<rubrics.length?n:0}
const reportFields=i=>rubrics[i].slice(0,3).flatMap((r,j)=>[['skill'+i+j,'Criterion '+(j+1),r,'text',75],['mark'+i+j,'Grade '+(j+1),defaultMarks[j],'text',14]]).concat([['remark'+i,'Class remarks',rubrics[i][3],'area',450],['signed'+i,'Signed by','Class 10 I','text',60]])
const illustration=(type)=>'<div class="sketch '+type+'"><img src="art.webp" alt="" decoding="async"></div>'
const spread=(type,k,title,desc)=>'<div class="spread"><div>'+tag(k)+'<h1>'+title+'</h1><p>'+esc(desc)+'</p></div>'+illustration(type)+'</div>'
function report(i,p,values){
 const idx=p?teacherSlotIndex(p):i
 const val=(k,d)=>esc(values[k+idx]||d)
 return '<div class="record"><div class="recordtop"><b>Student report on teaching</b><span>2026–27 &nbsp; / &nbsp; 0'+(idx+1)+'</span></div><div class="subject">'+tag(lessons[idx][0])+'<h2>'+esc(p.name)+'</h2></div><table><thead><tr><th>What we noticed</th><th>Grade</th></tr></thead><tbody>'+rubrics[idx].slice(0,3).map((s,j)=>'<tr><td>'+esc(values['skill'+idx+j]||s)+'</td><td>'+esc(values['mark'+idx+j]||defaultMarks[j])+'</td></tr>').join('')+'</tbody></table><div class="remarks">'+tag('Remarks from the class')+'<p class="written">'+val('remark',rubrics[idx][3])+'</p></div><div class="signoff"><span>Signed with love,</span><strong>'+val('signed','Class 10 I')+'</strong></div></div>'
}
async function faculty(){
 let index=Math.min(teachers.length-1,Math.max(0,Number.parseInt(params.get('teacher'))||0))
 shell(spread('deskart','Chapter 02 · Faculty','This time, <em>we grade.</em>','Nine teachers. Forty-four examiners. Full marks for putting up with us.')+'<div class="switcher"><button type="button" class="round plain" id="prevTeacher" aria-label="Previous teacher">'+icon('back')+'</button><select aria-label="Choose teacher" id="tchoice">'+teachers.map((p,i)=>'<option value="'+i+'">0'+(i+1)+' · '+esc(p.name)+'</option>').join('')+'</select><button type="button" class="round plain" id="nextTeacher" aria-label="Next teacher">'+icon('arrow')+'</button><button type="button" id="print" class="link">Print report</button></div><div id="report" aria-live="polite"></div><div id="teacherLetter"></div><div class="facultyIndex">'+tag('Faculty register · select a teacher')+'<div id="staff"></div></div><p class="muted">A farewell tribute from Class 10 I. For fun only. &nbsp; · &nbsp; The Trivedi Trio — Ajay Sir, Himanshu Sir &amp; Abhishek Sir.</p>')
 if(!teachers.length){$('#report').textContent='No teachers added yet.';return}
 const photos={},failed={}
 $('#staff').innerHTML=teachers.map((p,i)=>'<button type="button" data-staff="'+i+'"><span class="avatar">'+initials(p.name)+'</span><b>'+esc(p.name)+'</b><small>'+esc(lessons[teacherSlotIndex(p)][0])+'</small></button>').join('')
 async function retryTeacherPhoto(i){
  const p=teachers[i],ti=teacherSlotIndex(p),slot=21+ti
  clearImageCache('slot:'+slot)
  delete failed[i]
  portrait(i)
  try{
   const r=await cachedImage(slot)
   if(r.src){
    photos[i]=r.src
    const btn=document.querySelector('[data-staff="'+i+'"]')
    const av=btn?.querySelector('.avatar')
    if(av)av.outerHTML='<img class="avatar" alt="" src="'+esc(r.src)+'">'
   }
  }catch{failed[i]=true}
  portrait(i)
 }
 function portrait(i){
  const el=$('#face'+i)
  if(!el)return
  if(photos[i]){
   el.innerHTML='<img alt="'+esc(teachers[i].name)+'" src="'+esc(photos[i])+'">'
   const im=el.querySelector('img')
   if(im)im.onerror=()=>{delete photos[i];failed[i]=true;portrait(i)}
  }else if(failed[i]){
   el.innerHTML='<div class="photoFallback"><span>'+initials(teachers[i].name)+'</span><button type="button" class="link retryPhotoBtn">Retry photo</button></div>'
   el.querySelector('.retryPhotoBtn').onclick=()=>retryTeacherPhoto(i)
  }
 }
 function select(i){
  index=(i+teachers.length)%teachers.length;i=index
  const p=teachers[i],ti=teacherSlotIndex(p)
  $('#tchoice').value=i
  $('#report').innerHTML='<article class="folio"><div class="teacherSide"><div class="staffphoto" id="face'+i+'"><span>'+initials(p.name)+'</span></div><blockquote>“'+esc(copy['quote'+ti]||lessons[ti][1])+'”</blockquote><p>'+esc(copy['memory'+ti]||lessons[ti][2])+'</p></div>'+report(ti,p,copy)+'</article>'
  portrait(i)
  $('.record .subject').insertAdjacentHTML('afterbegin',subjectIcon(ti))
  $('#teacherLetter').innerHTML=(notesFor(p.id)||'')+(admin()?link('admin?tab=faculty&teacher='+i,'Edit this report →','link'):'')
  if(user.id.startsWith('stu_')){
   $('#teacherLetter').insertAdjacentHTML('beforeend',action('suggest','Suggest a remark for this report','pill plain'))
   $('#suggest').onclick=()=>{
    popup(tag('For the committee')+'<h3>'+esc(p.name)+'</h3><p>Share a line or a funny grade. The committee will see your name and choose what to publish.</p><form class="form" id="suggestion">'+field('text','My suggestion','','area',450)+submit('Send to committee')+'</form>')
    form('#suggestion',async d=>{
     if(!d.text.trim())throw Error('Write a suggestion first.')
     await api('message',{value:'Report card · '+p.name+' ('+p.id+')\n'+d.text.trim()})
     closeBox();notify('Sent to the committee')
    })
   }
  }
  $('#teacherLetter').insertAdjacentHTML('beforeend','<div id="thanks"></div>')
  if(isStudent()){
   $('#thanks').insertAdjacentHTML('beforebegin','<div class="sendChoice">'+tag('For '+p.name)+'<div class="row">'+link('inbox?to='+p.id,'Private message '+icon('mail'),'pill')+action('goThanks','Class thank-you','pill plain')+'</div><small>Private messages stay between you and this teacher.</small></div>')
   $('#goThanks').onclick=()=>$('#appreciate textarea')?.focus()
  }
  const panel=$('#thanks')
  messages(p.id,panel).then(()=>{
   if(!panel.isConnected||!isStudent())return
   const form=panel.querySelector('form')
   if(form)panel.querySelector('.messages h2').after(form)
   if(params.get('write')==='1'){
    const jump=$('.sendChoice')
    if(jump&&!$('#recipient')){
     jump.insertAdjacentHTML('afterbegin','<label>Choose teacher<select id="recipient">'+teachers.map((x,n)=>'<option value="'+n+'">'+esc(x.name)+'</option>').join('')+'</select></label>')
     $('#recipient').value=i
     $('#recipient').onchange=e=>select(+e.target.value)
     jump.scrollIntoView({block:'start'})
    }
   }
  }).catch(fail)
  all('[data-staff]').forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
 }
 $('#prevTeacher').onclick=()=>select(index-1);$('#nextTeacher').onclick=()=>select(index+1)
 $('#tchoice').onchange=e=>select(+e.target.value)
 $('#print').insertAdjacentHTML('beforebegin',action('pdf','Save PDF','pill'))
 $('#pdf').onclick=async()=>{
  const b=$('#pdf'),p=teachers[index],ti=teacherSlotIndex(p)
  b.disabled=true
  try{
   if(!photos[index]){const r=await cachedImage(21+ti).catch(()=>({}));if(r.src)photos[index]=r.src}
   await saveReport(ti,p,photos[index])
  }finally{b.disabled=false}
 }
 $('#print').onclick=()=>window.print()
 all('[data-staff]').forEach(b=>b.onclick=()=>{select(+b.dataset.staff);$('.switcher').scrollIntoView({block:'start'})})
 select(index)
 $('.facultyIndex').insertAdjacentHTML('beforebegin','<aside class="besties">'+tag('Official staffroom besties')+'<h2>'+esc(teachers[0]?.name)+' <em>&amp;</em> '+esc(teachers[1]?.name)+'</h2><p>10 I brought the coffee jokes. 10 H sent a question about Bholi. Between the two of them, English followed us right out into the corridor.</p><div class="row">'+action('firstT','Class 10 I ↗','link')+action('secondT','Class 10 H ↗','link')+'</div></aside>')
 for(const [k,n] of [['firstT',0],['secondT',1]])$('#'+k).onclick=()=>{select(n);$('.switcher').scrollIntoView()}
 const slots=teachers.map(p=>21+teacherSlotIndex(p))
 try{
  const batch=await cachedImages(slots)
  all('[data-staff]').forEach((b,i)=>{
   const photo=batch[slots[i]]
   if(photo?.src&&b.isConnected){
    photos[i]=photo.src
    const av=b.querySelector('.avatar')
    if(av)av.outerHTML='<img class="avatar" alt="" src="'+esc(photo.src)+'">'
    portrait(i)
   }
  })
 }catch{
  teachers.forEach((_,i)=>{failed[i]=true})
  portrait(index)
 }
}
