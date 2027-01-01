// The member page uses the same profile, letters and signed contributions as Our Class.
function studentDesk(person){
 const notes=book.notes.filter(n=>n.published&&(n.target===person.id||n.target==='batch'))
 notes.sort((a,b)=>Number(a.target==='batch')-Number(b.target==='batch'))
 const menu=(symbol,text)=>'<span>'+icon(symbol)+'</span>'+text
 shell(`<div class="sheet studentDesk">
  <section class="identity">
   <button id="avatarButton" type="button" aria-label="Edit profile photo"><span id="myAvatar">${initials(person.name)}</span><span class="lens">${icon('photo')}</span></button>
   <div>${tag('My desk · Class 10 I')}<h1>${esc(person.name)}</h1>
    <button class="link" type="button" id="editIdentity">Edit profile</button>
    <button class="link" type="button" id="accountJump">Privacy &amp; account ↓</button>
   </div>
  </section>
  ${copy.notice?'<p class="classNotice">'+esc(copy.notice)+'</p>':''}
  <section class="writeBar" aria-label="Quick actions">
   ${link('diary?compose=1',menu('photo','Add story'))}
   ${action('writeThought',menu('book','My thought'),'')}
   ${link('teachers?write=1',menu('mail','Thank a teacher'))}
   ${link('batch',menu('user','Classmates'))}
  </section>
  <div class="deskLinks">
   ${link('inbox','Private messages <span id="deskUnread"></span>↗','link')}
   ${action('letterJump','My letters · '+notes.length,'link')}
   ${link('diary?mine=1','My contributions ↗','link')}
   ${link('recess','Lunch break ↗','link')}
   ${action('myPage','My yearbook PDF ↗','link')}
  </div>
  <section class="deskForms">
   <details id="deskEdit"><summary>Nickname &amp; profile</summary>
    <form id="edit" class="form">
     <small id="profileDraftHint">Your saved profile appears in Our Class for signed-in members.</small>
     ${Object.entries(profileFields).map(([k,l])=>field(k,l,person.profile[k],['thought','memory'].includes(k)?'area':'text',750)).join('')}
     ${submit('Save profile')}
    </form>
   </details>
   <details id="friendStories"><summary>Stories &amp; nicknames from friends</summary><section></section></details>
  </section>
  <section id="myLetters" tabindex="-1">
   ${tag('Chapter 04 · From your teachers')}<h2>My letters</h2>
   ${notes.map(n=>'<details class="letterNote privateArea"><summary><small>'+esc(n.target==='batch'?'To the batch':'For you only')+'</small>'+esc(nameOf(n.author))+'</summary><p class="written">'+esc(n.body)+'</p></details>').join('')||'<p>Your teachers’ letters will appear here. Personal letters stay between you and your teacher.</p>'}
  </section>
  <section id="myAccount" tabindex="-1">${tag('Privacy & account')}
   <div class="privacySummary card">
    <h3>Your privacy at a glance</h3>
    <ul>
     <li><b>Private in the app</b> · Only you and the teacher can read your personal letters and conversations here. Database operators can access stored data.</li>
     <li><b>Class only:</b> Your profile, portrait, and “Our class” posts are visible only to signed-in members of 10 I.</li>
     <li><b>Photo safety:</b> Uploaded photos are re-encoded on your device to strip GPS location and camera EXIF data before saving.</li>
     <li><b>Shared device protection:</b> Tap the shield icon in the header (or press <code>Alt+L</code>) to cover the screen. Sign out before leaving a shared device.</li>
    </ul>
   </div>
  </section>
 </div>`)
 securityDesk()
 const account=$('.secureDesk')
 if(account)$('#myAccount .privacySummary').before(account)
 api('chatList').then(list=>{
  const total=list.reduce((s,x)=>s+(x.unread||0),0)
  const el=$('#deskUnread')
  if(el&&total>0)el.innerHTML='<span class="unreadBadge">'+total+'</span> '
 }).catch(()=>{})
 function reveal(el){
  if(el.matches('details'))el.open=true
  el.scrollIntoView({block:'start'})
  const target=el.querySelector('input,textarea')||el
  target.focus({preventScroll:true})
 }
 $('#accountJump').onclick=()=>reveal($('#myAccount'))
 $('#letterJump').onclick=()=>reveal($('#myLetters'))
 $('#editIdentity').onclick=()=>reveal($('#deskEdit'))
 $('#myPage').onclick=studentBook
 const voices=voiceEditor()
 const voice=$('#myVoice')
 if(voice){
  $('#deskEdit').after(voice)
  voice.setAttribute('aria-busy','true')
 }
 $('#writeThought').onclick=async()=>{try{await voices}catch{};if(voice?.isConnected)reveal(voice)}
 voices.then(()=>voice?.removeAttribute('aria-busy')).catch(e=>{
  voice?.removeAttribute('aria-busy')
  fail(e)
 })
 const stories=$('#friendStories')
 friends(stories.querySelector('section'),person.id,stories).catch(fail)
 const profileForm=$('#edit'),draftKey='bell_draft_profile_'+person.id
 migrateDraft(draftKey)
 let profileDirty=false
 try{
  const saved=JSON.parse(sessionStorage.getItem(draftKey)||'null')
  if(saved){
   for(const [k,v] of Object.entries(saved))if(profileForm.elements[k]&&v!==(person.profile[k]||'')){profileForm.elements[k].value=v;profileDirty=true}
   if(profileDirty)$('#profileDraftHint').textContent='Unsaved profile draft restored from this device.'
  }
 }catch{}
 profileForm.oninput=()=>{
  profileDirty=true
  try{sessionStorage.setItem(draftKey,JSON.stringify(Object.fromEntries(new FormData(profileForm))))}catch{}
 }
 const beforeLeave=e=>{if(profileDirty&&profileForm.isConnected){e.preventDefault();e.returnValue=''}}
 window.addEventListener('beforeunload',beforeLeave)
 cleanup.push(()=>window.removeEventListener('beforeunload',beforeLeave))
 form('#edit',async value=>{
  await api('profile',{value})
  Object.assign(person.profile,Object.fromEntries(Object.entries(value).map(([k,v])=>[k,v.trim()])))
  profileDirty=false
  try{sessionStorage.removeItem(draftKey)}catch{}
  $('#profileDraftHint').textContent='Your saved profile appears in Our Class for signed-in members.'
  $('#deskEdit').open=false
  notify('Your class profile is updated.')
 })
 personalPhoto(person)
}

function personalPhoto(person){
 const avatar=$('#myAvatar'),button=$('#avatarButton'),slot=100+Number(person.id.slice(4))
 let src='',version=0
 function show(image){
  src=image
  avatar.innerHTML=image?'<img alt="" src="'+esc(image)+'">':initials(person.name)
 }
 cachedImage(slot).then(r=>{
  if(version===0&&avatar.isConnected){
   show(r.src)
   if(src&&$('#removePortrait'))$('#removePortrait').hidden=false
  }
 }).catch(fail)
 button.onclick=()=>{
  popup(`${tag('My desk')}<h3>Profile photo</h3>
  <form class="form" id="minePic">
   <small>Choose a photo of yourself. Location/EXIF metadata is stripped automatically. It will appear immediately for signed-in members.</small>
   <label>Photo<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
   <div id="deskCrop" hidden>
    <canvas aria-label="Crop preview" width="720" height="720"></canvas>
    <small>Drag the picture to centre your face.</small>
    <label>Zoom<input type="range" min="1" max="3" value="1" step=".01" id="picZoom"></label>
    <label>Horizontal position<input type="range" min="-100" max="100" value="0" id="picX"></label>
    <label>Vertical position<input type="range" min="-100" max="100" value="0" id="picY"></label>
   </div>
   <button type="submit" class="pill" disabled>Use this photo</button>
   <button type="button" class="link" id="removePortrait" ${src?'':'hidden'}>Remove current photo</button>
  </form>`)
  const f=$('#minePic'),canvas=f.querySelector('canvas'),ctx=canvas.getContext('2d')
  const zoom=$('#picZoom'),x=$('#picX'),y=$('#picY'),pick=f.elements.file
  const save=f.querySelector('[type=submit]'),remove=$('#removePortrait')
  let img,dragging,stamp=0,dx=0,dy=0
  const draw=()=>{
   if(!img)return
   const scale=720/Math.min(img.width,img.height)*Number(zoom.value)
   const w=img.width*scale,h=img.height*scale
   dx=(w-720)/2;dy=(h-720)/2
   ctx.fillStyle='#fff';ctx.fillRect(0,0,720,720)
   ctx.drawImage(img,dx*(x.value/100-1),dy*(y.value/100-1),w,h)
  }
  for(const slider of [zoom,x,y])slider.oninput=draw
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   dragging=[e.clientX,e.clientY,Number(x.value),Number(y.value)]
  }
  canvas.onpointermove=e=>{
   if(!dragging)return
   const [a,b,c,d]=dragging
   if(dx)x.value=c+(e.clientX-a)*72000/(canvas.clientWidth*dx)
   if(dy)y.value=d+(e.clientY-b)*72000/(canvas.clientHeight*dy)
   draw()
  }
  canvas.onlostpointercapture=()=>{dragging=null}
  pick.onchange=async()=>{
   const file=pick.files[0],seq=++stamp
   save.disabled=true;$('#deskCrop').hidden=true;$('#modalError').textContent=''
   if(!file)return
   try{
    const image=await createImageBitmap(file)
    if(seq!==stamp||!f.isConnected){image.close();return}
    img?.close();img=image
    zoom.value=1;x.value=y.value=0
    $('#deskCrop').hidden=false;draw();save.disabled=false
   }catch{fail(Error('Couldn’t read that photo. Try a JPEG, PNG or WebP.'))}
  }
  $('dialog').addEventListener('close',()=>{++stamp;img?.close()},{once:true})
  async function update(value){
   if(f.inert)return
   f.inert=true
   try{
    await api('ownPhoto',{value});clearImageCache('slot:'+slot);++version;show(value)
    if(f.isConnected)closeBox()
    notify(value?'Photo saved · Visible to signed-in members only':'Photo removed from Our Class')
   }finally{f.inert=false}
  }
  remove.onclick=()=>{if(confirm('Remove your photo from Our Class?'))return update(null)}
  form('#minePic',async()=>{
   if(!img)throw Error('Choose a photo first.')
   for(const quality of [.88,.76,.60,.46]){
    const encoded=canvas.toDataURL('image/jpeg',quality)
    if(encoded.length<440000)return update(encoded)
   }
   throw Error('Try a different photo.')
  })
 }
}
