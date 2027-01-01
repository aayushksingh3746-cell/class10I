function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function jpeg(file,max=1440){
 const img=await createImageBitmap(file),c=document.createElement('canvas')
 try{
  for(const size of [...new Set([max,Math.min(max,1100),Math.min(max,820),Math.min(max,600),420])]){
   const f=Math.min(1,size/Math.max(img.width,img.height));c.width=img.width*f;c.height=img.height*f
   c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   const src=c.toDataURL('image/jpeg',.84)
   if(src.length<(max<=900?115000:235000)||size===420&&src.length<440000)return src
  }
  throw Error('Try a smaller image.')
 }finally{img.close()}
}
const consent='<label class="row"><input type="checkbox" required>Permission confirmed for sharing with the batch</label>'
const uploadField='<input type="file" name="file" accept="image/png,image/jpeg,image/webp" required>'
async function studentPhotos(el){
 el.innerHTML='<label>Choose student<select id="pickStudent">'+students.map(p=>'<option value="'+p.id+'">'+esc(p.name)+' · '+p.id+'</option>').join('')+'</select></label><div id="selectedPhoto"></div>'
 const select=$('#pickStudent')
 async function show(){
  const id=select.value,slot=100+Number(id.slice(4)),photo=await cachedImage(slot)
  if(id!==select.value||!select.isConnected)return
  $('#selectedPhoto').innerHTML='<form class="card form" id="pic"><h3>'+esc(nameOf(id))+'</h3>'+(photo.src?'<img alt="Portrait" src="'+esc(photo.src)+'">'+action('drop','Remove portrait','link'):'')+uploadField+consent+submit('Save portrait')+'</form>'
  async function save(value){await api('portrait',{id,slot:1,value});clearImageCache('slot:'+slot);notify('Updated '+nameOf(id));await show()}
  form('#pic',async d=>save(await jpeg(d.file,900)))
  if($('#drop'))$('#drop').onclick=()=>{if(confirm('Remove the portrait for '+nameOf(id)+'?'))save(null)}
 }
 select.onchange=show;await show()
}
async function albumEditor(el){
 const rows=await api('albums')
 el.innerHTML='<form id="createFrame" class="form card"><h3>Add to an album</h3><label>Choose or name an album<input list="names" name="album" required maxlength="60"></label><datalist id="names">'+Array.from(new Set(rows.map(a=>a.album))).map(a=>'<option value="'+esc(a)+'">').join('')+'</datalist>'+field('title','Photo title','','text',90)+field('caption','Caption','','area')+uploadField+consent+submit('Publish photo')+'</form><div class="card">'+(rows.map(r=>'<div class="bar jump"><div><b>'+esc(r.album)+'</b>'+esc(r.title)+'</div>'+action('remove'+r.ref,'Remove','link')+'</div>').join('')||'Published albums will appear on Memories.')+'</div>'
 form('#createFrame',async d=>{if(!d.title.trim()||!d.album.trim())return notify('Enter an album and title');await api('addFrame',{value:{title:d.title,caption:d.caption,album:d.album,src:await jpeg(d.file)}});await albumEditor(el);notify('Published to Memories')})
 rows.forEach(r=>document.getElementById('remove'+r.ref).onclick=async()=>{if(confirm('Remove this photo?')){await api('deleteFrame',{id:r.ref});clearImageCache('frame:'+r.ref);await albumEditor(el)}})
}
async function albumView(el){
 const rows=await api('albums')
 if(!rows.length||!el.isConnected)return
 const names=Array.from(new Set(rows.map(a=>a.album)))
 el.innerHTML='<div class="bar"><h2>Class albums</h2><select class="search" aria-label="Album">'+names.map(a=>'<option>'+esc(a)+'</option>').join('')+'</select></div><div class="gallery grid"></div>'
 const pick=el.querySelector('select')
 let obs=null
 cleanup.push(()=>obs?.disconnect())
 function render(){
  obs?.disconnect()
  const chosen=rows.filter(r=>r.album===pick.value)
  el.querySelector('.gallery').innerHTML=chosen.map(r=>'<button type="button"><img alt="" loading="lazy"><b>'+esc(r.title)+'</b><br>'+esc(r.caption)+'</button>').join('')
  obs=new IntersectionObserver(events=>events.forEach(async e=>{
   const b=e.target;if(!e.isIntersecting)return;obs.unobserve(b)
   const r=chosen[+b.dataset.index],pic=await cachedFrame(r.ref).catch(()=>({}))
   if(!pic.src||!b.isConnected)return
   b.querySelector('img').src=pic.src
   b.onclick=()=>popup('<img alt="" src="'+esc(pic.src)+'"><p>'+esc(r.caption||r.title)+'</p>',true)
  }))
  el.querySelectorAll('.gallery button').forEach((b,i)=>{b.dataset.index=i;obs.observe(b)})
 }
 pick.onchange=render;render()
}
async function moderation(el){
 const data=await api('messages')
 el.innerHTML='<p>Class thank-yous appear immediately. You can remove inappropriate posts or review older submissions here. Private chats stay in the participants’ inboxes.</p>'+(data.map(r=>'<article class="card">'+tag(r.live?'Published':'Waiting for review')+'<b>'+esc(nameOf(r.owner))+' → '+esc(nameOf(r.dest))+'</b><p>'+esc(r.body)+'</p><div class="row">'+(r.live?'':action('approve'+r.ref,'Publish'))+action('reject'+r.ref,'Remove','link')+'</div></article>').join('')||'No notes to review.')
 for(const r of data)for(const [k,value] of [['approve',true],['reject',false]]){
  const button=document.getElementById(k+r.ref)
  if(button)button.onclick=async()=>{if(value||confirm('Delete this note?')){await api('moderate',{id:r.ref,value});await moderation(el)}}
 }
}
function backup(el){
 el.innerHTML='<article class="card"><h3>1. Yearbook content export (JSON)</h3><p>Downloads profiles, signatures, batch letters, config, photos, albums, tributes, <b>school diary entries</b>, published voices and shared class stories, feedback and committee audit log. This is a partial export. Diary attachments, private drafts, votes, lunch picks, passwords, sessions, private teacher letters and private 1-to-1 chats are excluded for privacy.</p>'+action('fullBackupBtn','Download content export')+'</article><article class="card"><h3>2. Light yearbook export (JSON)</h3><p>Downloads only profiles, published batch letters, config, albums and approved tributes.</p>'+action('exportFile','Download light export','pill plain')+'</article><article class="card"><h3>3. Raw Cloudflare D1 SQL backup</h3><p>Only the Cloudflare owner should run this on a trusted computer with Wrangler signed in. Save outside the Git repository. The SQL file contains every table including private letters, private chats, and account records.</p><code>npx wrangler d1 export class10i-db --remote --output=../class10i-backup.sql</code></article>'
 async function collectFrames(){
  const frames=await api('albums')
  for(let i=0;i<frames.length;i+=5){
   const chunk=frames.slice(i,i+5)
   await Promise.all(chunk.map(async f=>Object.assign(f,await cachedFrame(f.ref))))
  }
  return frames
 }
 $('#fullBackupBtn').onclick=async e=>{
  const b=e.target;b.disabled=true;b.textContent='Building content export…'
  try{
   const [full,frames]=await Promise.all([api('fullBackup'),collectFrames()])
   full.frames=frames
   download(new Blob([JSON.stringify(full)],{type:'application/json'}),'Class-10-I-content-export.json')
   notify('Content export downloaded')
  }finally{b.disabled=false;b.textContent='Download content export'}
 }
 $('#exportFile').onclick=async e=>{
  const b=e.target;b.disabled=true;b.textContent='Collecting photos…'
  try{
   const [frames,config,allMsgs]=await Promise.all([collectFrames(),api('export'),api('messages')])
   const content={saved:new Date().toISOString(),members:book.members,letters:book.notes.filter(n=>n.published&&n.target==='batch'),config,frames,tributes:allMsgs.filter(x=>x.live)}
   download(new Blob([JSON.stringify(content)],{type:'application/json'}),'Class-10-I-private.json')
  }finally{b.disabled=false;b.textContent='Download light export'}
 }
}
async function passInfo(id,claimed){
 await include('pass.js')
 const str=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x%32]).join('')
 const key=await temporary(id,str)
 const code=await PassQR.toDataURL(location.origin+'/#k='+key,{width:440,margin:4})
 return {id,digest:hex(await hash(key)),html:'<div class="ticket"><small>LAST BELL · APS LUCKNOW · X–I</small><strong>'+esc(nameOf(id))+'</strong><img src="'+code+'" alt="Personal QR"><b>'+id+'</b><div>'+(claimed?'Keep your current password':'Starter password · '+str.match(/.{4}/g).join('-'))+'</div><small>Scan and continue or use your name at '+esc(location.host)+'/login</small><br><a download="'+id+'-QR.png" href="'+code+'">Save QR image</a></div>'}
}
function showTickets(list){
 popup('<div class="printBar"><h3>Private passes</h3><p>Print now and distribute each slip separately. Closing this window discards the displayed codes.</p>'+action('printBatch','Print / Save PDF')+'</div><div class="tickets">'+list.map(p=>p.html).join('')+'</div>',true)
 $('#printBatch').onclick=()=>{
  const printCopy=$('.tickets').cloneNode(true)
  printCopy.id='printCopy';document.body.append(printCopy)
  const clean=()=>printCopy.remove()
  window.addEventListener('afterprint',clean,{once:true})
  $('dialog').addEventListener('close',clean,{once:true})
  window.print()
 }
}
async function recover(id,el){
 if(demo)return notifyDemo()
 if(!confirm('Have you verified '+nameOf(id)+' in person? This cancels their QR, password and sessions. Whoever receives the new pass can access their private letters.'))return
 const item=await passInfo(id,false)
 await api('reset',{id,value:item.digest});showTickets([item]);await passes(el)
}
function bulk(data,el){
 popup('<h3>Issue class passes</h3><p>Only accounts without active passes are selected initially. Replacing a current pass ends its sessions.</p><form id="issueMany" class="form">'+submit('Generate selected passes')+data.map(a=>'<label class="row"><input type="checkbox" name="ids" value="'+a.id+'" '+(!a.active||a.expires<Date.now()/1000?'checked':'')+'>'+esc(nameOf(a.id))+'</label>').join('')+'</form>')
 form('#issueMany',async(d,f)=>{
  if(demo)return notifyDemo()
  const ids=new FormData(f).getAll('ids')
  if(!ids.length)throw Error('Choose one or more recipients.')
  if(!confirm('Issue '+ids.length+' passes and cancel each previous QR?'))return
  const list=[]
  for(const id of ids)list.push(await passInfo(id,data.find(x=>x.id===id).claimed))
  await api('batchPass',{value:list.map(({id,digest})=>({id,digest}))})
  showTickets(list);await passes(el)
 })
}
// Build a single A4 page from the locally rendered card. No external PDF service.
async function saveReport(i,p,photo){
 const c=document.createElement('canvas');c.width=1240;c.height=1754
 const g=c.getContext('2d'),ink='#163a36',red='#962f29'
 await Promise.all(['54px Book','32px Pen','28px DM'].map(font=>document.fonts.load(font)))
 g.fillStyle='#fffdf5';g.fillRect(0,0,c.width,c.height)
 g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(42,42,1156,1670);g.strokeRect(52,52,1136,1650)
 function write(s,x,y,font,color=ink,w=1030){g.font=font;g.fillStyle=color;g.fillText(String(s),x,y,w)}
 function paragraph(s,y,h,font,color){
  g.font=font
  const lines=[];let line=''
  for(const word of String(s).split(/\s+/)){
   if(line&&g.measureText(line+' '+word).width>1000){lines.push(line);line=''}
   line+=(line?' ':'')+word
  }
  lines.push(line)
  const step=Math.min(parseFloat(font)*1.18,h/lines.length)
  lines.forEach((v,j)=>write(v,110,y+step*j,Math.min(parseFloat(font),step*.9)+'px '+font.split(' ')[1],color,1000))
 }
 write('CLASS 10 I     /     ARMY PUBLIC SCHOOL, L.B.S. MARG, LUCKNOW',104,125,'24px DM')
 write('2026–27',970,125,'24px DM')
 write('Teacher report card',100,244,'86px Book')
 write(p.name,102,365,'62px Book',ink,735)
 write(lessons[i][0],106,427,'30px DM',red,720)
 if(photo){
  try{
   const img=new Image();img.src=photo;await img.decode()
   const scale=Math.min(228/img.width,260/img.height)
   g.drawImage(img,970-img.width*scale/2,334-img.height*scale/2,img.width*scale,img.height*scale)
  }catch{}
 }
 g.fillStyle=ink;g.fillRect(100,500,1040,67)
 write('WHAT WE NOTICED',126,544,'22px DM','white');write('GRADE',950,544,'22px DM','white')
 rubrics[i].slice(0,3).forEach((s,j)=>{
  const y=567+j*98
  g.strokeRect(100,y,1040,98);write(copy['skill'+i+j]||s,126,y+61,'30px DM',ink,765)
  write(copy['mark'+i+j]||defaultMarks[j],940,y+64,'48px Pen',red,174)
 })
 write('REMARKS FROM THE CLASS',110,953,'23px DM',red)
 paragraph(copy['remark'+i]||rubrics[i][3],1015,260,'43px Pen','#234d73')
 write('WE CAN STILL HEAR YOU SAY',110,1318,'23px DM',red)
 paragraph(copy['quote'+i]||lessons[i][1],1375,185,'36px Book',ink)
 write('With love,',110,1618,'32px Book')
 write(copy['signed'+i]||'Class 10 I',700,1618,'51px Pen',red,380)
 write('A farewell tribute from the students · Unofficial',110,1667,'20px DM')
 const jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.94).split(',')[1]),v=>v.charCodeAt(0))
 const chunks=[],offsets=[0];let bytes=0
 function append(v){const a=typeof v==='string'?enc.encode(v):v;chunks.push(a);bytes+=a.length}
 function obj(s){offsets.push(bytes);append((offsets.length-1)+' 0 obj\n'+s+'\nendobj\n')}
 append('%PDF-1.4\n')
 obj('<< /Type /Catalog /Pages 2 0 R >>')
 obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
 obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /PageImage 5 0 R >> >> /Contents 4 0 R >>')
 const paint='q 595 0 0 842 0 0 cm /PageImage Do Q\n'
 obj('<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream')
 offsets.push(bytes);append('5 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');append(jpg);append('\nendstream\nendobj\n')
 const xref=bytes
 append('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 download(new Blob(chunks,{type:'application/pdf'}),'Class-10-I-'+p.id+'.pdf')
}
