const sections={overview:['Overview','grid',''],passes:['People & QR','qr','batch'],home:['Homepage','house',''],faculty:['Teacher reports','user','teachers'],album:['Memories','photo','memories'],links:['Contact links','book','contact'],inbox:['Inbox','mail','contact'],albums:['Photo albums','photo','memories'],portraits:['Student photos','user','batch'],review:['Moderation','book','batch'],export:['Backups','grid','']}
sections.voices=['Student voices','book','voices']
sections.diary=['School diary','book','diary']
async function studio(initial){
 const tab=Object.hasOwn(sections,params.get('tab'))?params.get('tab'):'overview'
 const entries=Object.entries(sections)
 const jump=k=>'admin?tab='+k
 const [title,,target]=sections[tab]
 root.innerHTML='<div class="studio"><aside><h3>Yearbook admin</h3>'+entries.map(([k,[l,i]])=>link(jump(k),icon(i)+l,k===tab?'current':'')).join('')+'<hr>'+link('',icon('back')+' View website')+action('exit','Sign out','')+'</aside><section><div class="bar"><b>10 I / Admin</b>'+link(target,(target?'View page':'View website')+' ↗')+action('leave','Sign out','mobile link')+'</div><select class="mobile" aria-label="Manage" id="manage">'+entries.map(([k,[l]])=>'<option value="'+k+'" '+(k===tab?'selected':'')+'>'+l+'</option>').join('')+'</select><h1>'+title+'</h1><div id="tools" class="stack"></div></section></div>'
 $('#exit').onclick=$('#leave').onclick=logout
 $('#manage').onchange=e=>location.assign(go(jump(e.target.value)))
 const tools=$('#tools')
 if(tab==='home')return homepageEditor(tools,initial)
 if(tab==='diary')return diary(tools)
 if(tab==='voices')return reviewVoices(tools)
 if(tab==='portraits'){await studentPhotos(tools);return photoQueue(tools)}
 if(tab==='albums')return albumEditor(tools)
 if(tab==='review')return moderation(tools)
 if(tab==='export')return backup(tools)
 if(tab==='overview'){
  tools.innerHTML=tag(demo?'Offline sample':'Cloudflare D1 · Connected')+'<div class="grid">'+[['Students',students.length],['Teachers',teachers.length]].map(([k,n])=>'<div class="card stat"><b>'+n+'</b>'+k+'</div>').join('')+'</div><div class="card"><h3>What would you like to do?</h3>'+['Issue or revoke a pass','Change the cover','Grade, comment and update portraits','Edit photos, awards & farewell','Manage shared links','Read committee messages'].map((s,i)=>link(jump(entries[i+1][0]),'<div><b>'+entries[i+1][1][0]+'</b><small>'+s+'</small></div>'+icon('arrow'),'bar jump')).join('')+'</div>'
  tools.insertAdjacentHTML('beforeend','<div class="card">'+entries.slice(7).map(([k,[l]])=>link(jump(k),l+icon('arrow'),'bar jump')).join('')+'</div>')
  if(book.resetAt)tools.insertAdjacentHTML('afterbegin','<p id="resetDone" class="statusLine">Member passwords reset once · '+new Date(book.resetAt*1000).toLocaleDateString('en-IN')+' · Existing active cards work. New passwords chosen after the reset are kept.</p>')
 }else if(tab==='inbox'){
  const rows=await api('inbox')
  tools.innerHTML=rows.map(r=>'<article class="card"><b>'+esc(nameOf(r.sender))+'</b> · <small>'+new Date(r.sent<1e12?r.sent*1000:r.sent).toLocaleString('en-IN')+'</small><p class="written">'+esc(r.body)+'</p></article>').join('')||'No messages yet.'
 }else if(tab==='passes')await passes(tools)
 else{
  const sets={home:['Campus','Everyone in frame','The other side'],faculty:teachers.map(t=>t.name),album:scenes.map(a=>a[0])}
  let seq=0,selected=0
  const dirty=()=>!!tools.querySelector('[data-unsaved]')
  const beforeLeave=e=>{if(tools.isConnected&&dirty()){e.preventDefault();e.returnValue=''}}
  window.addEventListener('beforeunload',beforeLeave)
  cleanup.push(()=>window.removeEventListener('beforeunload',beforeLeave))
  function mark(node,yes){
   node.toggleAttribute('data-unsaved',yes)
   const badge=node.querySelector('.saveState')
   if(badge)badge.textContent=yes?'Unsaved changes':'Saved'
  }
  const allow=()=>!dirty()||confirm('Leave without saving these changes?')
  $('#manage').onchange=e=>{if(!allow()){e.target.value=tab;return}window.removeEventListener('beforeunload',beforeLeave);location.assign(go(jump(e.target.value)))}
  if(demo)root.onclick=e=>{if(e.target.closest('a')&&!allow())e.preventDefault()}
  
  tools.innerHTML=(tab==='links'?'':'<label>Choose a '+({home:'cover slide',faculty:'teacher',album:'gallery slot'})[tab]+'<select id="which">'+sets[tab].map((s,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(s)+'</option>').join('')+'</select></label>')+'<div class="stack" id="fields"></div>'
  async function show(i,keep=false){
   selected=i
   const n=++seq
   const slot=({home:10,faculty:21,album:30})[tab]+i
   const area=$('#fields'),forms=keep?$('#forms'):null
   if(!keep)area.innerHTML='Loading…'
   const img=slot?await api('image',{slot}):null
   if(seq!==n||!area.isConnected)return
   const fallback=tab==='home'&&i===0?'0.jpg':''
   area.innerHTML=(slot?'<article class="card stack"><h3>'+esc(sets[tab][i])+'</h3><img id="shot" alt="Selected photo" '+(img.src||fallback?'src="'+esc(img.src||fallback)+'"':'hidden')+'><label>Choose a photo<input id="file" type="file" accept="image/jpeg,image/png,image/webp"></label>'+(tab==='home'?'<label class="row"><input type="checkbox" id="pub" '+(img.access==='public'?'checked':'')+'>Visible to everyone on the homepage</label><small>When off, the uploaded photo is only visible after sign-in. Restoring the default makes the original public again.</small>':'<small>Visible to signed-in members only.</small>')+'<label class="row"><input type="checkbox" id="consent">I have permission to share this photo</label><div class="row">'+action('upload','Save photo')+(img.src&&!img.original?action('restore','Restore default','link'):'')+'</div></article>':'')+'<div class="stack" id="forms"></div>'
   if(slot){
    const article=area.querySelector('article')
    let src=img.src==='0.jpg'?'':img.src||''
    let revision=0
    article.insertAdjacentHTML('beforeend','<small class="saveState" role="status"></small>')
    if($('#pub'))$('#pub').onchange=()=>{$('#consent').checked=false;mark(article,true)}
    $('#file').addEventListener('change',()=>{mark(article,true);$('#consent').checked=false;if($('#pub'))$('#pub').checked=false})
    $('#file').onchange=async e=>{
     const f=e.target.files[0],b=$('#upload'),shot=$('#shot')
     if(!f)return
     const stamp=++revision;b.disabled=true;src='';let result=''
     try{
      const image=await createImageBitmap(f),c=document.createElement('canvas')
      for(const size of [1800,1350,1000,700]){
       const scale=Math.min(1,size/Math.max(image.width,image.height))
       c.width=image.width*scale;c.height=image.height*scale;c.getContext('2d').drawImage(image,0,0,c.width,c.height)
       result=c.toDataURL('image/jpeg',.83);if(result.length<440000)break
      }
      if(stamp!==revision)return
      src=result;if(src.length>=440000)throw Error()
      shot.src=src;shot.hidden=false
     }catch{if(stamp!==revision)return;src='';notify('Please choose a smaller JPEG or PNG.')}finally{if(stamp===revision)b.disabled=false}
    }
    async function save(value){
     if(n!==seq)return
     const select=$('#which');select.disabled=true
     const elements=Array.from(article.querySelectorAll('input,button'))
     elements.forEach(e=>e.disabled=true)
     try{await api('photo',{slot,value});notify('Photo updated');if(area.isConnected&&seq===n)await show(i,true)}finally{select.disabled=false;elements.forEach(e=>e.disabled=false)}
    }
    $('#upload').onclick=()=>src&&$('#consent').checked?save({src,public:!!$('#pub')?.checked,caption:sets[tab][i]}):notify('Select a photo and confirm permission.')
    if($('#restore'))$('#restore').onclick=()=>{if(confirm('Remove this upload?'))save(null)}
   }
   if(forms){
    $('#forms').replaceWith(forms)
    if(tab==='home')$('#shot').onload=$('#form2').oninput
    if(tab==='home')$('#form2').oninput()
    return
   }
   function editor(slot,label,fields){
    const source=slot===1?book.links:slot===2?cover:copy
    $('#forms').insertAdjacentHTML('beforeend','<form class="form card" id="form'+slot+'"><h3>'+label+'</h3>'+fields.map(([k,l,v='',type='text',max=500])=>field(k,l,source[k]||v,type,max)).join('')+submit('Save changes')+'</form>')
    const editorNode=$('#form'+slot)
    editorNode.insertAdjacentHTML('beforeend','<small class="saveState" role="status"></small>')
    editorNode.addEventListener('input',()=>mark(editorNode,true))
    form('#form'+slot,async value=>{
     await api('edit',{slot,value});Object.assign(source,value)
     mark(editorNode,JSON.stringify(value)!==JSON.stringify(Object.fromEntries(new FormData(editorNode))))
     notify('Saved. Open the page to see changes.')
    })
   }
   if(tab==='home'){
    editor(2,'Public homepage',[['title','Class title','Class 10 I','text',20],['tag','Batch label','Batch of 2026–27','text',48],['intro','School line','Army Public School, L.B.S. Marg, Lucknow','area',150]])
    liveCover();editor(3,'Members only',[['notice','Class announcement','','area']])
   }
   if(tab==='faculty'){
    editor(3,'Report card · '+esc(teachers[i].name),[...reportFields(i),['quote'+i,'Catchphrase',lessons[i][1],'area'],['memory'+i,'Our memory',lessons[i][2],'area']])
    const f=$('#form3')
    f.insertAdjacentHTML('beforeend','<details open><summary>Report preview</summary><div id="paper"></div></details>')
    f.oninput=()=>$('#paper').innerHTML=report(i,teachers[i],Object.fromEntries(new FormData(f)))
    f.oninput()
    $('.studio section .bar a').href=go('teachers?teacher='+i)
   }
   if(tab==='album')$('.studio section .bar a').href=go('memories?scene='+i)
   if(tab==='album')editor(3,'Memory page',[['photo'+i,'Scene title',scenes[i][0]],['heading'+i,'Handwritten line',scenes[i][1]],['scene'+i,'Short story',scenes[i][2],'area'],...awards.map((a,j)=>['award'+j,'Award '+(j+1),a]),['letter','Farewell letter',farewell,'area',2600]])
   if(tab==='links')editor(1,'Members only',[['email','Committee email','','email'],['group','Group invitation','','url'],['photos','Photo submissions','','url'],['album','Full album','','url']])
  }
  if($('#which'))$('#which').onchange=e=>{
   if(!allow()){e.target.value=selected;return}
   const i=Number(e.target.value)
   history.replaceState(null,'',go(jump(tab)+'&item='+i))
   show(i)
  }
  const initial=Math.min((sets[tab]?.length||1)-1,Math.max(0,parseInt(params.get('item')||params.get('teacher'))||0))
  if($('#which'))$('#which').value=initial
  await show(initial)
 }
}
async function passes(el){
 const data=await api('access')
 el.innerHTML='<p>Choose one person. A replacement QR cancels their old pass and sessions. Existing passwords stay the same. A valid QR opens the member’s account directly, so replace any lost or shared card.</p>'+search+'<div id="people" class="card"></div>'
 el.insertAdjacentHTML('afterbegin',action('bulk','Print QR passes in bulk','pill plain'));$('#bulk').onclick=()=>bulk(data,el)
 installActivation(el,data)
 filter('#find',q=>{
  $('#people').innerHTML=book.members.filter(p=>matches(p,q)).map(p=>{
   const a=data.find(a=>a.id===p.id)
   return '<button class="bar jump" style="width:100%;text-align:left" data-key="'+p.id+'"><div><b>'+esc(p.name)+'</b><small>'+p.id+' · '+(a?.active&&a.expires>Date.now()/1000?a.claimed?'Personal password':'Starter password':'Inactive')+'</small></div>'+icon('qr')+'</button>'
  }).join('')||'No matches.'
  all('[data-key]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.key,a=data.find(x=>x.id===id)
   popup(tag(id)+'<h3>'+esc(nameOf(id))+'</h3><p>Verify the recipient before sharing. New passes last one year.</p><div class="row">'+action('issue','Issue new QR')+action('revoke','Revoke','link')+action('recover','Reset forgotten password','link')+'</div>')
   $('#recover').onclick=()=>recover(id,el)
   $('#revoke').onclick=async()=>{if(demo)return notifyDemo();if(!confirm('Revoke this pass and all current sessions?'))return;await api('pass',{id,value:null});closeBox();await passes(el)}
   $('#issue').onclick=async e=>{
    if(demo)return notifyDemo()
    if(!confirm('Replace this person’s current pass?'))return
    const b=e.currentTarget;b.disabled=true
    try{
     const item=await passInfo(id,a.claimed)
     await api('pass',{id,value:item.digest})
     showTickets([item])
     await passes(el)
    }finally{b.disabled=false}
   }
  })
 })
}
function notifyDemo(){$('#modalError').textContent='Pass generation is available only on the live Worker.'}

// Homepage text and the selected slide are committed together.
async function homepageEditor(el,initial){
 let state=initial||await api('homeAdmin'),index=0,dirty=false,processing=false,writing=false
 const leave=e=>{if(dirty&&el.isConnected){e.preventDefault();e.returnValue=''}}
 window.addEventListener('beforeunload',leave)
 cleanup.push(()=>window.removeEventListener('beforeunload',leave))
 const free=()=>!processing&&!writing&&(!dirty||confirm('Discard these unpublished changes?'))
 $('#manage').onchange=e=>{if(!free()){e.target.value='home';return}dirty=false;location.assign('/admin?tab='+e.target.value)}
 function draw(message=''){
  const pic=state.slides[index],slot=10+index
  let selected=pic.src,changed=false
  el.innerHTML='<div class="statusLine" role="status" id="homeStatus"></div><div class="coverSlots">'+state.slides.slice(0,3).map((v,i)=>'<button type="button" aria-pressed="'+(i===index)+'" data-slot="'+i+'"><img alt="" src="'+esc(v.src)+'"><b>Slide '+(i+1)+'</b><small>'+(v.original?'Original':v.access==='public'?'Public':'Members only')+'</small></button>').join('')+'</div>'+
   '<form class="card form" id="publishForm"><h3>Slide '+(index+1)+'</h3><div class="tinyCover"><img alt="Cover preview" id="shot"><div><small></small><h2></h2><p></p></div></div>'+
   '<label>Replace this photo<input id="file" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
   '<label>Photo visibility<select id="audience"><option value="">Choose who can see the new photo</option><option value="public">Everyone on the homepage</option><option value="members">Signed-in members only</option></select></label>'+
   '<small id="scope"></small><label class="row" id="confirmPhoto" hidden><input id="consent" type="checkbox">I have permission to share this photo with the selected audience.</label>'+
   field('caption','Photo caption',pic.caption,'text',80)+
   '<label class="row"><input id="keepGroup" type="checkbox" '+(state.pref.keep===false?'':'checked')+'>Keep the original group photos alongside replacements</label><small>The original school and group photos are public assets. Turning this off hides extra slides only.</small>'+
   '<details><summary>Homepage title and announcement</summary>'+field('title','Title',state.cover.title||'Class 10 I','text',20)+field('tag','Batch label',state.cover.tag||'Batch of 2026–27','text',48)+field('intro','School line',state.cover.intro||'Army Public School, L.B.S. Marg, Lucknow','text',120)+field('notice','Members-only announcement',copy.notice||'','area',500)+'</details>'+
   '<div class="row"><button class="pill" id="publish">Publish changes</button><a href="/?slide='+slot+'" class="link" target="_blank" rel="noopener">View saved slide ↗</a></div><small role="status" id="result"></small><div class="row">'+(!pic.original?action('restore','Restore original','link'):'')+(state.backups.includes(slot)?action('undoCover','Undo last photo change','link'):'')+'</div></form>'
  const f=$('#publishForm'),aud=$('#audience'),caption=f.elements.caption,check=$('#consent'),file=$('#file'),status=$('#homeStatus'),result=$('#result'),btn=$('#publish')
  function tell(text){status.textContent=result.textContent=text}
  function preview(){
   const v=Object.fromEntries(new FormData(f))
   $('.tinyCover h2').textContent=(v.title||'Class 10 I')+' Yearbook'
   $('.tinyCover small').textContent=v.tag
   $('.tinyCover p').textContent=v.intro
   $('#scope').textContent=aud.value==='members'?'Guests see the original photo. Your upload stays inside the class.':aud.value==='public'?'Anyone visiting the site can see this photo.':'Choose an audience before publishing.'
   $('#confirmPhoto').hidden=!changed
   check.required=changed
   btn.textContent=changed?(aud.value==='members'?'Save for members':'Publish photo & changes'):'Publish changes'
  }
  function pending(){dirty=true;tell('Unpublished changes · Save before switching slides.');preview()}
  aud.value=pic.access
  aud.disabled=caption.disabled=pic.original
  $('#shot').src=selected
  tell(message||'Connected · Select a slide to edit.');preview()
  el.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{if(free()){dirty=false;index=+b.dataset.slot;draw()}})
  f.oninput=e=>{if(e.target===file)return;if(e.target===caption||e.target===aud){changed=true;check.checked=false}pending()}
  aud.onchange=()=>{changed=true;check.checked=false;pending()}
  file.onchange=async()=>{
   const image=file.files[0]
   if(!image)return
   processing=true;dirty=true;btn.disabled=file.disabled=true
   tell('Preparing photo…')
   try{
    selected=await jpeg(image,1800)
    if(!el.isConnected)return
    changed=true;aud.disabled=caption.disabled=false
    aud.value='';check.checked=false;$('#shot').src=selected
    pending();tell('Preview only · Choose visibility and confirm permission, then publish.')
   }catch(e){tell('Photo could not be prepared. Try a JPEG, PNG or WebP. Previous photo retained.');file.value=''}
   finally{processing=false;btn.disabled=file.disabled=false}
  }
  async function save(action){
   if(processing||writing)return
   if(action!=='save'&&(dirty||!confirm(action==='undo'?'Restore the previous photo and its previous visibility?':'Restore the public original?'))){if(dirty)tell('Publish your changes or reload before restoring.');return}
   if(action==='save'&&changed&&(!aud.value||!check.checked)){tell('Choose an audience and confirm permission.');aud.focus();return}
   const data=Object.fromEntries(new FormData(f))
   const photo=action!=='save'?{action}:changed?{action:'replace',src:selected,caption:data.caption,access:aud.value,consent:check.checked}:null
   writing=true;btn.disabled=true;f.inert=true;tell('Saving to the yearbook…')
   let saved=false
   try{
    const response=await api('publishHome',{slot,value:{revision:state.pref.revision||'',cover:{title:data.title,tag:data.tag,intro:data.intro},keep:$('#keepGroup').checked,notice:data.notice,photo}})
    saved=true;dirty=false;copy.notice=data.notice
    try{localStorage.setItem('bell-home-update',response.revision)}catch{}
    const next=await api('homeAdmin')
    if(next.pref.revision!==response.revision||photo?.action==='replace'&&(next.slides[index].src!==selected||next.slides[index].access!==aud.value))throw Error('Another change was detected. Reload and check this slide.')
    state=next;cover=next.cover
    draw('Saved and verified · Slide '+(index+1)+(next.slides[index].access==='public'?' is public.':' is visible to members only.'))
   }catch(e){tell((saved?'Saved but could not verify. Reload before editing again. ':'Save failed. ')+e.message);if(saved)btn.disabled=true}
   finally{writing=false;f.inert=false;if(!saved)btn.disabled=false}
  }
  f.onsubmit=e=>{e.preventDefault();save('save')}
  if($('#restore'))$('#restore').onclick=()=>save('original')
  if($('#undoCover'))$('#undoCover').onclick=()=>save('undo')
 }
 draw()
}
