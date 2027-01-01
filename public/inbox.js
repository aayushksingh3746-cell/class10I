function parseChatBody(raw){
 const s=String(raw||'')
 const v=s.match(/^\[\[voice:(\d+)\]\]$/)
 if(v)return {voiceSecs:Number(v[1]),replySeq:0,replyQuote:'',text:'Voice note ('+v[1]+'s)'}
 const m=s.match(/^\[\[reply:(\d+):([^\]]*)\]\]\n([\s\S]*)$/)
 return m?{voiceSecs:0,replySeq:Number(m[1]),replyQuote:m[2],text:m[3]}:{voiceSecs:0,replySeq:0,replyQuote:'',text:s}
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
    const preview=info?.recent?'Open conversation':''
    const badge=info?.unread>0?'<span class="unreadBadge">'+info.unread+'</span>':''
    return link('inbox?to='+p.id,'<span class="avatar">'+initials(p.name)+'</span><span class="threadMeta"><strong>'+esc(p.name)+'</strong><small>'+esc(preview||(info?'Open conversation':'Start conversation'))+'</small></span>'+badge+icon('arrow'),'threadLink')
   }).join('')||'<p>No match. Try a shorter name.</p>'
  })
  return
 }
 const id=active.id,draftKey='bell_draft_chat_'+user.id+'_'+id
 migrateDraft(draftKey)
 const defaultStatus='Only you and '+active.name+' can see this conversation in the yearbook. Avoid sharing personal details.'
 const canVoice=!!(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia)
 area.innerHTML='<div class="bar">'+link('inbox','All conversations','link')+'<div class="row"><input type="search" id="chatSearch" class="chatSearch" placeholder="Search chat…" aria-label="Search conversation">'+action('reloadChat','Refresh','link')+'</div></div><div id="chatBox" class="privateArea" aria-live="polite"><p class="skeletonLine"></p><p class="skeletonLine"></p></div><div id="replyBar" class="replyBar" hidden><span></span><button type="button" id="cancelReply" class="link">✕</button></div><form id="chatSend"><label class="chatInput"><textarea name="body" aria-label="Private message" maxlength="1200" rows="2" placeholder="Write a private message…" required></textarea></label>'+(canVoice?'<button type="button" id="voiceBtn" class="pill plain voiceBtn" aria-label="Record voice note" title="Record voice note (max 15s)">Voice</button>':'')+'<button class="pill">Send '+icon('arrow')+'</button></form><small id="delivery" role="status">'+esc(defaultStatus)+'</small>'
 const box=$('#chatBox'),input=$('#chatSend textarea'),replyBar=$('#replyBar'),chatSearch=$('#chatSearch')
 const clock=seconds=>new Date(seconds*1000).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
 try{const saved=sessionStorage.getItem(draftKey);if(saved)input.value=saved}catch{}
 input.oninput=()=>{try{if(input.value)sessionStorage.setItem(draftKey,input.value);else sessionStorage.removeItem(draftKey)}catch{}}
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
 let matches9=[],generation=0,debounce,ack=0
 function searchHistory(){
  const n=++generation
  clearTimeout(debounce)
  searchQ=chatSearch.value.trim()
  matches9=[]
  if(!searchQ){notice();render(false,true);return}
  $('#delivery').textContent='Searching…'
  debounce=setTimeout(async()=>{
   try{
    const res=await api('thread',{id,value:{search:searchQ}})
    if(n!==generation||!box.isConnected)return
    matches9=res.items
    $('#delivery').textContent=res.more?'Latest 100 matches':matches9.length+' matches'
    render(false,true)
   }catch(e){if(n===generation)fail(e)}
  },300)
 }
 function notice(){if($('#delivery'))$('#delivery').textContent=defaultStatus}
 chatSearch.oninput=searchHistory
 function render(older=false,forceScroll=false){
  if(!box.isConnected)return
  const playing=Array.from(box.querySelectorAll('audio')).map(a=>[a.closest('[data-seq]').dataset.seq,a])
  const previous=box.scrollHeight,top=box.scrollTop,near=forceScroll||previous-top-box.clientHeight<90
  const visible=searchQ?matches9:rows
  const bubbles=visible.map(m=>{
   const parsed=parseChatBody(m.body)
   const mine=m.author===user.id
   const ticks=mine?(m.seq<=peerRead?' <span class="ticks read" title="Read">✓✓</span>':' <span class="ticks" title="Sent">✓</span>'):''
   const parent=parsed.replySeq&&rows.find(x=>x.seq===parsed.replySeq)
   const quote=parsed.replySeq?'<blockquote class="replyQuote">'+esc(parent?parseChatBody(parent.body).text.slice(0,65):'Earlier message unavailable')+'</blockquote>':''
   const content=parsed.voiceSecs?'<div class="voiceWrap"><button type="button" class="pill plain playVoice" data-voice="'+m.seq+'">▷ Play voice note ('+parsed.voiceSecs+'s)</button></div>':'<div>'+esc(parsed.text)+'</div>'
   return '<article class="chatBubble '+(mine?'mine':'')+'" data-seq="'+m.seq+'">'+quote+content+'<small>'+esc(clock(m.created))+ticks+' <button type="button" data-reply="'+m.seq+'">Reply</button>'+(mine?' <button type="button" data-unsend="'+m.seq+'">Unsend</button>':'')+'</small></article>'
  }).join('')
  const retryHtml=failedMsg?'<article class="chatBubble mine failedBubble"><div>'+esc(typeof failedMsg==='string'?parseChatBody(failedMsg).text:'Voice note')+'</div><small>Not sent · <button type="button" id="retrySend">Retry</button> <button type="button" id="dropFailed">Discard</button></small></article>':''
  box.innerHTML=(!searchQ&&hasMore?action('earlier','Earlier messages','link'):'')+(bubbles||'<p class="startChat">'+(searchQ?'No messages match that search.':'Say hello to '+esc(active.name)+'.')+'</p>')+retryHtml
  for(const [seq,a] of playing){
   const holder=box.querySelector('[data-voice="'+seq+'"]')
   if(holder)holder.replaceWith(a);else a.pause()
  }
  box.scrollTop=older?box.scrollHeight-previous+top:near?box.scrollHeight:top
  if($('#earlier'))$('#earlier').onclick=()=>loadOlder()
  all('[data-voice]').forEach(b=>b.onclick=async()=>{
   b.disabled=true;b.textContent='Loading audio…'
   try{
    const res=await api('chatMedia',{id,slot:+b.dataset.voice})
    if(!res.media){b.textContent='Audio unavailable';return}
    const au=document.createElement('audio')
    au.controls=true;au.src=res.media;au.style.maxWidth='100%'
    b.replaceWith(au)
    au.play().catch(()=>{})
   }catch(e){b.disabled=false;b.textContent='▷ Retry voice note';fail(e)}
  })
  all('[data-reply]').forEach(b=>b.onclick=()=>{const m=visible.find(x=>x.seq===+b.dataset.reply);if(m)setReply(m)})
  all('[data-unsend]').forEach(b=>b.onclick=async()=>{
   if(!confirm('Remove this message for both of you?'))return
   const seq=+b.dataset.unsend
   try{
    const fresh=await api('removeChat',{id,value:seq})
    rows=rows.filter(m=>m.seq!==seq);matches9=matches9.filter(m=>m.seq!==seq)
    render()
   }catch(e){fail(e)}
  })
  if($('#retrySend'))$('#retrySend').onclick=()=>{const payload=failedMsg;failedMsg=null;sendPayload(payload)}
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
   const seen=!searchQ&&!document.hidden&&document.hasFocus()&&!document.body.classList.contains('privacyBlur')&&box.scrollHeight-box.scrollTop-box.clientHeight<75?Math.max(0,...rows.filter(m=>m.author===id).map(m=>m.seq)):0
   const res=await api('thread',{id,value:{after:lastSeq,seen:seen>ack?seen:0,visible:rows.slice(-400).concat(matches9).map(m=>m.seq)}})
   ack=Math.max(ack,seen)
   if(!box.isConnected)return false
   if(reconnecting){reconnecting=false;$('#delivery').textContent=defaultStatus}
   const fresh=res.items||[]
   let changed=false
   if(res.removed?.length){rows=rows.filter(m=>!res.removed.includes(m.seq));matches9=matches9.filter(m=>!res.removed.includes(m.seq));if(res.removed.includes(replyTo?.seq))setReply(null);changed=true}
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
 let previous=null,nonce=''
 async function sendPayload(payload){
  if(sendBusy)return
  sendBusy=true;input.readOnly=true
  try{
   if(payload!==previous){nonce=crypto.randomUUID();previous=payload}
   let fresh
   try{fresh=await api('sendChat',{id,value:payload,slot:nonce})}
   catch(err){
    if(!/timed out|connection lost/i.test(err.message)||!box.isConnected)throw err
    await new Promise(resolve=>setTimeout(resolve,800))
    fresh=await api('sendChat',{id,value:payload,slot:nonce})
   }
   previous=null
   if(!box.isConnected)return
   const list=Array.isArray(fresh)?fresh:[]
   const old=rows.length>50&&list.length===50?rows.filter(m=>m.seq<list[0].seq):[]
   rows=old.concat(list)
   failedMsg=null
   if(searchQ){chatSearch.value='';searchHistory()}
   if(typeof payload==='string'){
    setReply(null)
    input.value=''
    try{sessionStorage.removeItem(draftKey)}catch{}
   }
   $('#delivery').textContent='Sent privately to '+active.name+'.'
   render(false,true)
   input.focus()
  }catch(e){
   failedMsg=payload
   $('#delivery').textContent='Could not send. Tap Retry on the message.'
   render(false,true)
   fail(e)
  }finally{sendBusy=false;input.readOnly=false}
 }
 if(canVoice){
  const vBtn=$('#voiceBtn')
  let mic=null,rec=null,vTick=null,started=0,aborted=false
  const stopRec=()=>{
   clearInterval(vTick)
   if(rec?.state==='recording')rec.stop()
   mic?.getTracks().forEach(t=>t.stop());mic=null
  }
  const pauseMic=()=>{if(document.hidden)stopRec()}
  document.addEventListener('screenCovered',stopRec)
  document.addEventListener('visibilitychange',pauseMic)
  cleanup.push(()=>{aborted=true;stopRec();document.removeEventListener('screenCovered',stopRec);document.removeEventListener('visibilitychange',pauseMic)})
  vBtn.onclick=async()=>{
   if(rec?.state==='recording'){vBtn.disabled=true;return stopRec()}
   vBtn.disabled=true
   try{
    mic=await navigator.mediaDevices.getUserMedia({audio:true})
    if(aborted||!vBtn.isConnected||document.hidden||document.body.classList.contains('privacyBlur')){stopRec();vBtn.disabled=false;return}
    rec=new MediaRecorder(mic,{audioBitsPerSecond:32000})
    const parts=[]
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    rec.onstop=async()=>{
     stopRec()
     vBtn.classList.remove('active');vBtn.textContent='Voice';vBtn.disabled=false
     if(aborted||!parts.length)return
     const secs=Math.max(1,Math.min(15,Math.round((Date.now()-started)/1000)))
     const blob=new Blob(parts,{type:parts[0].type||rec.mimeType||'audio/webm'})
     if(blob.size>265000)return notify('Voice note too large. Keep it under 15 seconds.')
     const baseType=(blob.type||'audio/webm').split(';')[0].toLowerCase()
     const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res('data:'+baseType+';base64,'+r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)})
     if(aborted||!vBtn.isConnected)return
     const preview=document.createElement('section')
     preview.className='issue9'
     preview.innerHTML='<b>Voice note for '+esc(active.name)+'</b><p>Only sent when you tap Send voice.</p><audio controls style="width:100%"></audio><div class="row">'+action('sendVoice9','Send voice')+action('discardVoice9','Discard','link')+'</div>'
     preview.querySelector('audio').src=dataUrl
     $('#chatSend').before(preview)
     vBtn.disabled=true
     const discard=()=>{preview.querySelector('audio').pause();preview.remove();vBtn.disabled=false}
     $('#discardVoice9').onclick=discard
     $('#sendVoice9').onclick=async()=>{if(sendBusy)return;discard();await sendPayload({audio:dataUrl,secs})}
    }
    started=Date.now();rec.start()
    vBtn.disabled=false;vBtn.classList.add('active');vBtn.textContent='Stop 0s'
    vTick=setInterval(()=>{
     const el=Math.floor((Date.now()-started)/1000)
     if(el>=15)return stopRec()
     vBtn.textContent='Stop '+el+'s'
    },250)
   }catch{stopRec();vBtn.disabled=false;vBtn.textContent='Voice';notify('Microphone unavailable.')}
  }
 }
 $('#reloadChat').onclick=async()=>{if(await pollNew())notify('Messages up to date')}
 form('#chatSend',async({body})=>{
  const clean=body.trim()
  if(!clean)return
  let full=clean
  if(replyTo){
   const snip=''
   full='[[reply:'+replyTo.seq+':'+snip+']]\n'+clean
   if(full.length>1200)throw Error('Shorten your reply by '+(full.length-1200)+' characters.')
  }
  await sendPayload(full)
 })
 await loadInitial()
 timer=setInterval(()=>{if(!box.isConnected)return clearInterval(timer);if(!document.hidden&&!document.body.classList.contains('privacyBlur')&&!pollBusy&&!sendBusy)pollNew().catch(()=>{reconnecting=true;$('#delivery').textContent='Reconnecting…'})},4000)
 cleanup.push(()=>{clearTimeout(debounce);clearInterval(timer)})
}
