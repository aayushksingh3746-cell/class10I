const enc=new TextEncoder()
const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('')
const hash=str=>crypto.subtle.digest('SHA-256',enc.encode(str))
async function temporary(id,str){return btoa(String.fromCharCode(...new Uint8Array(await hash('10I/'+id+'/'+str.replace(/[-\s]/g,'').toUpperCase())))).replaceAll('/','_').replaceAll('+','-').slice(0,43)}
async function derive(pass,salt,iters=600000){
 const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:iters,hash:'SHA-256'},key,256))
}
const allowedNext=new Set(['','batch','teachers','memories','voices','contact','inbox','recess','diary','wall','thoughts','desk','photos','fun','quiz','farewell'])
function safeNext(raw){
 if(!raw||typeof raw!=='string')return 'desk'
 const cleaned=raw.replace(/^\/+/,'')
 const [base,qs]=cleaned.split('?')
 const page=base.replace(/\.html$/,'')
 if(!allowedNext.has(page))return 'desk'
 return qs?page+'?'+qs:page
}
function login(){
 const fixed=route==='admin'
 const next=route==='login'?params.get('next'):(route+(location.search||''))
 if(user&&!ticket)return location.replace(go(admin()?'admin':'desk'))
 shell('<div class="signin"><img src="1.jpg" alt="An empty classroom"><section>'+tag(fixed?'Committee · Class 10 I':'Class 10 I · Members')+'<div id="gate"></div><p class="alert" id="error" role="alert"></p></section></div>',true)
 const gate=$('#gate')
 let lockTimer=null
 cleanup.push(()=>clearInterval(lockTimer))
 function enter(id){
 const target=id==='admin'?'admin':safeNext(next)
 if(demo&&location.hash===go(target))start();else location.assign(go(target))
 }
 if(demo){
 gate.innerHTML='<h1>Offline tour</h1><p>Choose a sample view. These buttons only exist in this offline file. Changes disappear when you reload.</p><div class="stack">'+(fixed?'':action('pupil','Student preview')+action('staff','Teacher preview','pill plain'))+action('boss','Admin preview','pill plain')+'</div>'
 for(const [k,id] of Object.entries({boss:'admin',staff:'t_1',pupil:'stu_01'}))if($('#'+k))$('#'+k).onclick=async()=>{await api('login',{id});enter(id)}
 return
 }
 const err=e=>{
  clearInterval(lockTimer)
  const box=$('#error')
  if(e?.retryAfter>0){
   let left=Math.ceil(e.retryAfter)
   const paint=()=>{
    if(!box.isConnected)return clearInterval(lockTimer)
    if(left<=0){clearInterval(lockTimer);box.textContent='You can try signing in with your password again now.';return}
    const m=Math.floor(left/60),s=left%60
    box.textContent=e.message+' Try again in '+(m?m+'m ':'')+String(s).padStart(2,'0')+'s.'
    left--
   }
   paint()
   lockTimer=setInterval(paint,1000)
  }else box.textContent=e.message
  box.scrollIntoView({block:'nearest'})
 }
 const trust='<label class="showPass"><input id="remember" type="checkbox"> Stay signed in for 30 days on my own device</label>'
 async function open(id,key,pass,remember=false){
  clearInterval(lockTimer);$('#error').textContent=''
  stopCamera()
  const info=await api('challenge',{id,key})
  const iters=info.iters||600000
  if(!info.id&&!key){
   await api('login',{id,proof:await derive(pass,info.salt,iters),value:{remember}})
   return
  }
  if(fixed&&info.id!=='admin')throw Error('Use the committee pass for this page.')
  if(key&&info.id!=='admin'){
   const data=await api('login',{id:info.id,key,value:{remember,card:true}})
   return enter(data.id)
  }
  if(info.first&&info.id!=='admin'){
   key=key||await temporary(info.id,pass)
   const data=await api('login',{id:info.id,key,value:{remember}})
   return enter(data.id)
  }
  if(info.first&&!key){
   key=pass.length===43?pass:await temporary(info.id,pass)
   await api('challenge',{id:info.id,key});pass=''
  }
  async function finish(password){
   if(info.first&&(password.trim().length<12||password===key||await temporary(info.id,password)===key))throw Error('Use 12 or more characters for the administrator password.')
   const result=await api('login',{id:info.id,key,proof:await derive(password,info.salt,iters),value:info.first?true:{remember}})
   enter(result.id)
  }
  if(pass&&!info.first)return finish(pass)
  gate.innerHTML='<h1>'+(info.first?'Set admin password':'Welcome back')+'</h1><form class="form">'+field('pass',info.first?'Admin password · 12+ characters':'Personal password','','password')+(info.first?field('again','Confirm password','','password'):'')+submit('Continue →')+link('login','Use another pass','link')+'</form>'
  passwordTools(info.first);form('#gate form',async d=>{try{if(info.first&&d.pass!==d.again)throw Error('Passwords do not match.');await finish(d.pass)}catch(e){err(e)}})
 }
 function confirmKey(key){
  stopCamera();clearInterval(lockTimer);$('#error').textContent=''
  gate.innerHTML='<h1>Pass ready</h1><p>Tap Continue to open your desk. Student and teacher QR cards work without a password. Keep your card private.</p><div class="stack">'+(fixed?'':trust)+action('confirm','Continue →')+link('login','Cancel','link')+'</div>'
  $('#confirm').onclick=async e=>{
   const b=e.target;b.disabled=true
   try{await open('',key,'',!!$('#remember')?.checked)}catch(error){err(error);b.disabled=false}
  }
 }
 if(ticket){confirmKey(ticket);ticket='';return}
 gate.innerHTML='<h1>'+(fixed?'Admin sign in':'Welcome back')+'</h1><p>'+(fixed?'Use your existing committee credentials.':''+(params.has('changed')?'Password saved. Sign in again with your new password.':'Scan your card, or enter your name and password. Your QR works even if you forget your password.')+'')+'</p><form class="form">'+field('id',fixed?'Username':'Full name',fixed?'admin':'')+field('pass','Password','','password')+(fixed?'':trust)+submit('Sign in →')+'</form><p class="muted">Or use your personal QR pass</p><input hidden type="file" id="qr" accept="image/*">'+action('scan',icon('qr')+' Open QR image','pill plain')+'<p class="muted">Lost your card? Ask the committee to revoke it and issue a new one.</p>'
 $('[name=pass]').autocomplete='current-password';$('[name=id]').autocomplete='username'
 form('#gate form',async d=>{try{
  const id=d.id.trim().toLowerCase()
  if(!d.pass)throw Error('Enter your password.')
  if(d.pass.length===43&&!id)return confirmKey(d.pass)
  if(!id)throw Error('Enter your full name.')
  await open(id,'',d.pass,!!$('#remember')?.checked)
 }catch(e){err(e)}})
 passwordTools(false);installCamera(confirmKey,err)
 $('#scan').onclick=()=>$('#qr').click()
 if(!fixed){
  const bar=document.createElement('div')
  bar.className='passBar'
  const buttons=$('.qrButtons')||$('#scan')
  bar.append(buttons)
  if($('#lens'))bar.append($('#lens'))
  const formEl=$('#gate form')
  formEl.before(bar)
  bar.insertAdjacentHTML('afterend','<div class="loginLine"><span>or use your name</span></div>')
  gate.querySelector('p.muted')?.remove()
 }
 const readPass=async file=>{
  if(!file)return
  let img
  try{
   await include('read.js')
   img=await createImageBitmap(file)
   const c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(img.width,img.height))
   c.width=img.width*scale;c.height=img.height*scale
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height)
   const data=qrReader(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
   const u=new URL(data.data)
   if(u.origin!==location.origin||!/^#k=[\w-]{43}$/.test(u.hash))throw Error()
   confirmKey(u.hash.slice(3))
  }catch{err(Error('Use an original QR image for this website.'))}finally{img?.close()}
 }
 $('#qr').onchange=e=>{readPass(e.target.files[0]);e.target.value=''}
 gate.insertAdjacentHTML('beforeend','<p class="muted">On a laptop, drop or paste a photo of your card here.</p>')
 gate.ondragover=e=>e.preventDefault()
 gate.ondrop=e=>{e.preventDefault();readPass(e.dataTransfer.files[0])}
 const onPaste=e=>{if($('#qr')&&e.clipboardData.files.length){e.preventDefault();readPass(e.clipboardData.files[0])}}
 document.addEventListener('paste',onPaste)
 cleanup.push(()=>document.removeEventListener('paste',onPaste))
}

function passwordTools(first){
 const gate=$('#gate form')
 const inputs=Array.from(gate.querySelectorAll('input[type=password]'))
 inputs.forEach(x=>x.autocomplete=first?'new-password':'current-password')
 gate.querySelector('button').insertAdjacentHTML('beforebegin','<label class="showPass"><input type="checkbox" id="showPass"> Show password</label>')
 $('#showPass').onchange=e=>inputs.forEach(x=>x.type=e.target.checked?'text':'password')
}
let stopCamera=()=>{}
function installCamera(confirm,err){
 const scan=$('#scan')
 if(!navigator.mediaDevices?.getUserMedia)return
 scan.insertAdjacentHTML('beforebegin','<div class="qrButtons">'+action('camera',icon('qr')+' Scan QR','pill plain')+'</div><video id="lens" autoplay muted playsinline hidden></video>')
 $('.qrButtons').append(scan)
 navigator.mediaDevices.enumerateDevices?.().then(devices=>{if(!devices.some(d=>d.kind==='videoinput')&&$('#camera'))$('#camera').hidden=true}).catch(()=>{})
 const button=$('#camera'),video=$('#lens'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 let stream=null,tick=0,request=0
 stopCamera=()=>{
  request++
  clearTimeout(tick);stream?.getTracks().forEach(t=>t.stop());stream=null
  video.srcObject=null;video.hidden=true;button.innerHTML=icon('qr')+' Scan QR'
 }
 function hidden(){if(document.hidden)stopCamera()}
 window.addEventListener('pagehide',stopCamera)
 document.addEventListener('visibilitychange',hidden)
 cleanup.push(()=>{stopCamera();window.removeEventListener('pagehide',stopCamera);document.removeEventListener('visibilitychange',hidden)})
 button.onclick=async()=>{
  if(stream)return stopCamera()
  const attempt=++request
  button.disabled=true;$('#error').textContent=''
  try{
   const nativeQR='BarcodeDetector' in window?new BarcodeDetector({formats:['qr_code']}):null
   if(!nativeQR)await include('read.js')
   const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
   if(!button.isConnected||attempt!==request){feed.getTracks().forEach(t=>t.stop());return}
   stream=feed;video.srcObject=stream;video.hidden=false;button.textContent='Stop camera';await video.play()
   if(attempt!==request)return
   const handle=raw=>{
    try{
     const u=new URL(raw)
     if(u.origin!==location.origin||!/^#k=[\w-]{43}$/.test(u.hash))throw Error()
     confirm(u.hash.slice(3))
     return true
    }catch{err(Error('Scan a yearbook pass issued for this site.'));return false}
   }
   const scanFrame=async()=>{
    if(attempt!==request||!stream)return
    if(video.videoWidth&&video.readyState>=2){
     try{
      if(nativeQR){
       const codes=await nativeQR.detect(video)
       if(codes[0]?.rawValue&&handle(codes[0].rawValue))return
      }else{
       const scale=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight))
       canvas.width=video.videoWidth*scale;canvas.height=video.videoHeight*scale
       ctx.drawImage(video,0,0,canvas.width,canvas.height)
       const data=qrReader(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
       if(data&&handle(data.data))return
      }
     }catch{}
    }
    if(attempt===request&&stream)tick=setTimeout(scanFrame,200)
   }
   tick=setTimeout(scanFrame,200)
  }catch{stopCamera();err(Error('Camera unavailable. Choose Open QR image or use your username.'))}
  finally{button.disabled=false}
 }
}

function securityDesk(){
 const sheet=document.querySelector('.sheet')
 if(!sheet||demo)return
 sheet.querySelector('h1').insertAdjacentHTML('afterend','<div class="secureDesk"><div><small>Sign-in name</small><strong></strong></div>'+action('manageDevices','Signed-in devices','pill plain')+action('changePassword','Change password','pill plain')+action('forgetHere','Sign out here','link')+'<button type="button" class="link" id="forgetAll">Sign out everywhere</button></div>')
 $('.secureDesk strong').textContent=user.name
 $('#forgetHere').onclick=async()=>{await api('logout',{value:'device'});location.replace('/login')}
 $('#forgetAll').onclick=async()=>{if(confirm('Sign out everywhere and clear remembered devices?')){await api('forget');location.replace('/login')}}
 $('#manageDevices').onclick=async()=>{
  popup(tag('Account security')+'<h3>Signed-in devices</h3><div id="deviceList"><p class="skeletonLine"></p><p class="skeletonLine"></p></div>')
  const fmt=sec=>sec?new Date(sec*1000).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'Active'
  async function loadDevices(){
   const rows=await api('devices')
   const box=$('#deviceList')
   if(!box)return
   box.innerHTML=(rows.length?rows.map(d=>'<div class="deviceRow"><div><b>'+esc(d.device)+(d.current?' <span class="badge">This device</span>':'')+'</b><small>Last active: '+esc(fmt(d.seen||d.created))+' · Expires '+esc(new Date(d.expires*1000).toLocaleDateString('en-IN',{day:'numeric',month:'short'}))+'</small></div>'+action('dev_'+d.id,d.current?'Sign out':'Remove','link')+'</div>').join(''):'<p>No active sessions.</p>')+'<div class="row" style="margin-top:16px">'+action('devAll','Sign out everywhere','pill plain')+'</div>'
   for(const d of rows){
    const btn=$('#dev_'+d.id)
    if(btn)btn.onclick=async()=>{
     if(!confirm(d.current?'Sign out on this device?':'Sign out '+d.device+'?'))return
     btn.disabled=true
     const res=await api('revokeDevice',{value:d.id})
     if(res.revokedSelf||d.current)return location.replace('/login')
     notify('Signed out '+d.device)
     await loadDevices()
    }
   }
   $('#devAll').onclick=async()=>{if(confirm('Sign out everywhere?')){await api('forget');location.replace('/login')}}
  }
  loadDevices().catch(fail)
 }
 $('#changePassword').onclick=async()=>{
  const info=await api('passwordInfo')
  popup(tag('My desk')+'<h3>Change password</h3><p>'+(info.first?'Enter the starter password printed on your card as your current password. ':'')+'Choose at least 8 characters. Saving signs you out everywhere.</p><form class="form" id="passwordForm">'+field('current','Current password','','password',160)+field('next','New password','','password',128)+field('repeat','Confirm new password','','password',128)+'<label class="showPass"><input type="checkbox" id="reveal"> Show passwords</label><label class="showPass"><input type="checkbox" name="revokeQr" id="revokeQr"> Also invalidate my old QR card (if lost or shared)</label>'+submit('Save new password')+'</form>')
  const f=$('#passwordForm')
  for(const input of f.querySelectorAll('input[type=password]')){input.autocomplete=input.name==='current'?'current-password':'new-password';input.required=true}
  $('#reveal').onchange=e=>f.querySelectorAll('input[name=current],input[name=next],input[name=repeat]').forEach(i=>i.type=e.target.checked?'text':'password')
  form('#passwordForm',async d=>{
   if(d.next!==d.repeat)throw Error('The new passwords don’t match.')
   if(d.next===d.current||d.next.trim().length<8)throw Error('Choose a different password with at least 8 characters.')
   await api('passwordChange',{proof:info.first?await temporary(user.id,d.current):await derive(d.current,info.salt,info.iters||600000),value:{password:d.next,revokeQr:!!$('#revokeQr')?.checked}})
   location.replace('/login?changed=1')
  })
 }
}
