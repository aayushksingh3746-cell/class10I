

const DEMO=location.protocol==='file:';
if(DEMO)scanned='';
const SAMPLE=null;
const $=id=>document.getElementById(id), page=$('page'),modal=$('modal'),inside=$('inside');
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const staff=Array.from({length:9},(_,i)=>['Teacher '+(i+1),'','','']),tributes=[];
if(DEMO){
 ['English · Class teacher','English','Hindi','Maths','Social Science','Chemistry','Physics','AI','Marketing'].forEach((subject,i)=>{
 staff[i][1]=subject;staff[i][2]='Offline layout preview';staff[i][3]='Classroom memories are in the private edition.';
 tributes.push([subject,'Sign in on the deployed site for the full story.','Class 10 I','About this preview','No member data is loaded offline.'])
 })
}
function portrait(id,label){return `<div class="portrait" data-face="${id}"><span>${label}</span></div>`}
let pictures={},demoPics={};
function paint(){document.querySelectorAll('[data-face]').forEach(el=>{let src=pictures[el.dataset.face];if(src){let img=new Image();img.alt='';img.src=src;el.replaceChildren(img)}})}
async function faces(dest){
 let v=epoch;paint();try{let data=DEMO?demoPics:(await request({op:'portraits',dest})).pictures;if(v!==epoch)return;Object.assign(pictures,data);paint()}catch{if(v===epoch)tell('Could not load photos. Please retry.')}
}
function emblem(i){
 const mark=['Aa','Q?','क','π','N↑','H₂O','F = ma','0 1','₹'][i];
 return mark+'<small>Lesson 0'+(i+1)+'</small>'
}
function tribute(i){
 const [title,story,thanks,q,answer]=tributes[i],a=staff[i],note=state.notes.find(n=>n.author==='t_'+(i+1)&&n.target==='batch'&&n.published);
 popup(`<div class="tribute"><div class="eyebrow">Chapter 02 · Lesson ${i+1} / 09</div>${portrait('t_'+(i+1),emblem(i))}<h2>${a[0]}</h2><small>${a[1]}</small><h3>${title}</h3><p>${esc(copy('story'+i)||story)}</p><blockquote>${a[3]}</blockquote><details><summary>${q}</summary>${answer}</details><p class="thanks">${thanks}</p>${note?`<h3>To all 44 of us</h3><p>${esc(note.body)}</p>`:''}<div class="row"><button class="outline" id="prior">← Previous</button><button class="btn" id="onward">${i===8?'Final roll call':'Next story →'}</button></div></div>`);paint();
 $('prior').onclick=()=>tribute((i+8)%9);$('onward').onclick=()=>i===8?rollCall():tribute(i+1)
}
function teachers(){
 page.innerHTML=`<div class="eyebrow">Chapter 02 · The people behind the chalk</div><h1>The legends who <em>survived us.</em></h1><p>Our classroom memories, retold by 10 I. Open a portrait to read the lesson.</p><details><summary>Trivedi Trio</summary>Hindi, Physics and AI. Call out “Trivedi Sir” and be ready for all three subjects.</details><div class="faculty">${staff.map((a,i)=>`<button data-chapter="${i}">${portrait('t_'+(i+1),emblem(i))}<small class="label">${a[1]}</small><h3>${a[0]}</h3><p>${a[2]}</p><b>Read lesson ↗</b></button>`).join('')}</div><a class="btn" href="#fun">Catchphrase board →</a>`;faces('teachers')
}
function studioFaces(w,id='t_1'){
 const own=state.me!=='admin',people=own?[person(state.me)]:state.accounts.filter(a=>a.id.startsWith('t_'));
 w.innerHTML=`<form id="porForm"><h3>${own?'My photograph':'Teacher portraits'}</h3><p>Visible to signed-in members. Choose an approved image under 15 MB.</p><div class="duo"><div>${portrait(id,'10 I')}<canvas id="cropFace" width="480" height="600" hidden></canvas></div><div>
 <label>${own?'My name':'Teacher'}<select id="faceName">${people.map(a=>`<option value="${a.id}" ${id===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
 <input type="file" id="faceFile" accept="image/jpeg,image/png,image/webp" aria-label="Choose a portrait">
 <label>Zoom<input id="mag" type="range" min="100" max="300" value="100"></label><label>Horizontal<input id="xx" type="range" value="50"></label><label>Vertical<input id="yy" type="range" value="50"></label>
 <label><input type="checkbox" id="okFace"> I have permission to share this photo.</label><div class="actions"><button class="btn" disabled id="saveFace">Save portrait</button><button id="deleteFace" type="button">Remove</button></div><p id="faceStatus" role="status"></p></div></div></form>`;
 const form=$('porForm'),cv=$('cropFace'),box=form.querySelector('.portrait'),status=$('faceStatus');let bmp;
 faces(own?'students':'teachers');
 $('faceName').onchange=e=>{if(!form.dataset.dirty||confirm('Discard this crop?'))studioFaces(w,e.target.value);else e.target.value=id};
 function draw(){if(!bmp)return;let r=Math.max(480/bmp.width,600/bmp.height)*$('mag').value/100,x=480/r,y=600/r;cv.getContext('2d').drawImage(bmp,(bmp.width-x)*$('xx').value/100,(bmp.height-y)*$('yy').value/100,x,y,0,0,480,600);cv.hidden=false;box.hidden=true;form.dataset.dirty=1}
 form.oninput=e=>{if(e.target.type==='range')draw()};
 $('faceFile').onchange=async e=>{let file=e.target.files[0];$('saveFace').disabled=true;$('okFace').checked=false;status.textContent='';try{if(!file||file.size>15728640||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();bmp=await createImageBitmap(file);if(form.isConnected){draw();$('saveFace').disabled=false}}catch{status.textContent='Choose a smaller JPEG, PNG or WebP.'}};
 async function send(remove){
 if(remove&&!confirm('Remove this portrait?'))return;
 if(!remove&&!$('okFace').checked){status.textContent='Confirm permission first.';return}
 let msg='';if(!remove)for(let q=.89;q>.2;q-=.1){msg=cv.toDataURL('image/jpeg',q);if(msg.length<180000)break}
 form.inert=true;let v=epoch;
 try{if(!DEMO)await request({op:'portrait',dest:id,msg,details:{consent:!remove,remove}});else demoPics[id]=msg;
 if(v!==epoch)return;pictures[id]=msg;if(form.isConnected){delete form.dataset.dirty;if(own)modal.close();else studioFaces(w,id);tell(remove?'Removed':'Portrait saved')}}catch(e){status.textContent=e.message}finally{form.inert=false}
 }
 form.onsubmit=e=>{e.preventDefault();send(false)};$('deleteFace').onclick=()=>send(true)
}

const teacher=id=>staff[Number(id.slice(2))-1]?.[0]||'Teacher';
const captions=['Our school · L.B.S. Marg','Last bench, first love','Kal se pakka padhai','Group study. Allegedly.','Same gang, different plans','The syllabus won.'];
let choices={},state,token='',route,timeout,epoch=0;
$('warning').hidden=!DEMO;
function tell(msg){clearTimeout(timeout);$('toast').hidden=false;$('toast').textContent=msg;timeout=setTimeout(()=>$('toast').hidden=true,3800)}
function dirtyModal(){return !!inside.querySelector('form[data-dirty]')}
function dismiss(){if(!dirtyModal()||confirm('Discard the changes you have not saved?'))modal.close()}
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
inside.addEventListener('input',e=>{const f=e.target.closest('#letter,#entry');if(f)f.dataset.dirty='1'})
window.addEventListener('beforeunload',e=>{if(dirtyModal()||page.querySelector('[data-dirty]')){e.preventDefault();e.returnValue=''}})
function popup(html,zoom=false){inside.innerHTML=html;modal.classList.toggle('zoom',zoom);if(!modal.open)modal.showModal();modal.scrollTop=0}
$('close').onclick=dismiss;
modal.onclose=()=>{
 if(modal.open)return;
 inside.replaceChildren();scanned='';
 if(!state&&!['home','story','contact'].includes(route)){history.replaceState(null,'',DEMO?location.pathname:'/');render()}
};
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()}});
document.addEventListener('keydown',e=>{
 if(modal.open&&modal.classList.contains('zoom')){
 if(e.key==='ArrowRight')$('next')?.click();
 if(e.key==='ArrowLeft')$('prev')?.click()
 }
 if(e.key==='Escape'&&document.querySelector('nav.open'))$('menu').click()
});
document.addEventListener('click',e=>{if(!e.target.closest('header')&&document.querySelector('nav.open'))$('menu').click()});

$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('open'));
$('music').onclick=async()=>{const t=$('track');try{if(t.paused)await t.play();else t.pause();$('music').setAttribute('aria-pressed',String(!t.paused));$('music').title=t.paused?'Play Last Bell':'Pause Last Bell'}catch{tell('Keep bell.mp3 beside index.html to play the tape.')}};
async function request(args,key=token){
 let r;try{r=await fetch('/api/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:key,proof,...args}),cache:'no-store',signal:AbortSignal.timeout(25000)})}catch(error){throw Error(error.name==='TimeoutError'?'The request timed out. Refresh to check whether your change was saved.':'Connection lost. Check your internet and try again.')}
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Login service unavailable. Ask the committee to check /api/health.');
 if(!r.ok){if((r.status===401||r.status===403)&&state&&key===token){logout();tell('Please sign in again.')}const data=await r.json().catch(()=>({}));throw Error(data.message||'Please check the code and try again.')}
 return r.json()
}
const isTeacher=()=>state?.me.startsWith('t_');
const person=id=>state.students.find(s=>s.id===id);
function demo(){
 state={content:demoContent,me:'stu_01',students:Array.from({length:44},(_,i)=>({id:'stu_'+String(i+1).padStart(2,'0'),name:'Classmate '+(i+1)})),notes:[],signs:[],links:{email:'committee@example.com'}}
}
function go(where){if(location.hash==='#'+where)render();else location.hash=where}
let cameraFeed,scanFrame;
function stopScan(){
 cancelAnimationFrame(scanFrame);cameraFeed?.getTracks().forEach(track=>track.stop());cameraFeed=null;
 const v=$('viewfinder');if(v){v.srcObject=null;v.hidden=true}
 if($('scanQR'))$('scanQR').textContent='Scan QR'
}
modal.addEventListener('close',stopScan);
window.addEventListener('pagehide',stopScan);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopScan()});
const makeTemp=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b%32]).join('');
async function passKey(user,temp){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('10I/'+user+'/'+temp.replace(/[-\s]/g,'').toUpperCase()));
 return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
}
async function passwordProof(value,salt){
 const enc=new TextEncoder(),material=await crypto.subtle.importKey('raw',enc.encode(value),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:600000,hash:'SHA-256'},material,256))
}
const tabKey='aps-yearbook-v6';
function remember(id){
 try{if(id)sessionStorage.setItem(tabKey,id);else sessionStorage.removeItem(tabKey)}catch{}
}
function forget(){
 let id=token;
 try{if(!id)id=sessionStorage.getItem(tabKey)}catch{}
 remember('');
 if(!DEMO&&id?.startsWith('session:'))fetch('/api/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:id,op:'logout'}),keepalive:true}).catch(()=>{})
}
async function startBook(){
 let saved;
 if(!DEMO&&!scanned)try{saved=sessionStorage.getItem(tabKey)}catch{}
 if(scanned)forget();
 if(saved?.startsWith('session:')){
 page.innerHTML='<p role="status">Opening your yearbook…</p>';
 try{
 const data=await request({op:'read'},saved);
 token=saved;state=data;if(data.me==='admin')try{const t=sessionStorage.getItem('aps-tab');if(Object.hasOwn(tabs,t))section=t}catch{}lastUse=Date.now();applyContent()
 }catch{remember('');tell('Please sign in again.')}
 }
 render();if(scanned&&!modal.open)login();loadScenes()
}
setInterval(()=>{
 if(state&&token.startsWith('session:')&&document.visibilityState==='visible'&&Date.now()-lastUse<120000)request({op:'keep'}).catch(()=>{})
},120000);

function enter(data,key,p,next){
 if(data.sessionKey){key=data.sessionKey;p='';remember(key)}
 proof=p;state=data;token=key;loadScenes();lastUse=Date.now();applyContent();modal.close();go(data.me==='admin'?'admin':next)
}


function login(next='desk'){
 if(document.querySelector('nav.open'))$('menu').click();
 if(DEMO){demo();slides={...demoSlides};applyContent();if(next==='admin'){state.me='admin';state.accounts=state.students.concat(staff.map((a,i)=>({name:'Teacher '+(i+1),id:'t_'+(i+1)}))).map((a,i)=>({...a,active:i<36,claimed:i<28,expires:Math.floor(Date.now()/1000)+86400*(i+1)}));state.feedback=[];state.content=demoContent;slides={...demoSlides};go('admin');return}go(next);return}
 stopScan();
 popup(`<div class="label">Class 10 I &nbsp; / &nbsp; Member access</div><h2>${next==='admin'?'Admin sign-in':'Welcome back'}</h2>
 <form id="gate"><div class="qrOptions"><button type="button" class="outline" id="scanQR">Scan QR</button><button type="button" class="outline" id="choose">Open QR image</button></div>
 <video id="viewfinder" playsinline muted hidden></video>
 <input type="file" id="file" accept="image/png,image/jpeg,image/webp" hidden>
 <div class="or">or use your username</div>
 <label>Username<input id="username" autocomplete="username" name="username" autocapitalize="off" spellcheck="false" placeholder="e.g. stu_01" value="${next==='admin'?'admin':''}" ${next==='admin'?'readonly':''}></label>
 <label>Password<input name="code" type="password" autocomplete="current-password" placeholder="Temporary or personal password" maxlength="160" required></label>
 <div class="entryActions"><label><input type="checkbox" id="showPassword"> Show password</label></div>
 <button class="btn">Sign in →</button><p id="error" role="alert"></p></form>
 <small>First visit? Use the temporary password on your private pass. You’ll choose a new password before entering.</small>`);
 const g=$('gate'),file=$('file'),err=$('error');
 $('showPassword').onchange=e=>g.code.type=e.target.checked?'text':'password';
 $('scanQR').onclick=async()=>{
 if(cameraFeed){stopScan();return}
 const video=$('viewfinder'),canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
 err.textContent='';$('scanQR').disabled=true;
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
 if(!g.isConnected||!modal.open||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
 cameraFeed=stream;video.srcObject=stream;video.hidden=false;await video.play();$('scanQR').textContent='Stop camera';
 let last=0;
 function look(now){
 if(cameraFeed!==stream||!video.isConnected)return;
 if(now-last>220&&video.videoWidth&&video.readyState>=2){
 last=now;canvas.width=Math.min(video.videoWidth,800);canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);
 c.drawImage(video,0,0,canvas.width,canvas.height);
 const found=qrReader(c.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
 if(found){stopScan();use(readKey(found.data));return}
 }
 scanFrame=requestAnimationFrame(look)
 }
 scanFrame=requestAnimationFrame(look)
 }catch{stopScan();err.textContent='Camera unavailable. Open a saved QR image or use your username.'}finally{if(g.isConnected&&$('scanQR'))$('scanQR').disabled=false}
 };


 g.insertAdjacentHTML('afterend','<details id="infoBox"><summary>Having trouble signing in?</summary><p>Use the latest QR or your username. For an old pass, paste the 43-character code as your password with the username blank. Admin can paste the code from line 3 of admin.txt. A replacement QR keeps your password. If you forgot it, contact the committee privately.</p><button id="recheck" type="button">Check login service</button><p role="status" id="healthStatus"></p></details>');
 $('recheck').onclick=async e=>{
 const out=$('healthStatus');e.target.disabled=true;out.textContent='Checking…';
 try{const res=await fetch('/api/health',{cache:'no-store',signal:AbortSignal.timeout(10000)});const info=await res.json();out.textContent=res.ok&&info.message==='Ready'?'Service connected. Check that your pass is current.':info.message||'Ask the committee to check the server.'}catch{out.textContent='Could not reach the login service. Check your connection.'}finally{e.target.disabled=false}
 };
 let pending=false;
 async function use(key){
 if(!/^[A-Za-z0-9_-]{43}$/.test(key)){err.textContent='Use the full code from your pass or open its QR image.';return}
 if(pending)return;pending=true;g.querySelectorAll('button').forEach(b=>b.disabled=true);err.textContent='Checking your pass…';
 try{await unlock(key,next==='admin'?'admin':'',next,g)}catch(e){err.textContent=e.message;g.querySelectorAll('button').forEach(b=>b.disabled=false)}finally{pending=false}
 }
 function readKey(v){
 const clean=v.trim().split('#k=').pop().trim();
 const found=clean.match(/[A-Za-z0-9_-]{43}/g);
 return found?.length===1&&!/[A-Za-z0-9_-]{44}/.test(clean)?found[0]:clean
 }
 g.onsubmit=async e=>{
 e.preventDefault();stopScan();if(pending)return;
 const user=g.username.value.trim().toLowerCase(),value=g.code.value;
 if((!user||next==='admin')&&/^[A-Za-z0-9_-]{43}$/.test(readKey(value))&&(!user||value.trim().length===43)){
 return use(readKey(value))
 }
 if(!user){err.textContent='Enter the username printed on your pass.';return}
 pending=true;err.textContent='Checking your account…';const b=g.querySelector('.btn');b.disabled=true;
 try{
 const key='user:'+user;
 const challenge=await request({op:'challenge',identity_input:user},key);
 if(!modal.open||!g.isConnected)return;
 if(challenge.first){
 const access=/^[A-Za-z0-9_-]{43}$/.test(value.trim())?value.trim():await passKey(user,value);
 await unlock(access,user,next,g,value);return
 }
 const p=await passwordProof(value,challenge.salt);
 if(!modal.open||!g.isConnected)return;
 const data=await request({op:'read',startSession:true,proof:p},key);
 if(modal.open&&g.isConnected)enter(data,key,p,next)
 }catch(ex){err.textContent=ex.message}finally{pending=false;b.disabled=false}
 };
 $('choose').onclick=()=>{stopScan();file.click()};


 file.onchange=async()=>{
 const img=file.files[0];if(!img)return;
 try{
 const bmp=await createImageBitmap(img),scale=Math.min(1,1500/Math.max(bmp.width,bmp.height)),canvas=document.createElement('canvas');
 canvas.width=bmp.width*scale;canvas.height=bmp.height*scale;
 const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
 const qr=qrReader(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
 if(!qr)throw Error();
 if(g.isConnected&&modal.open)await use(readKey(qr.data))
 }catch{err.textContent='Couldn’t read this image. Try the original QR PNG or paste your code.'}finally{file.value=''}
 };
 if(scanned){const key=scanned;scanned='';g.innerHTML='<p>Your personal pass is ready.</p><button type="button" class="btn" id="confirmQR">Continue with this pass →</button>';g.append(err);$('confirmQR').onclick=()=>use(key)}
}
$('quickExit').onclick=logout;
$('desk').onclick=()=>state?go('desk'):login();

function logout(){forget();try{sessionStorage.removeItem("aps-tab")}catch{}pictures={};page.querySelectorAll('[data-dirty]').forEach(f=>delete f.dataset.dirty);if(DEMO){demoContent=state?.content||demoContent;demoSlides={...slides}}proof='';section='overview';editorSection=0;picked='';choices={};epoch++;token=scanned='';state=null;slides=DEMO?Object.fromEntries(Object.entries(demoSlides).filter(([k,v])=>v.access==='public')):{};current=0;filterBy='all';teacherSearch='';noteView='all';applyContent();modal.close();go('home');loadScenes()}
async function save(btn,args,done){
 const version=epoch;btn.disabled=true;
 try{
 if(DEMO){
 if(args.op==='eraseNote')state.notes=state.notes.filter(n=>n.target!==args.dest);
 if(args.op==='publish')state.content=args.details;
 if(args.op==='links')state.links=args.details;
 if(args.op==='clear'){let p=person(args.dest);if(p)p.profile={};delete pictures[args.dest];delete demoPics[args.dest];state.accounts.find(a=>a.id===args.dest).elective=''}
 if(args.op==='revoke')state.accounts.find(a=>a.id===args.dest).active=false;
 if(args.op==='note'){state.notes=state.notes.filter(n=>n.target!==args.dest);state.notes.push({author:state.me,target:args.dest,body:args.msg,published:args.pub})}
 if(args.op==='profile')person(state.me).profile=args.details;
 if(args.op==='sign')state.signs=args.msg?[{name:'Your preview',src:args.msg}]:[];
 }else{const data=await request(args);if(version!==epoch)return;if(args.op!=='read'&&!data.signs&&state.signs)data.signs=state.signs;state=data;applyContent()}
 if(btn.isConnected||args.op==='issue')done()
 }catch(e){if(modal.open&&$('formError'))$('formError').textContent=e.message;else tell(e.message)}finally{btn.disabled=false}
}
const fallback=[0,1,4],titles=['The school entrance','Our classroom','Together, always'];
let slides={},current=0,mediaSeq=0,demoSlides={},demoContent={};
function source(i){return slides[i]?.src||fallback[i]+'.jpg'}
function sceneTitle(i){return slides[i]?.caption||titles[i]}
function crop(i){return (slides[i]?.x??50)+'% '+(slides[i]?.y??50)+'%'}
async function loadScenes(){
 if(DEMO)return;
 const seq=++mediaSeq,owner=state?.me;
 try{
 const data=await request({op:owner?'memberScenes':'publicScenes'});
 if(seq!==mediaSeq||owner!==state?.me)return;
 slides=data.slides||{};
 if($('filmFrame'))showFrame(current);
 if($('sceneStudio')&&!$('sceneStudio').dataset.dirty)studio($('sceneStudio'));
 if($('overviewPhoto'))$('overviewPhoto').src=source(0);
 }catch(e){if(owner==='admin')tell('Photo service unavailable. Check the updated worker.js.')}
}
function showFrame(n){
 current=n;
 const film=$('filmFrame');if(!film)return;
 const pic=new Image();pic.alt=sceneTitle(n);pic.style.objectPosition=crop(n);
 pic.onload=()=>{if(film.lastChild!==pic)return;while(film.children.length>2)film.firstChild.remove();pic.classList.add('show')};
 pic.onerror=()=>{pic.onerror=null;pic.src=fallback[n]+'.jpg'};
 pic.src=source(n);film.append(pic);
 $('frame').textContent='0'+(n+1);$('scene').textContent=sceneTitle(n);
 $('frames').innerHTML=titles.map((t,i)=>`<button aria-label="View ${esc(sceneTitle(i))}" aria-pressed="${n===i}" data-slot="${i}"><img alt="" src="${source(i)}" style="object-position:${crop(i)}"></button>`).join('');
}
function studio(w){
 let slot=0,src;
 function draw(){
 const old=slides[slot];src=old?.src||'';
 w.innerHTML=`<div class="chooser">${titles.map((t,i)=>`<button type="button" data-slide="${i}" aria-pressed="${i===slot}"><img src="${source(i)}" alt=""><span>Photo 0${i+1}<small>${slides[i]?.access==='public'?'Public':slides[i]?'Members only':'Default'}</small></span></button>`).join('')}</div>
 <div class="studioBody"><div><div class="row"><h3>Cover preview</h3><button id="format" class="outline">Phone crop</button></div>
 <div class="cropBox"><img id="cropPic" alt="Cover preview" src="${source(slot)}"></div>
 <div class="position"><label>Horizontal focus<input id="x" type="range" min="0" max="100" value="${old?.x??50}"></label><label>Vertical focus<input id="y" type="range" min="0" max="100" value="${old?.y??50}"></label></div>
 <small>Focus changes appear when the image is cropped. The complete photo is shared with the chosen audience.</small></div>
 <form id="artwork" class="paper"><h3>Photo 0${slot+1}</h3><input hidden id="upload" type="file" accept="image/jpeg,image/png,image/webp"><button class="outline" type="button" id="pickPhoto">↑ Choose a photo</button><p id="size">JPEG, PNG or WebP · up to 15 MB</p>
 <label>Caption<input id="cap" maxlength="70" required value="${esc(sceneTitle(slot))}"></label>
 <label>Who can see this?<select id="access"><option value="members">Signed-in members only</option><option value="public" ${old?.access==='public'?'selected':''}>Everyone on the internet</option></select></label>
 <label><input type="checkbox" id="approve" required> I have permission to share this photo with this audience.</label>
 <div class="actions"><button id="publishPhoto" class="btn">${DEMO?'Apply to preview':'Publish photo'}</button>${old?'<button id="resetPhoto" type="button">Restore default</button>':''}</div><small role="status" id="photoStatus"></small></form></div>`;
 const pic=$('cropPic'),form=$('artwork'),status=$('photoStatus');
 function focus(){pic.style.objectPosition=$('x').value+'% '+$('y').value+'%'}
 focus();
 $('format').onclick=e=>{const narrow=pic.parentElement.classList.toggle('narrow');e.target.textContent=narrow?'Desktop crop':'Phone crop'};
 $('x').oninput=$('y').oninput=()=>{w.dataset.dirty='1';focus()};
 form.oninput=()=>w.dataset.dirty='1';
 $('access').onchange=()=>{$('approve').checked=false};
 $('publishPhoto').disabled=!old;
 w.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>{if(w.dataset.dirty&&!confirm('Discard unsaved changes?'))return;slot=Number(b.dataset.slide);delete w.dataset.dirty;draw()});
 $('pickPhoto').onclick=()=>$('upload').click();
 $('upload').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 src='';$('approve').checked=false;$('access').value='members';w.dataset.dirty='1';
 const submit=$('publishPhoto'),pick=$('pickPhoto');submit.disabled=pick.disabled=true;status.textContent='Preparing photo…';
 try{
 if(file.size>15*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPEG, PNG or WebP under 15 MB.');
 const bitmap=await createImageBitmap(file);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');let jpg;
 for(let side=1800;side>=480;side=Math.floor(side*.8)){
 const scale=Math.min(1,side/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 ctx.fillStyle='#f5f2e9';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 jpg=canvas.toDataURL('image/jpeg',.84);if(jpg.length<=410000)break
 }
 bitmap.close();if(!form.isConnected)return;
 if(jpg.length>410000)throw Error('Please try a smaller photo.');
 src=pic.src=jpg;$('approve').checked=false;$('access').value='members';
 $('size').textContent=canvas.width+' × '+canvas.height+' · '+Math.ceil(src.length*.75/1024)+' KB';status.textContent='Check the crop and audience before publishing.'
 }catch(err){if(form.isConnected){pic.removeAttribute('src');$('size').textContent='Choose a different file.';status.textContent=err.message}}finally{submit.disabled=!src;pick.disabled=false;e.target.value=''}
 };
 async function commit(reset=false){
 if(!reset&&!$('cap').value.trim()){status.textContent='Enter a caption.';return}if(!reset&&!src){status.textContent='Choose a photo first.';return}
 const details={slot,caption:$('cap').value.trim(),access:reset?'reset':$('access').value,consent:$('approve').checked,x:+$('x').value,y:+$('y').value};
 if(reset&&!confirm('Remove this upload and show the default photo?'))return;
 if(details.access==='public'&&!confirm('Anyone can view this image without signing in. Publish publicly?'))return;
 const v=epoch;
 try{
 w.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Saving…';
 if(DEMO){if(reset)delete slides[slot];else slides[slot]={...details,src}}
 else{
 const data=await request({op:'setScene',msg:reset?'':src,details});
 if(v!==epoch)return;
 mediaSeq++;slides=data.slides
 }
 if(form.isConnected){delete w.dataset.dirty;draw();tell(reset?'Default restored':DEMO?'Preview updated':'Cover photo published')}
 }catch(e){status.textContent=e.message}finally{w.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 form.onsubmit=e=>{e.preventDefault();commit()};if($('resetPhoto'))$('resetPhoto').onclick=()=>commit(true);
 }
 draw()
}

const contents=[['story','The last classroom','Our story'],['teachers','The people behind the chalk','Nine tributes'],['batch','The forty-four','Class directory'],['thoughts','In our own words','Student thoughts'],['photos','Footprints without evidence','Gallery'],['fun','After the bell','Doodles & awards'],['desk','Letters to 10 I','My desk'],['farewell','The last attendance','Epilogue']];
function cover(){
 page.innerHTML=`<section class="hero front"><div class="film" id="filmFrame"></div>
 <div class="imprint">Army Public School <span>·</span> L.B.S. Marg, Lucknow</div>
 <div class="typeset"><div class="kicker">Class 10 I &nbsp; / &nbsp; 2026–27</div>
 <h1>The Unwritten<br><em>Chapter.</em></h1>
 <p class="line"></p><div class="actions"><a class="btn" href="#story">Begin reading <span>→</span></a><button id="down">Contents ↓</button></div></div>
 <div class="sceneBar"><span id="scene"></span><span id="frame"></span> / 03<button id="back" aria-label="Previous scene">←</button><button id="forward" aria-label="Next scene">→</button></div><div hidden id="frames"></div></section>
 <section class="preface"><div><div class="eyebrow">Before you read</div><h2>Second floor.<br><em>Last corner.</em></h2></div><div><p>${esc(copy('intro'))}</p><a href="#story">Read the first chapter ↗</a></div></section>
 <section class="directory"><div class="eyebrow">Class 10 I &nbsp; / &nbsp; Annual edition</div><h2>Table of <em>contents</em></h2>
 ${contents.map(([id,n,d],i)=>`<a href="#${id}"><small>0${i+1}</small><h3>${n}</h3><span>${d}</span>↗</a>`).join('')}
 <p class="hand">${esc(copy('tag'))}</p></section>
 <section class="rollSection"><div class="eyebrow">A question for the class</div><h2>What will you <em>miss?</em></h2><p>Write in 30–40 words. Use another sheet if necessary.</p><button class="btn" data-roll>Answer the roll call →</button></section>`;
 $('back').onclick=()=>showFrame((current+2)%3);$('forward').onclick=()=>showFrame((current+1)%3);
 $('down').onclick=()=>page.querySelector('.directory').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 page.querySelector('.line').textContent=copy('headline');showFrame(current);
 let start;const hero=page.querySelector('.hero');
 hero.ontouchstart=e=>start=e.touches[0].clientX;
 hero.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>80)$(dx>0?'back':'forward').click()}
}
function story(){
 page.innerHTML=`<article class="reading"><div class="eyebrow">Chapter 01 &nbsp; / &nbsp; Our story</div><h1>The last <em>classroom.</em></h1><img src="0.jpg" alt="The flags in front of Army Public School, Lucknow"><small>Fig. 1.1 &nbsp; The way in, every morning.</small>
 <h3>Before you read</h3><p>${esc(copy('intro'))}</p>
 <p>Take the stairs to the second floor. Go right to the end. If the corridor is suddenly quiet, there’s a good chance our class teacher or Maths Sir is on the way.</p>
 <p>On paper we were one section. For one period we were two. Some of us studied the Bag of Words, some studied Marketing. On the matter of whether Physics should be replaced by games, however, the class spoke with one voice.</p>
 <blockquote>“Agli baar games leke chalunga.”</blockquote>
 <p>We never quite figured out when <em>agli baar</em> was. We did get a game of Werewolf with Sir, though. Ask anyone from 10 I what they remember about Physics.</p>
 <h3>${esc(copy('caption'))}</h3><p>For a whole year we said “kal milte hain” without checking the timetable. It only occurred to us at the end how lucky we were to be able to say it.</p>
 <details><summary>Oral comprehension check</summary><p>On which days did the class look a little smaller?</p><details><summary>Check your answer</summary>Maths class tests. Full marks if you were there.</details></details>
 <h3>Words we used differently</h3>
 <dl class="gloss"><dt>Agli baar</dt><dd>A unit of time used to schedule a games period. Duration unknown.</dd><dt>Study hour</dt><dd>Something we were meant to fill in yesterday.</dd><dt>Last corner</dt><dd>The second-floor landmark all 44 of us could find without a map.</dd></dl>
 <section class="syllabus"><div class="label">Thinking about the text &nbsp; / &nbsp; 1 mark</div><h3>What was the unexpected part of our Physics syllabus?</h3><button data-option="0">A free period</button><button data-option="1">Werewolf</button><button data-option="2">Marketing</button><output id="answer" aria-live="polite"></output></section>
 <div class="actions"><a class="btn" href="#teachers">02 &nbsp; Meet our teachers →</a><a href="https://aps-robotics-lab.github.io/sanskari-bacche/index.html" target="_blank" rel="noreferrer">Teachers’ Day archive ↗</a></div></article>`;
 page.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{page.querySelectorAll('[data-option]').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));$('answer').textContent=['That was the request. Try again!','Full marks. For once, our games request worked.','Right class, different period. Try again.'][+b.dataset.option]})
}
function thoughts(){
 const list=state.students.filter(s=>s.profile?.thought?.trim());
 page.innerHTML=`<div class="eyebrow">Chapter 04 · Student thoughts</div><h1>In our <em>own words.</em></h1><p>What will you miss about the last classroom beside the stairs?</p>${isTeacher()||state.me==='admin'?'':'<button class="btn" id="write">Write or edit my answer →</button>'}<section class="voices">${list.map(s=>`<article><p>${esc(s.profile.thought)}</p><b>— ${esc(s.name)}</b></article>`).join('')||'<p>The first page is still blank.</p>'}</section>`;
 if($('write'))$('write').onclick=()=>{profile(person(state.me),true);inside.querySelector('[name=thought]').focus()}
}
function farewell(){
 let i=0,timer;
 page.innerHTML=`<article class="reading"><div class="eyebrow">08 / Epilogue</div><h1>The last <em>attendance.</em></h1><section id="register"></section><p class="actions"><button id="prevName">← Back</button><button class="btn" id="playNames">Play</button><button id="nextName">Next →</button><button data-roll>Final report ↗</button></p></article>`;
 const box=$('register');
 function draw(){let s=state.students[i];box.innerHTML=s?`<small>${i+1} / ${state.students.length}</small><h2>${esc(s.name)}</h2><p>${esc(s.profile?.thought||s.profile?.quote||'Present, Ma’am!')}</p>`:'<h2>All present, Ma’am.</h2><p>One last time.</p>'; $('prevName').disabled=!i;$('nextName').disabled=!s;if(!s)stop()}
 function stop(){clearInterval(timer);timer=null;if($('playNames'))$('playNames').textContent='Play'}
 $('playNames').onclick=e=>{if(timer)return stop();if(i>=state.students.length){i=0;draw()}e.target.textContent='Pause';timer=setInterval(()=>{if(!box.isConnected)return clearInterval(timer);i++;draw()},4600)};
 $('prevName').onclick=()=>{i--;draw()};$('nextName').onclick=()=>{i++;draw()};draw()
}


function rollCall(){
 const name=state?(isTeacher()?teacher(state.me):esc(person(state.me)?.name||'Class 10 I')):'Class 10 I';
 popup(`<div class="roll"><div class="label">The final period · 2026–27</div><h2>One last attendance.</h2><p>The register opens. A familiar voice calls out…</p><h3>${name}?</h3><button id="present" class="btn">${isTeacher()?'All present':'Present, Ma’am!'} →</button><small>Just a memory. No attendance is recorded.</small></div>`);
 $('present').onclick=()=>{
 popup(`<div class="report"><div class="eyebrow">10 I · Class report</div><h2>All 44 of us.</h2><small>Final assessment by the last bench</small>
 ${[['Sharing lunch before lunch',100],['Staying silent after “last warning”',3],['Finding pens before an exam',42],['Saving a seat for a friend',100]].map(([n,v])=>`<div class="metric"><span>${n}</span><b>${v}/100</b><div><i style="width:${v}%"></i></div></div>`).join('')}
 <p class="thanks">Result · Promoted to “remember when…”</p><button class="outline" id="lastLetter">Open the last letter →</button></div>`)
 $('lastLetter').onclick=()=>popup(`<div class="tribute"><div class="eyebrow">From 10 I, with love</div><h2>Before we go.</h2><p style="white-space:pre-line">${esc(state?copy('letter'):defaults.letter)}</p><p class="thanks">L.B.S. Marg, Lucknow · 2026–27</p><button class="outline" id="finish">Back to the yearbook</button></div>`)
 }
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-chapter]'))tribute(Number(e.target.closest('[data-chapter]').dataset.chapter));
 if(e.target.closest('[data-roll]'))rollCall();
 if(e.target.closest('#finish')){modal.close();go('home')}
})



const fields={nick:'Nickname',quote:'My quote',likely:'Most likely to…',memory:'Favourite memory',thought:'Our Thoughts · shared with the class'};
function matches(q){return state.students.filter(s=>[s.name,s.id,s.roll??'',s.profile?.nick||''].join(' ').toLowerCase().includes(q.trim().toLowerCase()))}
function batch(){
 page.innerHTML=`<div class="eyebrow">Chapter 03 &nbsp; / &nbsp; The forty-four</div><h1>Our <em>class.</em></h1><p>${DEMO?'Offline preview · Names are placeholders. Changes stay in this tab.':'44 names. Find your bench partner, or open your own page to fill it in.'}</p><select aria-label="Filter by elective" id="bySubject"><option value="">All electives</option><option>AI</option><option>Marketing</option></select><label>Search the yearbook<input type="search" id="search" autocomplete="off" placeholder="Name, nickname, ID or roll"></label><div class="grid" id="list"></div>`;
 ($('search').oninput=()=>{$('list').innerHTML=matches($('search').value).filter(s=>!$('bySubject').value||s.profile?.elective===$('bySubject').value).map(s=>`<button data-id="${s.id}" class="student note">${portrait(s.id,esc(s.name.split(' ').slice(0,2).map(n=>n[0]).join('')))}<span class="subject">${esc(s.profile?.elective)}</span> 
<small>${s.roll?'Roll '+s.roll:s.id}</small><b>↗</b><h3>${esc(s.name)}</h3></button>`).join('')||'No match. Try a first name.';paint()})();$('bySubject').onchange=$('search').oninput;faces('students');
 $('list').onclick=e=>{const id=e.target.closest('button')?.dataset.id;if(id)profile(person(id))}
}
function profile(s,edit=false){
 popup(`<h2>${esc(s.name)}</h2><p>${s.id} ${s.roll?'· Roll '+s.roll:''}</p><form id="entry">${Object.entries(fields).map(([k,title],i)=>`<label>${title}</label>${edit?`<textarea name="${k}" aria-label="${title}" maxlength="${[40,200,120,300,750][i]}">${esc(s.profile?.[k])}</textarea>`:`<blockquote>${esc(s.profile?.[k]||['Still a secret','“Kal se serious study.”','save you a seat','That surprise free period.','What will you miss?'][i])}${s.profile?.[k]?'':' <small>(prompt)</small>'}</blockquote>`}`).join('')}${state.me===s.id?`<p>Visible to the batch. Keep personal details out.</p><button class="btn">${edit?'Save my page':'Edit my page'}</button>`:''}<p id="formError"></p></form>`);
 $('entry').onsubmit=e=>{e.preventDefault();if(!edit)return profile(s,true);save(e.submitter,{op:'profile',details:Object.fromEntries(new FormData(e.target))},()=>{if($('search'))$('search').oninput();if(route==="thoughts"){thoughts();appendPages()}profile(person(s.id));tell('Page saved')})}
}

let demoAlbum={};
async function getAlbum(){
 return DEMO?demoAlbum:(await request({op:'album'})).photos
}
async function manageAlbum(w){
 w.innerHTML='<p>Opening the six private photo slots…</p>';
 const v=epoch;
 try{
 const photos=await getAlbum();if(v!==epoch||!w.isConnected)return;
 w.innerHTML=`<p>Replace any of the six illustrations with a real batch photo. Only signed-in members can see uploads. Set captions in Yearbook text.</p><div class="grid">${captions.map((c,i)=>`<article class="slot"><img id="shot${i}" src="${photos[i]||samplePhoto(i)}" alt="${c}"><h3>${i+1}. ${c}</h3><label>Choose photo<input type="file" accept="image/jpeg,image/png,image/webp" data-chosen="${i}"></label><button class="outline" data-drop="${i}" ${photos[i]?'':'hidden'}>Restore default</button></article>`).join('')}</div>`;
 async function update(i,file,card){
 const target=$('shot'+i);card.inert=true;
 try{
 let msg='';
 if(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15728640)throw Error('Use a photo under 15 MB.');
 const bmp=await createImageBitmap(file);let c=document.createElement('canvas');
 const scale=Math.min(1,1500/Math.max(bmp.width,bmp.height));c.width=bmp.width*scale;c.height=bmp.height*scale;c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
 for(let q=.9;q>=.2;q-=.08){msg=c.toDataURL('image/jpeg',q);if(msg.length<400000)break}
 if(msg.length>400000)throw Error('Please use a smaller photo.');
 }
 if(!card.isConnected||v!==epoch||!confirm(file?'Do you have permission to share this photo with the batch and replace this slot?':'Remove this upload and restore the default?'))return;
 if(DEMO)demoAlbum[i]=msg;else await request({op:'setAlbum',msg,details:{slot:i,consent:true,remove:!file}});
 if(!card.isConnected||v!==epoch)return;
 target.src=msg||samplePhoto(i);card.querySelector('button').hidden=!file;tell(file?'Shared with the batch':'Default restored')
 }catch(e){tell(e.message)}finally{card.inert=false;card.querySelector('input').value=''}
 }
 w.onchange=e=>{if(e.target.files?.[0])update(+e.target.dataset.chosen,e.target.files[0],e.target.closest('.slot'))};
 w.onclick=e=>{const b=e.target.closest('[data-drop]');if(b)update(+b.dataset.drop,null,b.closest('.slot'))}
 }catch(e){w.textContent=e.message}
}
function samplePhoto(i){return typeof pics==='undefined'?i+'.jpg':pics[i]}
function gallery(){
 const v=epoch;
 page.innerHTML=`<div class="eyebrow">Chapter 05 &nbsp; / &nbsp; The class album</div><h1>Caught on <em>camera.</em></h1><p id="albumNote">Opening the album…</p><div id="albumGrid" class="grid"></div><button class="btn" data-link="album">Full resolution · Google Drive ↗</button>`;
 const grid=$('albumGrid');
 getAlbum().then(photos=>{
 if(!grid.isConnected||v!==epoch)return;
 const src=i=>photos[i]||samplePhoto(i);
 $('albumNote').textContent='Tap a photograph to open it. Illustrative photos are marked below.';
 grid.innerHTML=captions.map((c,i)=>`<button class="photo" data-pic="${i}"><img loading="lazy" src="${src(i)}" alt="${c}"><small class="label">Fig. 5.${i+1} ${photos[i]?'· Class archive':i?'· Illustration':'· Our school'}</small><br>${c}</button>`).join('');
 grid.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>{let i=Number(b.dataset.pic);function show(){popup(`<img src="${src(i)}" alt="${captions[i]}"><div class="row"><button id="prev" aria-label="Previous">←</button><span class="hand">${captions[i]}</span><button id="next" aria-label="Next">→</button></div><button data-link="album" class="outline">Download originals ↗</button>`,true);$('prev').onclick=()=>{i=(i+5)%6;show()};$('next').onclick=()=>{i=(i+1)%6;show()}}show()})
 }).catch(e=>{if(grid.isConnected)$('albumNote').textContent=e.message})
}
const baseStaff=staff.map(a=>a.slice()),baseCaptions=captions.slice();
const defaults={headline:'44 students. Two electives. One last bell.',intro:'What would you remember if you walked into your classroom ten years from now? The chapter on the board, or the person who saved you a seat?',caption:'One last “kal milte hain”',tag:'Once an APSian, always an APSian.',notice:'',letter:'Dear 10 I,\\n\\nWe spent the whole year asking when the bell would ring. Today, can we have five more minutes? Just enough for one more quiz, one more round of Werewolf and one last attempt at getting a games period.\\n\\nAll present, Ma’am. One last time.'};
let front={},proof='',section='overview',picked='',lastUse=Date.now();
const copy=k=>state?.content?.[k]||front[k]||defaults[k]||'';
function applyContent(){
 const c=state?.content||{};
 if(state?.lessons){state.lessons.staff.forEach((a,i)=>{baseStaff[i]=a.slice();staff[i][1]=a[1]});tributes.splice(0,tributes.length,...state.lessons.tributes)}
 else if(!state&&!DEMO){tributes.length=0;staff.forEach((a,i)=>{baseStaff[i]=['Teacher '+(i+1),'','',''];a[1]=''})}
 if(state?.content)for(const key of ['headline','intro','caption','tag'])if(key in c)front[key]=c[key];
 staff.forEach((a,i)=>{
 const n=state?.faculty?.find(t=>t.id==='t_'+(i+1))?.name;
 a[0]=n?esc(n)+(i===0||i===4||i===8?' Ma’am':' Sir'):baseStaff[i][0];
 a[2]=esc(c['memory'+i]||baseStaff[i][2]);a[3]=esc(c['quote'+i]||baseStaff[i][3])
 });
 captions.forEach((x,i)=>captions[i]=esc(c['photo'+i]||baseCaptions[i]))
}
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
async function unlock(key,id,next,gate,temp){
 const challenge=await request({op:'challenge',identity_input:id},key);
 if(!modal.open||!gate.isConnected)return;
 scanned='';
 const {first,salt,me}=challenge;
 if(temp&&!first)throw Error('Use your personal password.');
 stopScan();
 popup(`<span class="flag label">APSian · Class 10 I</span><h2>${first?'Choose a password':'Welcome back'}</h2><p>${first?'Choose a private password of 12 or more characters. Save it in a password manager. It stays yours even if your QR changes.':'Enter your password to continue.'}</p><form id="unlock"><label>Password<input name="phrase" type="password" minlength="12" maxlength="160" autocomplete="${first?'new-password':'current-password'}" required></label>${first?'<label>Repeat password<input type="password" name="repeat" required autocomplete="new-password"></label>':''}<button class="btn">${first?'Save & enter':me==='admin'?'Open dashboard':me.startsWith('t_')?'Continue to Teacher Desk':'Enter yearbook'} →</button><p role="alert" id="error"></p></form>`);
 const f=$('unlock');
 f.insertAdjacentHTML('afterbegin',`<p class="myID">Your username &nbsp; <b>${esc(me)}</b></p><input name="username" autocomplete="username" hidden value="${esc(me)}">`);
 f.querySelector('.btn').insertAdjacentHTML('beforebegin','<div class="entryActions"><label><input type="checkbox" id="reveal"> Show password</label><button type="button" id="useAnother">Use another pass</button></div>');
 $('reveal').onchange=e=>{for(const input of [f.phrase,f.repeat])if(input)input.type=e.target.checked?'text':'password'};
 $('useAnother').onclick=()=>login(next);
 f.phrase.focus();
 f.onsubmit=async e=>{
 e.preventDefault();const b=e.submitter||f.querySelector('.btn'),err=$('error');if(b.disabled)return;b.disabled=true;err.textContent='';$('useAnother').disabled=true;
 try{
 if(first&&f.phrase.value.trim().length<12)throw Error('Choose at least 12 characters, excluding spaces at the ends.');
 if(first&&f.phrase.value!==f.repeat.value)throw Error('Passwords do not match.');
 if(first&&(f.phrase.value===key||await passKey(me,f.phrase.value)===key))throw Error('Choose a different password from the temporary one.');
 const p=await passwordProof(f.phrase.value,salt);
 if(!modal.open||!f.isConnected)return;
 const data=await request({op:first?'claim':'read',startSession:true,proof:p},key);
 if(!modal.open||!f.isConnected)return;
 enter(data,key,p,next)
 }catch(error){err.textContent=error.message;b.disabled=false;if(f.isConnected)$('useAnother').disabled=false}
 }
}
for(const event of ['pointerdown','keydown','scroll','input'])document.addEventListener(event,()=>{if(state&&Date.now()-lastUse>900000&&!DEMO)logout();lastUse=Date.now()},{passive:true});
setInterval(()=>{if(state&&!DEMO&&Date.now()-lastUse>900000){logout();tell('Signed out after 15 minutes of inactivity.')}},10000);
const tabs={overview:'Overview',passes:'People & QR passes',studio:'Homepage photos',portraits:'Teacher photos',album:'Gallery photos',editor:'Text & stories',links:'Contact links',feedback:'Messages'};
const glyphs={album:'M2 4H22V20H2Z M2 17L8 11L13 16L17 12L22 17 M14 8A1 1 0 1 0 16 8A1 1 0 1 0 14 8',portraits:'M3 3H21V21H3Z M6 19Q12 10 18 19 M9 9A3 3 0 1 0 15 9A3 3 0 1 0 9 9',
overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
passes:'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M14 14h3v3h4v4m-7 0h2m5-7v1',
studio:'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 0 0 .1',
editor:'M4 4h9M4 9h6M4 14h3M4 20h16M10 16l1-4L20 3l2 2-9 10z',
links:'M9 14l6-6M10 7l3-3a5 5 0 0 1 7 7l-3 3M14 17l-3 3a5 5 0 0 1-7-7l3-3',
feedback:'M2 5h20v14H2z M2 5l10 8 10-8'};
function icon(k){return `<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`}
function compareCover(){
 let guest=true,n=0;
 function draw(){
 const v=slides[n],show=v&&(!guest||v.access==='public');
 popup(`<div class="label">Cover check · 0${n+1} / 03</div><h2>${guest?'Visitor view':'Member view'}</h2>
 <button class="outline" id="viewAs">Switch to ${guest?'members':'visitors'} ⇄</button>
 <div class="cropBox"><img alt="Selected cover" src="${show?v.src:fallback[n]+'.jpg'}" style="object-position:${show?crop(n):'50% 50%'}"></div>
 <div class="row"><button id="leftSlide" aria-label="Previous image">←</button><b>${esc(show?sceneTitle(n):titles[n])}</b><button id="rightSlide" aria-label="Next image">→</button></div>
 <p>${!show&&v?'Members-only upload hidden. Visitors see the default photo.':show?(v.access==='public'?'This upload is public.':'Only signed-in members see this upload.'):'Default photo from the website files.'}</p>`);
 $('viewAs').onclick=()=>{guest=!guest;draw()};
 $('leftSlide').onclick=()=>{n=(n+2)%3;draw()};$('rightSlide').onclick=()=>{n=(n+1)%3;draw()}
 }
 draw()
}

function dashboard(w,active,claimed){
 const total=state.accounts.length,expiring=state.accounts.filter(a=>a.active&&a.expires<Date.now()/1000+604800).length;
 w.innerHTML=`<div class="adminBanner"><div><div class="eyebrow">Class 10 I · Lucknow</div><h2>The class of <em>2027</em></h2><p>${state.students.length} students &nbsp; / &nbsp; ${state.accounts.filter(x=>x.id.startsWith("t_")).length} teachers</p><button class="btn" data-tab="studio">Manage cover →</button></div><img id="overviewPhoto" src="${source(0)}" alt="Front cover"></div>
 <div id="connected">${DEMO?'Preview only · changes stay on this device':`Connected to D1 · ${state.students.length} students · ${state.faculty.length} teachers`}</div><div class="metrics">${[['Active passes',active,total+' accounts','active'],['Enrolled',claimed,'Passphrase set','claimed'],['Expiring soon',expiring,'Within 7 days','expiring'],['Inactive',total-active,'No valid QR','inactive']].map(([name,n,hint,f])=>`<button data-filter="${f}" class="metricBox"><span>${name} ↗</span><strong>${n}</strong><small>${hint}</small></button>`).join('')}</div>
 <div class="overviewLists"><div><h3>Quick actions</h3>${[['passes','Issue or replace a QR pass'],['portraits','Update teacher photos'],['album','Replace gallery photos'],['editor','Edit website text'],['links','Update group and album links']].map(([k,t])=>`<button data-tab="${k}">${icon(k)}${t}<span>→</span></button>`).join('')}</div>
 <div><h3>Latest feedback</h3>${state.feedback.length?state.feedback.slice(0,3).map(f=>`<button data-tab="feedback"><b>${esc(f.sender)}</b> ${esc(f.body.slice(0,68))}</button>`).join(''):'<p>Messages from the class will appear here.</p>'}<button data-tab="feedback">View inbox <span>→</span></button></div></div>
 <details class="guide"><summary>Admin quick guide</summary><p><b>QR passes.</b> Select one person. Verify their identity before sharing the PNG. Replacing a pass invalidates the previous QR and keeps their passphrase.</p><p><b>Cover photos.</b> Choose one of three slots, upload an approved image and set its audience. Guests see the default image in members-only slots.</p><p><b>Yearbook text.</b> The homepage is public. Batch notices, letters and teacher stories are for signed-in members.</p><p><b>Privacy.</b> Members can see public profiles and shirts. Private letters have no admin reader. The database owner can access the data.</p></details>`;
}
let filterBy='all',editorSection=0;
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-edit]');if(!b||state?.me!=='admin')return;
 editorSection=Number(b.dataset.sub||0);section=b.dataset.edit;filterBy='all';go('admin')
});
function panel(){
 if(!DEMO)try{sessionStorage.setItem('aps-tab',section)}catch{}

 const active=state.accounts.filter(a=>a.active).length,claimed=state.accounts.filter(a=>a.claimed).length;
 page.innerHTML=`<div class="adminLayout"><aside><div class="label">Committee</div><label class="mobileSections">Manage<select id="switchTab">${Object.entries(tabs).map(([k,n])=>`<option value="${k}" ${k===section?'selected':''}>${n}</option>`).join('')}</select></label><div class="subnav">${Object.entries(tabs).map(([k,n])=>`<button data-tab="${k}" class="${section===k?'chosen':''}">${icon(k)}${n}${k==='feedback'&&state.feedback.length?`<small>${state.feedback.length}</small>`:''}</button>`).join('')}</div><div class="sideFoot">APS · L.B.S. Marg<br>2026–27 edition</div></aside>
 <div class="adminMain"><div class="adminHead"><div><div class="label">${DEMO?'Offline preview':'Admin workspace'}</div><h1>${tabs[section]}</h1></div><div class="row"><button id="openSite" class="btn">View website →</button><button id="checkCover" class="outline">Compare covers</button><button id="refresh">Refresh ↻</button><button class="outline" id="exit">Sign out</button></div></div>
 ${DEMO&&section==='passes'?'<p class="sim">Real passes require the deployed website.</p>':''}<div id="workspace"></div></div></div>`;
 const discard=()=>!(document.querySelector('#porForm[data-dirty],#sceneStudio[data-dirty],#editor[data-dirty],#settings[data-dirty]'))||confirm('Discard unpublished changes?');
 const view=({passes:['batch','View class'],portraits:['teachers','View teachers'],album:['photos','View gallery'],links:['contact','View contact'],feedback:['contact','View contact']})[section]||['home','View website'];
 $('openSite').textContent=view[1]+' →';$('openSite').onclick=()=>go(view[0]);$('checkCover').hidden=section!=='studio';$('checkCover').onclick=compareCover; $('exit').onclick=()=>{if(discard())logout()};
 $('refresh').onclick=e=>{if(discard())save(e.target,{op:'read'},()=>{panel();loadScenes()})};
 page.onclick=e=>{
 const b=e.target.closest('[data-tab],[data-filter]');if(!b||!discard())return;
 editorSection=Number(b.dataset.sub||0);filterBy=b.dataset.filter||'all';picked='';section=b.dataset.tab||'passes';panel();window.scrollTo(0,0)
 };
 page.oninput=e=>{if(e.target.closest('#editor,#settings'))e.target.closest('form').dataset.dirty='1'};
 $('switchTab').onchange=e=>{if(!discard()){e.target.value=section;return}section=e.target.value;filterBy='all';editorSection=0;picked='';panel();window.scrollTo(0,0)};
 const w=$('workspace');
 if(section==='album'||section==='portraits'){
 const album=section==='album';
 w.innerHTML=`<div class="editBridge"><button class="outline" data-tab="editor" data-sub="${album?3:2}">${album?'Edit photo captions':'Edit teacher stories'} →</button></div><div id="mediaEditor"></div>`;
 if(album)manageAlbum($('mediaEditor'));else studioFaces($('mediaEditor'));return
 }if(section==='overview'){dashboard(w,active,claimed);return}
 if(section==='studio'){w.innerHTML='<button class="outline" data-tab="editor">Edit homepage text →</button><p>Choose an approved photo. Guests see a default image unless you explicitly make yours public.</p><div id="sceneStudio"></div>';studio($('sceneStudio'));return}

 if(section==='passes'){
 w.innerHTML=`<div class="passGrid"><div><select aria-label="Pass status" id="statusFilter"><option value="all">All accounts</option><option value="active">Active passes</option><option value="claimed">Enrolled</option><option value="inactive">Inactive</option><option value="expiring">Expires within 7 days</option><option value="teachers">Teachers</option><option value="students">Students</option></select><label>Find a student or teacher<input type="search" id="filter" placeholder="Name or batch ID"></label><div id="accounts"></div></div><section class="paper" id="selected"></section></div>`;
 function list(){
 const rows=state.accounts.filter(a=>({all:true,active:a.active,claimed:a.claimed,inactive:!a.active,expiring:a.active&&a.expires<Date.now()/1000+604800,teachers:a.id.startsWith('t_'),students:a.id.startsWith('stu_')})[filterBy]).filter(a=>(a.name+' '+a.id).toLowerCase().includes($('filter').value.toLowerCase().trim()));
 $('accounts').innerHTML=rows.map(a=>`<button data-user="${esc(a.id)}" class="${a.id===picked?'selected':''}"><strong>${esc(a.name)}</strong><small>${esc(a.id)} · ${a.active?'Active':'Inactive'}</small></button>`).join('')||'No matches.';
 }
 function choose(){
 const a=state.accounts.find(x=>x.id===picked);
 $('selected').innerHTML=a?`<span class="label">${esc(a.id)}</span><h3>${esc(a.name)}</h3><p>${a.claimed?'Personal passphrase set':'Awaiting first sign-in'}<br>${a.active?'Expires '+new Date(a.expires*1000).toLocaleDateString('en-IN'):'No active QR'}</p><label>New QR valid for<select id="days">${[7,30,90,365].map(d=>`<option ${d===90?'selected':''}>${d} days</option>`).join('')}</select></label><button class="btn" id="issue">${a.active?'Replace QR':'Generate QR'} →</button><p>Replacing the pass disables the old QR. Their passphrase stays in place.</p><div class="row">${a.active?'<button class="outline red" id="revoke">Revoke pass</button>':''}${a.id.startsWith('stu_')?'<button id="clear">Clear profile, elective, thought, portrait & doodle</button>':''}</div>`:'<h3>One pass at a time</h3><p>Select a name to issue a QR. Verify the person before handing it over. Existing codes cannot be displayed again.</p>';
 if(!a)return;
 if(DEMO){$('issue').disabled=true;$('issue').textContent='Available after deployment'}
 if(a.id.startsWith('stu_')){
 $('selected').insertAdjacentHTML('beforeend',`<label>Elective<select id="elective"><option value="">Unassigned</option><option>AI</option><option>Marketing</option></select></label><button class="outline" id="saveEl">Save elective</button>`);
 $('elective').value=a.elective||'';$('saveEl').onclick=e=>{if(DEMO){a.elective=$('elective').value;const p=person(a.id);p.profile={...p.profile,elective:a.elective}}save(e.target,{op:'elective',dest:a.id,msg:$('elective').value},()=>{panel();tell('Elective saved')})}
 }
 for(const op of ['clear','revoke'])if($(op))$(op).onclick=e=>{if(confirm(e.target.textContent+' for '+a.name+'?'))save(e.target,{op,dest:a.id},panel)};
 $('issue').onclick=async e=>{
 const btn=e.target,days=parseInt($('days').value);
 if(DEMO)return tell('Pass generation requires a live admin account.');
 if(!confirm('Issue a '+days+' day pass for '+a.name+'? Any previous QR stops working.'))return;
 btn.disabled=true;
 try{
 const temp=makeTemp(),key=await passKey(a.id,temp);
 const printable=temp.match(/.{4}/g).join('-');
 const digest=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)));
 const png=await PassQR.toDataURL(location.origin+'/#k='+key,{width:600,margin:4,errorCorrectionLevel:'M'});
 if(!btn.isConnected)return;
 await save(btn,{op:'issue',dest:a.id,msg:digest,details:{days}},()=>{
 panel();popup(`<h3>${esc(a.name)}</h3><p>Username &nbsp; <b>${esc(a.id)}</b> · ${days} days</p>${a.claimed?'<p>Keep using your existing personal password.</p>':`<div class="myID">Temporary password<br><b id="newTemp">${printable}</b></div>`}<img width="255" alt="Private QR pass" src="${png}"><div class="actions"><a class="btn" href="${png}" download="${esc(a.id)}-private.png">Save QR ↓</a><a class="outline" download="${esc(a.id)}-private.txt" href="data:text/plain;charset=utf-8,${encodeURIComponent(a.id+'\n'+key+'\n'+(a.claimed?'Use your current password.':'Temporary password — '+printable)+'\n'+location.origin+'\nSign in with the username on line 1 and your password, or open the QR image. The long code on line 2 is a backup QR code.')}">Save login code ↓</a></div><small>Save before closing. Share privately with the intended person. Closing this window hides it.</small>`)
 })
 }catch{tell('Could not generate pass. Check the QR library and HTTPS.')}finally{btn.disabled=false}
 }
 }
 $('statusFilter').value=filterBy;$('statusFilter').onchange=e=>{filterBy=e.target.value;picked='';list();choose()};
 $('filter').oninput=()=>{picked='';list();choose()};$('accounts').onclick=e=>{const b=e.target.closest('button');if(b){picked=b.dataset.user;list();choose();if(innerWidth<741)$('selected').scrollIntoView({block:'center'})}};
 list();choose()
 }else if(section==='editor'){
 const field=(k,n,val,max)=>`<label>${esc(n)}<textarea rows="${max>1000?8:max>100?3:2}" name="${k}" maxlength="${max}">${esc(state.content[k]||val||'')}</textarea></label>`;
 w.innerHTML=`<form id="editor"><details><summary>Homepage & story · public</summary><p>Keep names, links and personal information off this page.</p><div class="duo">${[['headline','Subtitle',60],['intro','Introduction',260],['caption','Final story title',60],['tag','Closing line',48]].map(([k,n,max])=>field(k,n,defaults[k],max)).join('')}</div></details>
 <details><summary>Batch notice & farewell letter</summary>${field('notice','Notice for signed-in members','',500)}${field('letter','Letter to the class',defaults.letter,2400)}</details>
 <details><summary>Teacher memories & catchphrases</summary>${staff.map((a,i)=>`<h3>${a[0]}</h3><div class="duo">${field('memory'+i,'Memory',baseStaff[i][2],500)}${field('quote'+i,'Catchphrase',baseStaff[i][3],200)}</div>${field('story'+i,'Story',tributes[i][1],500)}`).join('')}</details>
 <details><summary>Gallery captions</summary><div class="duo">${baseCaptions.map((c,i)=>`<div><img data-album-preview="${i}" width="130" src="${i}.jpg" alt="">${field('photo'+i,'Caption '+(i+1),c,100)}</div>`).join('')}</div></details>
 <div class="actions"><button class="btn">Publish changes</button><button type="button" id="preview">Preview text</button><button type="reset">Undo unsaved edits</button></div></form>`;
 const editor=$('editor'),panes=Array.from(editor.querySelectorAll('details'));
 function updateView(index){
 editorSection=index;
 const [path,label]=[['home','View website'],['home','View website'],['teachers','View teachers'],['photos','View gallery']][index];
 $('openSite').textContent=label+' →';$('openSite').onclick=()=>go(path);
 $('preview').hidden=index!==0
 }
 panes.forEach((pane,index)=>{pane.ontoggle=()=>{if(!pane.open)return;panes.forEach(p=>{if(p!==pane)p.open=false});updateView(index)}});
 panes[editorSection].open=true;updateView(editorSection);
 getAlbum().then(photos=>{if(editor.isConnected)editor.querySelectorAll('[data-album-preview]').forEach(img=>{const i=img.dataset.albumPreview;if(photos[i])img.src=photos[i]})}).catch(()=>{if(editor.isConnected)tell('Could not load gallery thumbnails.')});
 $('preview').onclick=()=>{const data=Object.fromEntries(new FormData($('editor')));popup(`<span class="flag">Batch 2026–27</span><h2>Class 10 I</h2><div class="sub">${esc(data.headline)}</div><p style="white-space:pre-line">${esc(data.intro)}</p><img src="${source(0)}" alt="School"><p class="hand">${esc(data.caption)}</p>${esc(data.tag)}`)};
 $('editor').onreset=e=>{delete e.target.dataset.dirty};
 $('editor').onsubmit=e=>{e.preventDefault();if(confirm('Publish these edits? The cover is public.'))save(e.submitter,{op:'publish',details:Object.fromEntries(new FormData(e.target))},()=>{front=Object.fromEntries(['headline','intro','caption','tag'].map(k=>[k,state.content[k]]));applyContent();panel();tell('Published')})}
 }else if(section==='links'){
 const links={email:'Committee email',group:'WhatsApp group',photos:'Drive submission',album:'Drive album'};
 w.innerHTML=`<form class="paper" id="settings"><h3>Contact links</h3><p>These links are shared with signed-in batch members. Restrict access in Drive too.</p>${Object.entries(links).map(([k,title])=>`<label>${title}<input name="${k}" type="${k==='email'?'email':'url'}" value="${esc(state.links[k])}"></label>`).join('')}<button class="btn">Save links</button></form>`;
 $('settings').onsubmit=e=>{e.preventDefault();save(e.submitter,{op:'links',details:Object.fromEntries(new FormData(e.target))},()=>{panel();tell('Saved')})}
 }else{
 w.innerHTML='<h2>Feedback · latest 100</h2>'+ (state.feedback.map(f=>`<article class="paper"><b>${esc(f.sender)} · ${new Date(f.sent*1000).toLocaleString()}</b><blockquote>${esc(f.body)}</blockquote><button data-delete="${f.fid}">Delete message</button></article>`).join('')||'No messages yet.');
 w.onclick=e=>{if(e.target.dataset.delete&&confirm('Permanently delete this message?'))save(e.target,{op:'eraseFeedback',details:{id:Number(e.target.dataset.delete)}},panel)}
 }
}
let teacherSearch='',noteView='all';
function desk(){
 if(state.me==='admin')return panel();
 const t=isTeacher(),mine=state.notes.filter(n=>n.author===state.me),written=mine.filter(n=>n.target!=='batch').length;
 page.innerHTML=`<div class="row"><span class="flag label">${t?'Teacher':'Student'} desk</span><button class="outline" id="refresh">Refresh</button><button id="exit">Sign out</button></div><h1>${esc(t?teacher(state.me):person(state.me).name)}</h1>`;
 if(t){
 page.insertAdjacentHTML('beforeend',`<div class="duo"><button class="note tape" id="all"><h3>To all 44 students →</h3>Batch note · ${mine.find(n=>n.target==='batch')?.published?'Published':'Draft'}</button><a class="note" href="#private" id="jump"><h3>Private 1-on-1 notes ↓</h3>${written} / 44 written</a></div><label>Find one student<input type="search" id="private" placeholder="Name, ID or roll"></label><div class="grid" id="people"></div>`);
 $('private').value=teacherSearch;
 $('people').insertAdjacentHTML('beforebegin','<div id="noteFilter" class="row"></div>');
 const status=id=>{const n=mine.find(x=>x.target===id);return n?n.published?'sent':'draft':'empty'};
 function filters(){
 $('noteFilter').innerHTML=Object.entries({all:'All',empty:'To write',draft:'Drafts',sent:'Sent'}).map(([v,title])=>`<button data-view="${v}" aria-pressed="${noteView===v}">${title} · ${state.students.filter(x=>v==='all'||status(x.id)===v).length}</button>`).join('')
 }
 filters();$('noteFilter').onclick=e=>{if(e.target.dataset.view){noteView=e.target.dataset.view;filters();$('private').oninput()}};
 $('jump').onclick=e=>{e.preventDefault();$('private').focus()};
 $('all').onclick=()=>compose('batch');
 ($('private').oninput=()=>{teacherSearch=$('private').value;$('people').innerHTML=matches(teacherSearch).filter(s=>noteView==='all'||status(s.id)===noteView).map(s=>{const n=mine.find(x=>x.target===s.id);return `<button class="note" data-status="${status(s.id)}" data-id="${s.id}"><h3>${esc(s.name)}</h3>${s.id} · ${n?n.published?'Sent':'Draft':'Write →'}</button>`}).join('')||'No student found.'})();
 $('people').onclick=e=>{let id=e.target.closest('button')?.dataset.id;if(id)compose(id)}
 }else{
 const show=target=>state.notes.filter(n=>n.target===target&&n.published).map(n=>`<article class="paper"><h3>${teacher(n.author)}</h3><blockquote>${esc(n.body)}</blockquote></article>`).join('')||'<p>No letters here yet. Check back after the last bell.</p>';
 page.insertAdjacentHTML('beforeend',`<button class="btn" id="edit">My yearbook page</button><div class="duo"><section><h2>Just for me</h2>${show(state.me)}</section><section><h2>To all 44 of us</h2>${show('batch')}</section></div>`);
 $('edit').onclick=()=>profile(person(state.me),true);
 $('edit').insertAdjacentHTML('afterend',' <button class="outline" id="minePhoto">My photo</button>');$('minePhoto').onclick=()=>{popup('<section id="myPhoto"></section>');studioFaces($('myPhoto'),state.me)}
 }
 $('refresh').onclick=e=>save(e.target,{op:'read'},()=>{render();loadScenes();tell('Up to date')});
 $('exit').onclick=logout
}
function compose(dest){
 const n=state.notes.find(x=>x.author===state.me&&x.target===dest);
 popup(`<h2>${dest==='batch'?'To all 44 students':esc(person(dest).name)}</h2><p>${dest==='batch'?'Published on your teacher card.':'Private · '+dest+' and you. Project admins have database access.'}</p><form id="letter"><label>Your note<textarea required maxlength="3000" name="body">${esc(n?.body)}</textarea></label><label><input type="checkbox" name="publish" ${n?.published?'checked':''}> Publish to recipient(s)</label><p>Unchecked saves a draft and withdraws any published version.</p><button class="btn">Save note</button><p id="formError"></p></form>`);
 if(n){
 const del=document.createElement('button');del.textContent='Delete note';del.className='red';inside.append(del);
 del.onclick=()=>{if(confirm('Delete your note permanently?'))save(del,{op:'eraseNote',dest},()=>{modal.close();render()})}}
 $('letter').onsubmit=e=>{e.preventDefault();const f=e.target,msg=f.body.value.trim();if(!msg){$('formError').textContent='Write something first.';return}
 save(e.submitter,{op:'note',dest,msg,pub:f.publish.checked},()=>{modal.close();render();tell(DEMO?'Preview only · in memory':f.publish.checked?'Published':'Draft saved')})}
}
function fun(){
 if(!DEMO&&!state.signs){
   page.innerHTML='<h1>Sign My Shirt</h1><p>Getting the class doodles…</p><button id="wallLoad" class="outline">Retry</button>';
   const load=$('wallLoad');
   load.onclick=()=>save(load,{op:'wall'},()=>{fun();appendPages()});
   load.click();return
 }
 page.innerHTML=`<h1>Sign My Shirt</h1><p>Uniform pe pen allowed. Aaj ke liye. Use a doodle or nickname, never your official signature.</p><div class="duo"><section><div class="actions">${['#193866','#cf3c30','#138558','#763986','#151515'].map((c,i)=>`<button aria-label="${['Blue','Red','Green','Purple','Black'][i]}" aria-pressed="${!i}" class="swatch" style="background:${c}"></button>`).join('')}<button id="undo">Undo</button><button id="clear">Clear</button></div><canvas width="720" height="560" id="shirt" aria-label="Draw with a finger or mouse"></canvas><div class="actions"><button class="btn" id="pin">Pin to batch wall</button><button id="dl">Save PNG ↓</button><button id="remove">Unpin mine</button></div><small>One shirt per person. Pinning replaces your last design.</small></section><section><h2>On the wall</h2><div class="duo">${state.signs.map(s=>`<div class="photo"><img style="aspect-ratio:9/7" src="${esc(s.src)}" alt="Doodle">${esc(s.name)}</div>`).join('')||'First marker is yours!'}</div></section></div><h2>Guess the teacher</h2><p>Our classroom impressions, recreated for fun. Tap to reveal.</p><div class="duo">${staff.slice(0,7).map(s=>`<details class="paper"><summary>“${s[3]}”</summary>${s[0]}</details>`).join('')}</div><h2>Batch awards</h2><p>Pick your winners for a personal awards sheet. Your picks stay until you sign out or reload.</p><div class="grid">${['Last-minute notes supplier','Canteen queue sprinter','Best straight face during scolding','Always has an extra pen','Unofficial class photographer','Group chat night owl'].map(a=>`<label class="note">${a}<select><option>Nominate…</option>${state.students.map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></label>`).join('')}</div>`;
 if(!DEMO){const btn=document.createElement('button');btn.className='outline';btn.textContent='Refresh wall';btn.onclick=()=>save(btn,{op:'wall'},render);$('remove').parentElement.append(btn)}
 page.querySelectorAll('.grid select').forEach((box,i)=>{box.selectedIndex=choices[i]||0;box.onchange=()=>choices[i]=box.selectedIndex});
 const c=$('shirt'),p=c.getContext('2d');let color='#193866',active=null,history=[];
 function reset(){p.fillStyle='white';p.fillRect(0,0,720,560);p.strokeStyle='#254366';p.lineWidth=4;p.lineJoin=p.lineCap='round';p.stroke(new Path2D('M275 28 Q360 157 445 28 L558 59 684 195 578 270 540 226 540 530 180 530 180 226 142 270 36 195 162 59Z M275 28Q360 69 445 28 M180 510H540 M427 168H514V238L470 252 427 238Z'))}
 reset();
 page.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>{page.querySelectorAll('.swatch').forEach(x=>x.setAttribute('aria-pressed',x===b));color=b.style.background});
 function mark(e,first){let b=c.getBoundingClientRect(),x=(e.clientX-b.left)*720/b.width,y=(e.clientY-b.top)*560/b.height;if(first){p.beginPath();p.moveTo(x+.1,y)}p.lineTo(x,y);p.strokeStyle=color;p.lineWidth=5;p.stroke();p.beginPath();p.moveTo(x,y)}
 c.onpointerdown=e=>{if(active!==null)return;active=e.pointerId;c.setPointerCapture(active);history.push(p.getImageData(0,0,720,560));if(history.length>12)history.shift();mark(e,true)};
 c.onpointermove=e=>{if(e.pointerId===active)mark(e,false)};c.onlostpointercapture=()=>active=null;
 $('undo').onclick=()=>{if(history.length)p.putImageData(history.pop(),0,0)};
 $('clear').onclick=()=>{reset();history=[]};
 $('dl').onclick=()=>{let a=document.createElement('a');a.download='10-I.png';a.href=c.toDataURL();a.click()};
 function pin(b,msg){if(msg.length>90000){
 const temp=document.createElement('canvas');for(const width of [540,405,270]){
 temp.width=width;temp.height=width*7/9;temp.getContext('2d').drawImage(c,0,0,width,temp.height);msg=temp.toDataURL();if(msg.length<=90000)break}
 if(msg.length>90000)return tell('Save the full PNG, then try a simpler design.')
 }save(b,{op:'sign',msg},()=>{render();tell(DEMO?'Preview wall updated':'Wall updated')})}
 $('pin').onclick=e=>{if(!history.length)return tell('Draw your doodle first.');pin(e.target,c.toDataURL())};$('remove').onclick=e=>{if(confirm('Remove your pinned shirt?'))pin(e.target,'')}
}
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-link]')?.dataset.link;if(!link)return;
 const url=state.links[link];
 if(/^https:\/\//.test(url))window.open(url,'_blank','noopener,noreferrer');else popup('<h2>Link coming soon</h2><p>The committee hasn’t connected this folder or group yet. Leave a message at the Farewell Desk.</p><button class="btn" id="goto">Farewell Desk</button>');
 if($('goto'))$('goto').onclick=()=>{modal.close();go('contact')}
});
function contact(){
 if(!state){page.innerHTML=`<article class="reading"><div class="eyebrow">Army Public School · L.B.S. Marg, Lucknow</div><h1>Farewell desk</h1><p>Need a replacement pass? Speak to the Class 10 I committee in person. Please keep codes and QR images private.</p><h3>Have a photo or correction?</h3><p>Sign in to send a message to the committee or open the batch album.</p><button class="btn" id="contactLogin">Open member contact →</button></article>`;$('contactLogin').onclick=()=>login('contact');return}
 let email=state.links.email||'committee@example.com';
 page.innerHTML=`<span class="flag label">After the last bell</span><h1>Farewell Desk</h1><p>Spotted a typo? Found the one photo where everyone’s eyes are open?</p><div class="duo"><section><article class="paper tape"><h3>Farewell Committee</h3><p>Plans, group invites &amp; the inevitable “dress code kya hai?”</p>${email.endsWith('example.com')?esc(email)+' (placeholder)':`<a href="mailto:${esc(email)}">${esc(email)}</a>`}<p><button class="outline" data-link="group">WhatsApp group ↗</button></p></article><h2>Photo drop</h2><p>Check with everyone in the frame first.</p><button data-link="photos" class="btn">Submit via Google Drive ↗</button></section>
 <form id="feedback" class="paper ruled"><h3>To the website creator</h3><p>Corrections, feedback &amp; removal requests. Your batch ID is included.</p><label>Message<textarea required maxlength="1200" name="body" placeholder="Ek chhoti si request…"></textarea></label><button class="btn">${DEMO?'Save demo message ↓':'Send feedback →'}</button><p role="status" id="result">${DEMO?'Demo downloads a text file only. Nothing is sent.':''}</p></form></div>`;
 if(state.me==='admin'){$('feedback').outerHTML='<article class="paper"><h3>Committee inbox</h3><p>Members use this space to contact you.</p><button class="btn" data-edit="feedback">Open messages →</button></article>';return}
 $('feedback').onsubmit=e=>{e.preventDefault();let msg=e.target.body.value.trim();if(!msg)return $('result').textContent='Please add a message.';
 if(DEMO){let a=document.createElement('a');a.download='feedback.txt';a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(msg);a.click();$('result').textContent='Download requested. Nothing sent.';return}
 save(e.submitter,{op:'feedback',msg},()=>{e.target.reset();$('result').textContent='Received by the farewell desk. Thank you!'})}
}
function appendPages(){
 const idx=contents.findIndex(c=>c[0]===route);
 if(idx>=0&&(state||route==='story')&&!(state?.me==='admin'&&route==='admin')){
 let next=contents[idx+1];
 page.insertAdjacentHTML('beforeend',`<div class="chapterNav"><a href="#home">← Cover</a><button id="markChapter" class="outline">Bookmark chapter</button>${next?`<a href="#${next[0]}">0${idx+2} &nbsp; ${next[2]} →</a>`:'<span>End of the prescribed syllabus.</span>'}</div>`);
 const btn=$('markChapter');
 function check(){try{btn.textContent=localStorage.getItem('chapter10i')===route?'Remove bookmark':'Bookmark chapter'}catch{}}
 btn.onclick=()=>{try{if(localStorage.getItem('chapter10i')===route)localStorage.removeItem('chapter10i');else localStorage.setItem('chapter10i',route);check()}catch{tell('Browser storage unavailable.')}};check()
 }
 if(route==='home')try{const old=contents.find(c=>c[0]===localStorage.getItem('chapter10i'));if(old)page.querySelector('.directory h2').insertAdjacentHTML('afterend',`<a id="saved" href="#${old[0]}"><small>★</small><h3>Continue reading</h3><span>${old[1]}</span>→</a>`)}catch{}
 if(DEMO)return;
 document.querySelectorAll('a[href^="#"]').forEach(a=>{
 const id=a.hash.slice(1);if(!['home','admin','contact',...contents.map(c=>c[0])].includes(id))return;
 a.dataset.path=id;a.href=id==='home'?'/':'/'+id
 })
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-path]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 
 e.preventDefault();go(a.dataset.path)
});

function render(){
 document.title='APSian Yearbook · '+({home:'Class 10 I',teachers:'Teachers',batch:'Class directory',photos:'Gallery',fun:'Fun Zone',contact:'Farewell Desk',desk:'My Desk'}[location.hash.slice(1)]||'Farewell');
 document.querySelector('nav').classList.remove('open');$('menu').hidden=document.querySelector('nav').hidden=state?.me==='admin';$('menu').setAttribute('aria-expanded',false);
 route=location.hash.slice(1)||(DEMO?location.pathname.split('/').pop().replace('.html',''):location.pathname.slice(1).replace('.html',''))||'home';
 if(!['story','thoughts','farewell','admin','teachers','batch','photos','fun','desk','contact'].includes(route))route='home';
 const admin=state?.me==='admin';
 if(admin&&route==='desk')route='admin';
 if(state&&!admin&&route==='admin')route='desk';
 const panelOpen=admin&&route==='admin';
 $('menu').hidden=$('mainNav').hidden=panelOpen;
 if(!DEMO){let path=route==='home'?'/':'/'+route;if(location.pathname!==path||location.hash)history.replaceState(null,'',path)}
 document.title='The Unwritten Chapter · '+(panelOpen?'Admin':route==='home'?'Class 10 I':route[0].toUpperCase()+route.slice(1));

 if(!state&&!['home','story','admin'].includes(route)&&DEMO){demo();slides={...demoSlides};applyContent()}
 $('adm').hidden=$('admFoot').hidden=!!state;$('quickExit').hidden=!state||state.me==='admin';
 document.body.classList.toggle('adminMode',panelOpen);$('quickExit').hidden=!state||panelOpen;
 page.onclick=page.oninput=null;
 if(DEMO&&!state&&route==='admin'){login('admin');return}

 $('desk').textContent=state?.me==='admin'?'Admin desk':state?'My desk':DEMO?'Preview':'Sign in';
 document.querySelectorAll('nav a').forEach(a=>(a.dataset.path===route||a.hash==='#'+route)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(!['home','story','contact'].includes(route)&&!state){
 if(route==='admin'){
 page.innerHTML='<article class="reading"><div class="eyebrow">Class 10 I · Committee</div><h1>Admin sign-in</h1><p>Sign in with your administrator account to manage this yearbook.</p><button class="btn" id="retryAdmin">Sign in</button></article>';
 $('retryAdmin').onclick=()=>login('admin')
 }else cover();
 login(route)
 }else ({admin:panel,home:cover,story,thoughts,farewell,teachers,batch,photos:gallery,fun,desk,contact})[route]();
 if(state&&!panelOpen){
 if(copy('notice')&&['desk','batch'].includes(route))page.insertAdjacentHTML('afterbegin',`<div class="notice"><b>Batch notice · </b>${esc(copy('notice'))}</div>`);
 if(['home','desk'].includes(route))page.insertAdjacentHTML('beforeend',`<details class="letter"><summary>A letter for 10 I ♡</summary><p>${esc(copy('letter'))}</p></details>`)
 }
 if(admin&&!panelOpen){
 const target={home:'studio',story:'editor',batch:'passes',teachers:'portraits',photos:'album',contact:'links',thoughts:'passes',fun:'passes',farewell:'editor'}[route]||'overview';
 page.insertAdjacentHTML('afterbegin',`<div class="adminRail"><span>Admin · Website view</span><button data-edit="${target}">Edit ${({studio:'cover',album:'gallery',portraits:'photos',passes:'people',links:'links',editor:'text'})[target]||tabs[target]} ↗</button>${['home','teachers','photos'].includes(route)?`<button data-edit="editor" data-sub="${route==='teachers'?2:route==='photos'?3:0}">Edit text</button>`:''}<button id="backAdmin">Dashboard →</button></div>`);
 $('backAdmin').onclick=()=>go('admin')
 }
 appendPages();window.scrollTo(0,0)
}
document.querySelectorAll('header a,footer a').forEach(a=>a.onclick=e=>{
 if(state?.me==='admin'&&route==='admin'){e.preventDefault();go('home');return}
 if(a.hash==='#'+route||a.dataset.path===route){e.preventDefault();if(!page.querySelector('[data-dirty]'))render()}
});
window.onpopstate=()=>{if(!location.hash&&!DEMO){if((dirtyModal()||page.querySelector('[data-dirty]'))&&!confirm('Discard unsaved changes?')){history.pushState(null,'',route==='home'?'/':'/'+route);return}if(modal.open)modal.close();render()}};
window.onhashchange=()=>{
 if(!location.hash.startsWith('#k=')&&(dirtyModal()||page.querySelector('[data-dirty]'))&&!confirm('Discard your unsaved edits?')){
 history.replaceState(null,'',DEMO?'#'+route:route==='home'?'/':'/'+route);return
 }
 if(modal.open)modal.close();
 if(location.hash.startsWith('#k=')){
 forget();scanned=DEMO?'':location.hash.slice(3);history.replaceState(null,'',DEMO?location.pathname:'/');
 epoch++;pictures={};state=null;slides={};token=proof='';choices={};filterBy='all';picked='';section='overview';applyContent();render();if(!modal.open&&!DEMO)login()
 }else render()
};
window.addEventListener('pagehide',()=>{token=scanned=proof='';pictures={};state=null;slides={};choices={};applyContent();epoch++;modal.close();page.replaceChildren()});
window.addEventListener('pageshow',e=>{if(e.persisted)startBook()});
startBook();
if(!DEMO)request({op:'cover'},'').then(x=>{if(state)return;front=x.cover||{};if(!state&&route==='story'&&Object.keys(front).length){const paragraphs=page.querySelectorAll('.reading>p');if(paragraphs.length)paragraphs[0].textContent=copy('intro');const heading=page.querySelectorAll('.reading>h3')[1];if(heading)heading.textContent=copy('caption')}if(!state&&$('frame')){page.querySelector('.line').textContent=copy('headline');page.querySelector('.preface p').textContent=copy('intro');page.querySelector('.directory .hand').textContent=copy('tag')}}).catch(()=>{});
