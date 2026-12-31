const sections={overview:['Overview','grid',''],passes:['People & QR','qr','batch'],home:['Homepage','house',''],faculty:['Teacher reports','user','teachers'],album:['Memories','photo','memories'],links:['Contact links','book','contact'],inbox:['Inbox','mail','contact'],albums:['Photo albums','photo','memories'],portraits:['Student photos','user','batch'],review:['Moderation','book','batch'],export:['Backups','grid','']}
async function studio(){
 const tab=Object.hasOwn(sections,params.get('tab'))?params.get('tab'):'overview'
 const entries=Object.entries(sections)
 const jump=k=>'admin?tab='+k
 const [title,,target]=sections[tab]
 root.innerHTML='<div class="studio"><aside><h3>Yearbook admin</h3>'+entries.map(([k,[l,i]])=>link(jump(k),icon(i)+l,k===tab?'current':'')).join('')+'<hr>'+link('',icon('back')+' View website')+action('exit','Sign out','')+'</aside><section><div class="bar"><b>10 I / Admin</b>'+link(target,(target?'View page':'View website')+' ↗')+action('leave','Sign out','mobile link')+'</div><select class="mobile" aria-label="Manage" id="manage">'+entries.map(([k,[l]])=>'<option value="'+k+'" '+(k===tab?'selected':'')+'>'+l+'</option>').join('')+'</select><h1>'+title+'</h1><div id="tools" class="stack"></div></section></div>'
 $('#exit').onclick=$('#leave').onclick=logout
 $('#manage').onchange=e=>location.assign(go(jump(e.target.value)))
 const tools=$('#tools')
 if(tab==='portraits')return studentPhotos(tools)
 if(tab==='albums')return albumEditor(tools)
 if(tab==='review')return moderation(tools)
 if(tab==='export')return backup(tools)
 if(tab==='overview'){
  tools.innerHTML=tag(demo?'Offline sample':'Cloudflare D1 · Connected')+'<div class="grid">'+[['Students',students.length],['Teachers',teachers.length]].map(([k,n])=>'<div class="card stat"><b>'+n+'</b>'+k+'</div>').join('')+'</div><div class="card"><h3>What would you like to do?</h3>'+['Issue or revoke a pass','Change the cover','Grade, comment and update portraits','Edit photos, awards & farewell','Manage shared links','Read committee messages'].map((s,i)=>link(jump(entries[i+1][0]),'<div><b>'+entries[i+1][1][0]+'</b><small>'+s+'</small></div>'+icon('arrow'),'bar jump')).join('')+'</div>'
  tools.insertAdjacentHTML('beforeend','<div class="card">'+entries.slice(7).map(([k,[l]])=>link(jump(k),l+icon('arrow'),'bar jump')).join('')+'</div>')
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
    if($('#pub'))$('#pub').onchange=()=>mark(article,true)
    $('#file').addEventListener('change',()=>{mark(article,true);$('#consent').checked=false})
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
 el.innerHTML='<p>Choose one person. A replacement QR cancels their old pass and sessions. Existing passwords stay the same.</p>'+search+'<div id="people" class="card"></div>'
 el.insertAdjacentHTML('afterbegin',action('bulk','Print QR passes in bulk','pill plain'));$('#bulk').onclick=()=>bulk(data,el)
 filter('#find',q=>{
  $('#people').innerHTML=book.members.filter(p=>matches(p,q)).map(p=>{
   const a=data.find(a=>a.id===p.id)
   return '<button class="bar jump" style="width:100%;text-align:left" data-key="'+p.id+'"><div><b>'+esc(p.name)+'</b><small>'+p.id+' · '+(a?.active&&a.expires>Date.now()/1000?a.claimed?'Active':'Waiting for first login':'Inactive')+'</small></div>'+icon('qr')+'</button>'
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
     const temp=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x%32]).join('')
     const key=await temporary(id,temp)
     const png=await PassQR.toDataURL(location.origin+'/#k='+key,{width:520,margin:4})
     await api('pass',{id,value:hex(await hash(key))})
     popup(tag(id)+'<h3>'+esc(nameOf(id))+'</h3><img width="260" src="'+png+'" alt="QR"><p>'+(a.claimed?'Use your existing password.':'Temporary password · <b>'+temp+'</b>')+'</p><a href="'+png+'" download="'+id+'.png" class="pill">Download QR</a><p>Share privately. This screen appears once.</p>')
     await passes(el)
    }finally{b.disabled=false}
   }
  })
 })
}
function notifyDemo(){$('#modalError').textContent='Pass generation is available only on the live Worker.'}
