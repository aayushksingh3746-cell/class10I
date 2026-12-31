const enc=new TextEncoder()
const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('')
const hash=str=>crypto.subtle.digest('SHA-256',enc.encode(str))
async function temporary(id,str){return btoa(String.fromCharCode(...new Uint8Array(await hash('10I/'+id+'/'+str.replace(/[-\s]/g,'').toUpperCase())))).replaceAll('/','_').replaceAll('+','-').slice(0,43)}
async function derive(pass,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:600000,hash:'SHA-256'},key,256))
}
function login(){
 const fixed=route==='admin',next=route==='login'?params.get('next'):route
 if(user&&!ticket)return location.replace(go(admin()?'admin':'desk'))
 shell('<div class="signin"><img src="1.jpg" alt="An empty classroom"><section>'+tag(fixed?'Committee · Class 10 I':'Class 10 I · Members')+'<div id="gate"></div><p class="alert" id="error" role="alert"></p></section></div>',true)
 const gate=$('#gate')
 function enter(id){
 const target=id==='admin'?'admin':Object.hasOwn(tabs,next)||['wall','thoughts','desk','photos','fun','quiz','farewell'].includes(next)?next:'desk'
 if(demo&&location.hash===go(target))start();else location.assign(go(target))
 }
 if(demo){
 gate.innerHTML='<h1>Offline tour</h1><p>Choose a sample view. These buttons only exist in this offline file. Changes disappear when you reload.</p><div class="stack">'+(fixed?'':action('pupil','Student preview')+action('staff','Teacher preview','pill plain'))+action('boss','Admin preview','pill plain')+'</div>'
 for(const [k,id] of Object.entries({boss:'admin',staff:'t_1',pupil:'stu_01'}))if($('#'+k))$('#'+k).onclick=async()=>{await api('login',{id});enter(id)}
 return
 }
 const err=e=>$('#error').textContent=e.message
 async function open(id,key,pass){
  $('#error').textContent=''
  stopCamera();const info=await api('challenge',{id,key})
  if(info.first&&!key){
   if(!pass)throw Error('Enter the temporary password from your pass.')
   key=pass.length===43?pass:await temporary(info.id,pass)
   await api('challenge',{id:info.id,key})
   pass=''
  }
  async function finish(password){
   if(info.first&&(password.trim().length<12||password===key||await temporary(info.id,password)===key))throw Error('Choose a new password of at least 12 characters.')
   const result=await api('login',{id:info.id,key,proof:await derive(password,info.salt),value:info.first})
   enter(result.id)
  }
  if(pass&&!info.first)return finish(pass)
  gate.innerHTML='<h1>'+(info.first?'Set a password':'Welcome back')+'</h1><p>Username · '+esc(info.id)+'</p><form class="form">'+field('pass',info.first?'New password · 12+ characters':'Password','','password')+(info.first?field('again','Confirm password','','password'):'')+submit('Continue →')+link('login','Use another pass','link')+'</form>'
  passwordTools(info.first);form('#gate form',async d=>{try{if(info.first&&d.pass!==d.again)throw Error('Passwords do not match.');await finish(d.pass)}catch(e){err(e)}})
 }
 function confirmKey(key){
  stopCamera();$('#error').textContent=''
  gate.innerHTML='<h1>Pass received</h1><p>Continue to your private desk on this device?</p>'+action('confirm','Continue with QR →')+' '+link('login','Cancel','link')
  $('#confirm').onclick=()=>open('',key,'').catch(err)
 }
 if(ticket){confirmKey(ticket);ticket='';return}
 gate.innerHTML='<h1>'+(fixed?'Admin sign in':'Welcome back')+'</h1><p>Use your personal pass. First visit? Enter your temporary password and choose a new one.</p><form class="form">'+field('id','Username or roll number',fixed?'admin':'')+field('pass','Password','','password')+submit('Sign in →')+'</form><p class="muted">Or scan your QR with your phone camera.</p><input hidden type="file" id="qr" accept="image/*">'+action('scan',icon('qr')+' Open QR image','pill plain')+'<p class="muted">Lost your pass? Contact the farewell committee in person.</p>'
 $('[name=pass]').autocomplete='current-password';$('[name=id]').autocomplete='username'
 form('#gate form',async d=>{try{
  let id=d.id.trim().toLowerCase()
  if(!d.pass)throw Error('Enter your password.')
  if(d.pass.length===43&&!id)return await open(id,d.pass,'')
  if(!id)throw Error('Enter a username or roll number.')
  await open(id,'',d.pass)
 }catch(e){err(e)}})
 passwordTools(false);installCamera(confirmKey,err)
 $('#scan').onclick=()=>$('#qr').click()
 $('#qr').onchange=async e=>{
  try{
   const img=await createImageBitmap(e.target.files[0]),c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(img.width,img.height))
   c.width=img.width*scale;c.height=img.height*scale
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height)
   const data=qrReader(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
   const u=new URL(data.data)
   if(u.origin!==location.origin||!/^#k=[\w-]{43}$/.test(u.hash))throw Error()
   confirmKey(u.hash.slice(3))
  }catch{err(Error('Use an original QR image for this website.'))}
 }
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
 const button=$('#camera'),video=$('#lens'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 let stream=null,interval=0,request=0
 stopCamera=()=>{
  request++
  clearInterval(interval);stream?.getTracks().forEach(t=>t.stop());stream=null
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
   const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
   if(!button.isConnected||attempt!==request){feed.getTracks().forEach(t=>t.stop());return}
   stream=feed;video.srcObject=stream;video.hidden=false;button.textContent='Stop camera';await video.play()
   if(attempt!==request)return
   interval=setInterval(()=>{
    if(!video.videoWidth||video.readyState<2)return
    const scale=Math.min(1,850/Math.max(video.videoWidth,video.videoHeight))
    canvas.width=video.videoWidth*scale;canvas.height=video.videoHeight*scale
    ctx.drawImage(video,0,0,canvas.width,canvas.height)
    const data=qrReader(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height)
    if(!data)return
    try{
     const u=new URL(data.data)
     if(u.origin!==location.origin||!/^#k=[\w-]{43}$/.test(u.hash))throw Error()
     confirm(u.hash.slice(3))
    }catch{err(Error('Scan a yearbook pass issued for this site.'))}
   },180)
  }catch{stopCamera();err(Error('Camera unavailable. Choose Open QR image or use your username.'))}
  finally{button.disabled=false}
 }
}
