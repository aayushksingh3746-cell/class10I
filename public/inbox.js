function parseChatBody(raw){
 const m=String(raw||'').match(/^\[\[reply:(\d+):([^\]]*)\]\]\n([\s\S]*)$/)
 return m?{replySeq:Number(m[1]),replyQuote:m[2],text:m[3]}:{replySeq:0,replyQuote:'',text:String(raw||'')}
}
async function chatRoom(){
 if(admin())return shell(head('Messages','Private conversations','Only the student and teacher in a conversation can read it here.')+link('admin','Return to Admin','pill'))
 const peers=isStudent()?teachers:students
 const active=peers.find(p=>p.id===params.get('to'))
 shell('<div class="chatPage">'+link('desk','← My desk','link')+'<div class="chatTitle">'+tag('Class 10 I · Private messages')+'<h1>'+(active?esc(active.name):'Messages')+'</h1></div><section id="conversation"></section></div>')
 const area=$('#conversation')
 if(!active){
  area.innerHTML='<p class="skeletonLine"></p><p class="skeletonLine"></p>'
  const list=await api('chatList')
  const byPeer=new Map(list.map(item=>[item.peer,item]))
  area.innerHTML='<p>Choose a '+(isStudent()?'teacher':'student')+' to send a private message.</p>'+search+'<div id="threads"></div>'
  const ordered=peers.slice().sort((a,b)=>(byPeer.get(b.id)?.recent||0)-(byPeer.get(a.id)?.recent||0))
  filter('#find',q=>{
   $('#threads').innerHTML=ordered.filter(p=>matches(p,q)).map(p=>{
    const info=byPeer.get(p.id)
    const preview=info?.preview?parseChatBody(info.preview).text.slice(0,55):''
    const badge=info?.unread>0?'<span class="unreadBadge">'+info.unread+'</span>':''
    return link('inbox?to='+p.id,'<span class="avatar">'+initials(p.name)+'</span><span class="threadMeta"><strong>'+esc(p.name)+'</strong><small>'+esc(preview||(info?'Open conversation':'Start conversation'))+'</small></span>'+badge+icon('arrow'),'threadLink')
   }).join('')||'<p>No match. Try a shorter name.</p>'
  })
  return
 }
 const id=active.id,draftKey='bell_draft_chat_'+user.id+'_'+id
 const defaultStatus='Only you and '+active.name+' can see this conversation in the yearbook. Avoid sharing personal details.'
 area.innerHTML='<div class="bar">'+link('inbox','All conversations','link')+'<div class="row"><input type="search" id="chatSearch" class="chatSearch" placeholder="Search chat…" aria-label="Search conversation">'+action('reloadChat','Refresh','link')+'</div></div><div id="chatBox" class="privateArea" aria-live="polite"><p class="skeletonLine"></p><p class="skeletonLine"></p></div><div id="replyBar" class="replyBar" hidden><span></span><button type="button" id="cancelReply" class="link">✕</button></div><form id="chatSend"><label class="chatInput"><textarea name="body" aria-label="Private message" maxlength="1200" rows="2" placeholder="Write a private message…" required></textarea></label><button class="pill">Send '+icon('arrow')+'</button></form><small id="delivery" role="status">'+esc(defaultStatus)+'</small>'
 const box=$('#chatBox'),input=$('#chatSend textarea'),replyBar=$('#replyBar'),chatSearch=$('#chatSearch')
 const clock=seconds=>new Date(seconds*1000).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
 try{const saved=localStorage.getItem(draftKey);if(saved)input.value=saved}catch{}
 input.oninput=()=>{try{if(input.value)localStorage.setItem(draftKey,input.value);else localStorage.removeItem(draftKey)}catch{}}
 let rows=[],peerRead=0,hasMore=true,pollBusy=false,sendBusy=false,timer,reconnecting=false,replyTo=null,failedMsg=null,searchQ=''
 function setReply(m){
  replyTo=m
  if(!m){replyBar.hidden=true;return}
  const clean=parseChatBody(m.body).text.replace(/\s+/g,' ').slice(0,70)
  replyBar.querySelector('span').textContent='Replying to: “'+clean+'”'
  replyBar.hidden=false
  input.focus()
 }
 $('#cancelReply').onclick=()=>setReply(null)
 chatSearch.oninput=()=>{searchQ=chatSearch.value.trim().toLowerCase();render(false,true)}
 function render(older=false,forceScroll=false){
  if(!box.isConnected)return
  const previous=box.scrollHeight,top=box.scrollTop,near=forceScroll||previous-top-box.clientHeight<90
  const visible=searchQ?rows.filter(m=>parseChatBody(m.body).text.toLowerCase().includes(searchQ)):rows
  const bubbles=visible.map(m=>{
   const parsed=parseChatBody(m.body)
   const mine=m.author===user.id
   const ticks=mine?(m.seq<=peerRead?' <span class="ticks read" title="Read">✓✓</span>':' <span class="ticks" title="Sent">✓</span>'):''
   const quote=parsed.replyQuote?'<blockquote class="replyQuote">'+esc(parsed.replyQuote)+'</blockquote>':''
   return '<article class="chatBubble '+(mine?'mine':'')+'" data-seq="'+m.seq+'">'+quote+'<div>'+esc(parsed.text)+'</div><small>'+esc(clock(m.created))+ticks+' <button type="button" data-reply="'+m.seq+'">Reply</button>'+(mine?' <button type="button" data-unsend="'+m.seq+'">Unsend</button>':'')+'</small></article>'
  }).join('')
  const retryHtml=failedMsg?'<article class="chatBubble mine failedBubble"><div>'+esc(parseChatBody(failedMsg).text)+'</div><small>Not sent · <button type="button" id="retrySend">Retry</button> <button type="button" id="dropFailed">Discard</button></small></article>':''
  box.innerHTML=(!searchQ&&hasMore?action('earlier','Earlier messages','link'):'')+(bubbles||'<p class="startChat">'+(searchQ?'No messages match that search.':'Say hello to '+esc(active.name)+'.')+'</p>')+retryHtml
  box.scrollTop=older?box.scrollHeight-previous+top:near?box.scrollHeight:top
  if($('#earlier'))$('#earlier').onclick=()=>loadOlder()
  all('[data-reply]').forEach(b=>b.onclick=()=>{const m=rows.find(x=>x.seq===+b.dataset.reply);if(m)setReply(m)})
  all('[data-unsend]').forEach(b=>b.onclick=async()=>{
   if(!confirm('Remove this message for both of you?'))return
   const seq=+b.dataset.unsend
   try{
    const fresh=await api('removeChat',{id,value:seq})
    rows=Array.isArray(fresh)?fresh:rows.filter(m=>m.seq!==seq)
    render()
   }catch(e){fail(e)}
  })
  if($('#retrySend'))$('#retrySend').onclick=()=>{const txt=failedMsg;failedMsg=null;sendPayload(txt)}
  if($('#dropFailed'))$('#dropFailed').onclick=()=>{failedMsg=null;render()}
 }
 async function loadInitial(){
  pollBusy=true
  try{
   const res=await api('thread',{id,value:{meta:true}})
   if(!box.isConnected)return
   rows=res.items||[]
   peerRead=res.peerRead||0
   hasMore=rows.length===50
   render(false,true)
  }finally{pollBusy=false}
 }
 async function loadOlder(){
  if(pollBusy||!rows.length)return
  pollBusy=true
  try{
   const res=await api('thread',{id,slot:rows[0].seq,value:{meta:true}})
   if(!box.isConnected)return
   const fresh=res.items||[]
   hasMore=fresh.length===50
   const seen=new Set(rows.map(m=>m.seq))
   rows=fresh.filter(m=>!seen.has(m.seq)).concat(rows)
   render(true)
  }catch(e){fail(e)}finally{pollBusy=false}
 }
 async function pollNew(){
  if(pollBusy||!box.isConnected)return false
  pollBusy=true
  try{
   const lastSeq=rows.length?rows[rows.length-1].seq:0
   const res=await api('thread',{id,value:{after:lastSeq}})
   if(!box.isConnected)return false
   if(reconnecting){reconnecting=false;$('#delivery').textContent=defaultStatus}
   const fresh=res.items||[]
   let changed=false
   if(res.peerRead!==undefined&&res.peerRead!==peerRead){peerRead=res.peerRead;changed=true}
   if(fresh.length){
    const seen=new Set(rows.map(m=>m.seq))
    const added=fresh.filter(m=>!seen.has(m.seq))
    if(added.length){rows=rows.concat(added);changed=true}
   }
   if(changed)render()
   return true
  }finally{pollBusy=false}
 }
 async function sendPayload(payloadText){
  if(sendBusy)return
  sendBusy=true;input.readOnly=true
  try{
   const fresh=await api('sendChat',{id,value:payloadText})
   if(!box.isConnected)return
   const list=Array.isArray(fresh)?fresh:[]
   const old=rows.length>50&&list.length===50?rows.filter(m=>m.seq<list[0].seq):[]
   rows=old.concat(list)
   failedMsg=null
   setReply(null)
   input.value=''
   try{localStorage.removeItem(draftKey)}catch{}
   $('#delivery').textContent='Sent privately to '+active.name+'.'
   render(false,true)
   input.focus()
  }catch(e){
   failedMsg=payloadText
   $('#delivery').textContent='Could not send. Tap Retry on the message.'
   render(false,true)
   fail(e)
  }finally{sendBusy=false;input.readOnly=false}
 }
 $('#reloadChat').onclick=async()=>{if(await pollNew())notify('Messages up to date')}
 form('#chatSend',async({body})=>{
  const clean=body.trim()
  if(!clean)return
  let full=clean
  if(replyTo){
   const snip=parseChatBody(replyTo.body).text.replace(/[\[\]\r\n]+/g,' ').trim().slice(0,60)
   full=('[[reply:'+replyTo.seq+':'+snip+']]\n'+clean).slice(0,1200)
  }
  await sendPayload(full)
 })
 await loadInitial()
 timer=setInterval(()=>{if(!box.isConnected)return clearInterval(timer);if(!document.hidden&&!pollBusy&&!sendBusy)pollNew().catch(()=>{reconnecting=true;$('#delivery').textContent='Reconnecting…'})},4000)
 cleanup.push(()=>clearInterval(timer))
}
