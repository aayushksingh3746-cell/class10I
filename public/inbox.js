async function chatRoom(){
 if(admin())return shell(head('Messages','Private conversations','Only the student and teacher in a conversation can read it here.')+link('admin','Return to Admin','pill'))
 const peers=isStudent()?teachers:students
 const active=peers.find(p=>p.id===params.get('to'))
 shell('<div class="chatPage">'+link('desk','← My desk','link')+'<div class="chatTitle">'+tag('Class 10 I · Private messages')+'<h1>'+(active?esc(active.name):'Messages')+'</h1></div><section id="conversation"></section></div>')
 const area=$('#conversation')
 if(!active){
  const list=await api('chatList')
  const rank=new Map(list.map(item=>[item.peer,item.recent]))
  area.innerHTML='<p>Choose a '+(isStudent()?'teacher':'student')+' to send a private message.</p>'+search+'<div id="threads"></div>'
  const ordered=peers.slice().sort((a,b)=>(rank.get(b.id)||0)-(rank.get(a.id)||0))
  filter('#find',q=>{
   $('#threads').innerHTML=ordered.filter(p=>matches(p,q)).map(p=>link('inbox?to='+p.id,'<span class="avatar">'+initials(p.name)+'</span><span>'+esc(p.name)+'<small>'+(rank.has(p.id)?'Open conversation':'Start conversation')+'</small></span>'+icon('arrow'),'threadLink')).join('')||'<p>No match. Try a shorter name.</p>'
  })
  return
 }
 const id=active.id
 area.innerHTML='<div class="bar">'+link('inbox','All conversations','link')+action('reloadChat','Refresh','link')+'</div><div id="chatBox" aria-live="polite"></div><form id="chatSend"><label class="chatInput"><textarea name="body" aria-label="Private message" maxlength="1200" rows="2" placeholder="Write a private message…" required></textarea></label><button class="pill">Send '+icon('arrow')+'</button></form><small id="delivery" role="status">Only you and '+esc(active.name)+' can see this conversation in the yearbook. Avoid sharing personal details.</small>'
 const box=$('#chatBox'),input=$('#chatSend textarea')
 const clock=seconds=>new Date(seconds*1000).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
 let rows=[],version=0,hasMore=true,busy=false,timer
 function render(older=false){
  if(!box.isConnected)return
  const previous=box.scrollHeight,top=box.scrollTop,near=previous-top-box.clientHeight<90
  box.innerHTML=(hasMore?action('earlier','Earlier messages','link'):'')+(rows.length?rows.map(m=>'<article class="chatBubble '+(m.author===user.id?'mine':'')+'"><div>'+esc(m.body)+'</div><small>'+esc(clock(m.created))+(m.author===user.id?' <button type="button" data-unsend="'+m.seq+'">Unsend</button>':'')+'</small></article>').join(''):'<p class="startChat">Say hello to '+esc(active.name)+'.</p>')
  box.scrollTop=older?box.scrollHeight-previous+top:near?box.scrollHeight:top
  if($('#earlier'))$('#earlier').onclick=()=>load('thread',null,rows[0].seq)
  all('[data-unsend]').forEach(b=>b.onclick=async()=>{
   if(confirm('Remove this message for both of you?')){const seq=+b.dataset.unsend;await load('removeChat',seq)}
  })
 }
 async function load(op='thread',value=null,slot=null){
  if(busy)return false
  busy=true
  try{
   const fresh=await api(op,{id,value,slot})
   if(!box.isConnected)return false
   if(slot){rows=fresh.concat(rows);hasMore=fresh.length===50}
   else{
    const old=rows.length>50&&fresh.length===50?rows.filter(m=>m.seq<fresh[0].seq&&!(op==='removeChat'&&m.seq===value)):[]
    if(!old.length)hasMore=fresh.length===50
    rows=old.concat(fresh)
   }
   const next=rows.map(r=>r.seq).join(',')
   if(next!==version||!box.childElementCount||slot){version=next;render(!!slot)}
   if(op==='sendChat')box.scrollTop=box.scrollHeight
   return true
  }finally{busy=false}
 }
 $('#reloadChat').onclick=async()=>{if(await load())notify('Messages up to date')}
 form('#chatSend',async({body})=>{
  if(!body.trim())return
  if(busy){notify('Refreshing. Tap Send again in a moment.');return}
  input.readOnly=true
  try{if(await load('sendChat',body)){input.value='';$('#delivery').textContent='Sent privately to '+active.name+'.';input.focus()}}finally{input.readOnly=false}
 })
 await load()
 box.scrollTop=box.scrollHeight
 timer=setInterval(()=>{if(!box.isConnected)return clearInterval(timer);if(!document.hidden&&!busy)load().catch(()=>{$('#delivery').textContent='Reconnecting…'})},10000)
 cleanup.push(()=>clearInterval(timer))
}
