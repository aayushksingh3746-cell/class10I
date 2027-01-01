const ride=['ride1.jpg','ride2.jpg']
const originals=['0.jpg',...ride]
const VERSION=9
const ensured=new Set()
const rateHits=new Map()
function readSlide(raw,i){
 const original={src:originals[i],caption:['APS Lucknow campus','Everyone in the frame','The other side of the ride'][i],access:'public',original:true,slot:10+i}
 if(!raw)return original
 let pic
 try{pic=JSON.parse(raw)}catch{pic={src:raw}}
 if(typeof pic==='string')pic={src:pic}
 if(!pic||!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(pic.src||''))return original
 return {...original,src:pic.src,caption:String(pic.caption||original.caption).slice(0,80),access:pic.access==='public'?'public':'members',original:false}
}
// Last Bell v8.1. Same-origin JSON API. D1 holds people, notes, feedback and config.
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')
const student=/^stu_(0[1-9]|[123]\d|4[0-4])$/,teacher=/^t_[1-9]$/
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const pbkdf2Iters=salt=>String(salt||'').startsWith('v8:')?100000:600000
function check(ok,error='Access denied',status=403,extra=null){if(!ok)throw {error,status,extra}}
function validImage(v){return typeof v==='string'&&v.length<440000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)}
function validSlot(slot){return Number.isInteger(slot)&&((slot>=21&&slot<=29)||(slot>=30&&slot<=35)||(slot>=101&&slot<=144))}
function deviceName(ua=''){
 const s=String(ua||'')
 const browser=/Edg\//.test(s)?'Edge':/OPR\/|Opera/.test(s)?'Opera':/Firefox\//.test(s)?'Firefox':/Chrome\//.test(s)&&!/Edg\//.test(s)?'Chrome':/Safari\//.test(s)?'Safari':'Browser'
 const os=/iPhone/.test(s)?'iPhone':/iPad/.test(s)?'iPad':/Android/.test(s)?'Android':/Windows/.test(s)?'Windows':/Macintosh|Mac OS/.test(s)?'macOS':/Linux/.test(s)?'Linux':'Device'
 return browser+' on '+os
}
function throttle(ip){
 if(!ip)return
 const now=Date.now()
 if(rateHits.size>500){for(const [k,v] of rateHits)if(now>v.reset)rateHits.delete(k)}
 const rec=rateHits.get(ip)
 if(!rec||now>rec.reset){rateHits.set(ip,{n:1,reset:now+300000});return}
 rec.n++
 check(rec.n<=120,'Too many sign-in attempts. Please wait a few minutes.',429,{retryAfter:Math.max(1,Math.ceil((rec.reset-now)/1000))})
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
 const headers={
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'X-Robots-Tag':'noindex, nofollow, noarchive',
  'Cross-Origin-Opener-Policy':'same-origin',
  'Strict-Transport-Security':'max-age=31536000; includeSubDomains'
 }
 const started=Date.now(),trace=crypto.randomUUID()
 const out=(data={},status=200)=>{
  const ms=Date.now()-started
  headers['Server-Timing']='worker;dur='+ms
  headers['X-Request-ID']=trace
  if(status>=500||ms>2000)console.warn(JSON.stringify({event:status>=500?'request_error':'slow_request',trace,status,ms}))
  return Response.json(data,{headers,status})
 }
 try{
 const db=env.DB,q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const one=(...args)=>q(...args).first(), all=async(...args)=>(await q(...args).all()).results
 const ensure=async(name,sql)=>{if(ensured.has(name))return;await q(sql).run();ensured.add(name)}
 const cfg=async id=>JSON.parse((await one('SELECT links FROM config WHERE id=?',id))?.links||'{}')
 const set=(id,v)=>q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',id,JSON.stringify(v)).run()
 const initAudit=()=>ensure('bell_audit','CREATE TABLE IF NOT EXISTS bell_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,at INTEGER NOT NULL,action TEXT NOT NULL,detail TEXT)')
 const logAudit=async(action,detail='')=>{try{await initAudit();await q('INSERT INTO bell_audit(at,action,detail) VALUES(unixepoch(),?,?)',String(action).slice(0,40),String(detail||'').slice(0,100)).run();await q('DELETE FROM bell_audit WHERE id <= (SELECT max(id)-500 FROM bell_audit)').run()}catch{console.warn(JSON.stringify({event:'audit_write_failed',trace}))}}
 if(url.pathname==='/api/health')return out({ready:!!await one("SELECT 1 FROM people WHERE id='admin' AND expires>unixepoch() AND digest IS NOT NULL"),version:VERSION})
 const ct=(req.headers.get('content-type')||'').toLowerCase()
 check(url.pathname==='/api/vault'&&req.method==='POST'&&req.headers.get('Origin')===url.origin&&ct.startsWith('application/json'))
 const cl=req.headers.get('content-length')
 if(cl!==null)check(Number(cl)<470000,'File too large',413)
 const rawBody=await req.text()
 check(rawBody.length<470000,'File too large',413)
 let payload
 try{payload=JSON.parse(rawBody)}catch{check(false,'Invalid request.',400)}
 check(isObj(payload),'Invalid request.',400)
 const {op,id='',key='',proof='',value,slot,viewer}=payload
 const cookie=req.headers.get('Cookie')?.match(/(?:^|; *)__Host-bell=([a-f0-9-]{72})(?:;|$)/)?.[1]
 const sid=await sha(cookie||'')
 const initSessions=()=>ensure('bell_sessions','CREATE TABLE IF NOT EXISTS bell_sessions(token TEXT PRIMARY KEY,owner TEXT,pass TEXT,until_at INTEGER)')
 const initSessionMeta=()=>ensure('bell_session_meta','CREATE TABLE IF NOT EXISTS bell_session_meta(token TEXT PRIMARY KEY,device TEXT,created INTEGER,seen INTEGER)')
 const initLocks=()=>ensure('diary_locks','CREATE TABLE IF NOT EXISTS diary_locks(id TEXT PRIMARY KEY,salt TEXT NOT NULL,verifier TEXT,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0)')
 if(op==='challenge'||op==='login'){
  if(op==='login')throttle(req.headers.get('CF-Connecting-IP')||'')
  const bad='Check your username and password or scan a current pass.'
  const normal=x=>String(x||'').trim().replace(/\s+/g,' ').toLowerCase()
  const name=normal(id)
  if(key)check(typeof key==='string'&&/^[A-Za-z0-9_-]{43}$/.test(key),bad)
  const isCardReq=op==='login'&&!!key&&isObj(value)&&value.card===true
  const lookupByKey=!!key&&(!name||isCardReq)
  const rows=lookupByKey?[await one('SELECT * FROM people WHERE digest=? AND expires>unixepoch()',await sha(key))]:
    (await all('SELECT id,name,roll,digest FROM people WHERE expires>unixepoch() AND digest IS NOT NULL')).filter(r=>r.id===name||(r.id!=='admin'&&(normal(r.name)===name||r.roll!=null&&String(r.roll)===name)))
  const p=rows[0]
  const matched=rows.length===1&&!!p&&(!name||p.id===name||normal(p.name)===name||p.roll!=null&&String(p.roll)===name)
  if(op==='challenge'&&!key&&!matched){
   const fakeSalt='v8:'+(await sha('lb-anon:'+name)).slice(0,32)
   return out({id:'',salt:fakeSalt,first:false,iters:100000})
  }
  check(matched,bad)
  await initLocks()
  await q('INSERT OR IGNORE INTO diary_locks(id,salt) VALUES (?,?)',p.id,'v8:'+crypto.randomUUID()).run()
  const lock=await one('SELECT * FROM diary_locks WHERE id=?',p.id)
  if(op==='challenge')return out({id:p.id,salt:lock.salt,first:!lock.verifier,iters:pbkdf2Iters(lock.salt)})
  const card=!!key&&(student.test(p.id)||teacher.test(p.id))&&isObj(value)&&value.card===true
  const initial=!lock.verifier&&p.id!=='admin'
  if(!initial&&!card)check(typeof proof==='string'&&/^[a-f0-9]{64}$/.test(proof),bad)
  const nowSec=Math.floor(Date.now()/1000)
  if(!card&&lock.blocked>nowSec){
   const retryAfter=Math.max(1,lock.blocked-nowSec)
   check(false,p.id==='admin'?'Too many failed attempts.':'Password sign-in is paused. Use your QR card now, or wait for the timer.',429,{retryAfter})
  }
  const bumpTries=()=>q('UPDATE diary_locks SET blocked=CASE WHEN tries>=4 THEN unixepoch()+600 ELSE blocked END,tries=(tries+1)%5 WHERE id=?',p.id).run()
  const hash=await sha(proof)
  if(card){
   check(key&&typeof key==='string'&&key.length===43&&await sha(key)===p.digest,bad)
  }else if(initial){
   if(!key||typeof key!=='string'||key.length!==43||await sha(key)!==p.digest){
    await bumpTries()
    check(false,bad)
   }
  }else if(!lock.verifier){
   check(key&&value===true&&await sha(key)===p.digest,'Use your first-login pass.')
   check((await q('UPDATE diary_locks SET verifier=? WHERE id=? AND verifier IS NULL AND EXISTS(SELECT 1 FROM people WHERE id=? AND digest=?)',hash,p.id,p.id,p.digest).run()).meta.changes,bad)
  }else if(hash!==lock.verifier){
   await bumpTries()
   check(false,bad)
  }
  await initSessions();await initSessionMeta()
  const duration=p.id!=='admin'&&isObj(value)&&value.remember===true?2592000:3600
  const secret=crypto.randomUUID()+crypto.randomUUID()
  const tokenHash=await sha(secret)
  const dev=deviceName(req.headers.get('User-Agent')||'')
  await db.batch([
   ...(card?[]:[q('UPDATE diary_locks SET tries=0,blocked=0 WHERE id=?',p.id)]),
   q('DELETE FROM bell_sessions WHERE token=? OR until_at<=unixepoch()',sid),
   q('INSERT INTO bell_sessions VALUES(?,?,?,unixepoch()+?)',tokenHash,p.id,p.digest,duration),
   q('INSERT OR REPLACE INTO bell_session_meta VALUES(?,?,unixepoch(),unixepoch())',tokenHash,dev),
   q('DELETE FROM bell_session_meta WHERE token NOT IN (SELECT token FROM bell_sessions)')
  ])
  headers['Set-Cookie']='__Host-bell='+secret+'; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age='+duration
  return out({id:p.id})
 }
 if(op==='logout'){
  headers['Set-Cookie']='__Host-bell=; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age=0'
  if(cookie){
   await initSessions();await initSessionMeta()
   await db.batch([q('DELETE FROM bell_sessions WHERE token=?',sid),q('DELETE FROM bell_session_meta WHERE token=?',sid)])
  }
  const r=out()
  if(value==='device')r.headers.append('Set-Cookie','__Host-classDevice=; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age=0')
  return r
 }
 if(cookie)await initSessions()
 const person=cookie&&await one('SELECT p.id,p.name FROM people p JOIN bell_sessions b ON b.owner=p.id AND b.pass=p.digest WHERE token=? AND b.until_at>unixepoch() AND p.expires>unixepoch()',sid)
 const me=person?.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(viewer&&op!=='start')check(viewer===me,'Account changed. Reopen the page before saving.',401)
 // Name correction only. Opening Admin never resets member credentials.
 let resetAt=0
 if(admin&&op==='start'&&['admin','editor'].includes(value)){
  await ensure('bell_migrations','CREATE TABLE IF NOT EXISTS bell_migrations(name TEXT PRIMARY KEY, applied INTEGER NOT NULL)')
  const renameMig='v8_2_rename_ayushman_tripathi'
  if(!await one('SELECT 1 FROM bell_migrations WHERE name=?',renameMig)){
   await ensure('voices','CREATE TABLE IF NOT EXISTS voices(owner TEXT PRIMARY KEY,ref TEXT UNIQUE,body TEXT,byline TEXT,state TEXT)')
   const onceR=" AND NOT EXISTS(SELECT 1 FROM bell_migrations WHERE name=?)"
   await db.batch([
    q("UPDATE people SET name='Ayushman Tripathi' WHERE lower(trim(name)) IN ('ayushman trivedi','ayushman triphati')"+onceR,renameMig),
    q("UPDATE voices SET byline='Ayushman Tripathi' WHERE lower(trim(byline)) IN ('ayushman trivedi','ayushman triphati')"+onceR,renameMig),
    q("INSERT OR IGNORE INTO bell_migrations VALUES(?,unixepoch())",renameMig)
   ])
  }
 }
 const initVoices=()=>ensure('voices','CREATE TABLE IF NOT EXISTS voices(owner TEXT PRIMARY KEY,ref TEXT UNIQUE,body TEXT,byline TEXT,state TEXT)')
 if(op==='voices'){
  await initVoices()
  return out(await all("SELECT ref,body,byline FROM voices WHERE state='live' ORDER BY rowid DESC"))
 }
 if(['diary','entryMedia','sendEntry','editEntry','updateEntry'].includes(op)){
  await ensure('bell_diary','CREATE TABLE IF NOT EXISTS bell_diary(ref TEXT PRIMARY KEY,owner TEXT,day TEXT,title TEXT,body TEXT,kind TEXT,media TEXT,audience TEXT,live INTEGER)')
  await ensure('journal_day9','CREATE INDEX IF NOT EXISTS journal_day9 ON bell_diary(day)')
  if(op==='diary'){
   const mine=value?.mine===true
   if(mine)check(person)
   const where=mine?'owner=?':"(live=1 AND (audience='public' OR ?=1)) OR owner=? OR ?=1"
   if(isObj(value)&&value.paged){
    const limit=Math.min(50,Math.max(5,Number(value.limit)||20))
    const cursor=value.cursor
    if(cursor)check(typeof cursor.day==='string'&&Number.isSafeInteger(cursor.seq))
    const args=mine?[me]:[person?1:0,me||'',admin?1:0]
    const page=cursor?' AND (day,rowid)<(?,?)':''
    const res=await db.batch([
     q("SELECT rowid AS seq,ref,day,title,body,kind,audience,live,CASE WHEN audience='class' THEN (SELECT name FROM people WHERE id=bell_diary.owner) END AS byline,owner=? AS mine FROM bell_diary WHERE ("+where+")"+page+" ORDER BY day DESC,rowid DESC LIMIT ? OFFSET ?",me||'',...args,...(cursor?[cursor.day,cursor.seq]:[]),limit+1,cursor?0:Math.max(0,Number(value.offset)||0)),
     q("SELECT count(*) AS n FROM bell_diary WHERE "+where,...args)
    ])
    const rows=res[0].results,items=rows.slice(0,limit),last=items.at(-1)
    return out({items,hasMore:rows.length>limit,cursor:last?{day:last.day,seq:last.seq}:null,nextOffset:(Number(value.offset)||0)+items.length,total:res[1].results[0].n})
   }
   return out(await all("SELECT ref,day,title,body,kind,audience,live,CASE WHEN audience='class' THEN (SELECT name FROM people WHERE id=bell_diary.owner) END AS byline,owner=? AS mine FROM bell_diary WHERE "+where+" ORDER BY day DESC,rowid DESC LIMIT 200",me||'',person?1:0,me||'',admin?1:0))
  }
  if(op==='entryMedia')return out(await one("SELECT media FROM bell_diary WHERE ref=? AND ((live=1 AND (audience='public' OR ?=1)) OR owner=? OR ?=1)",id,person?1:0,me||'',admin?1:0)||{})
  check(person)
  if(op==='editEntry'){
   if(value==='delete'){
    await q('DELETE FROM bell_diary WHERE ref=? AND (owner=? OR ?=1)',id,me,admin?1:0).run()
    if(admin)await logAudit('diary_delete',id)
   }else{
    check(admin)
    check((await q('UPDATE bell_diary SET live=? WHERE ref=?',value==='publish'?1:0,id).run()).meta.changes,'Entry changed. Refresh before reviewing.',409)
    await logAudit(value==='publish'?'diary_publish':'diary_hide',id)
   }
   return out()
  }
  if(op==='updateEntry'){
   check(isObj(value),'Invalid diary edit.',400)
   const {day='',title='',body=''}=value
   check(/^20\d\d-\d\d-\d\d$/.test(day)&&String(title).trim()&&String(title).length<=90&&String(body).trim()&&String(body).length<=900,'Check all required diary fields.',400)
   const ref=crypto.randomUUID()
   const res=await q("UPDATE bell_diary SET ref=?,day=?,title=?,body=?,live=CASE WHEN audience='public' THEN 0 ELSE live END WHERE ref=? AND (owner=? OR ?=1)",ref,day,String(title).trim(),String(body).trim(),id,me,admin?1:0).run()
   check(res.meta.changes,'Entry changed. Reload to see its latest version.',409)
   return out({ref})
  }
  check(isObj(value),'Invalid diary entry.',400)
  const {day='',title='',body='',media='',audience='',consent}=value
  check(consent&&['public','class'].includes(audience)&&/^20\d\d-\d\d-\d\d$/.test(day)&&String(title).trim()&&String(title).length<=90&&String(body).trim()&&String(body).length<=900,'Check all required diary fields.',400)
  const kind=!media?'text':validImage(media)?'photo':'audio'
  if(kind==='audio')check(typeof media==='string'&&media.length<420000&&/^data:audio\/(webm|mp4|mpeg|ogg|wav);base64,[A-Za-z0-9+/]+=*$/.test(media),'Use a shorter audio clip.',400)
  const nonce=typeof value.nonce==='string'&&value.nonce.length===36?await sha('diary/'+me+'/'+value.nonce):crypto.randomUUID()
  await q('INSERT OR IGNORE INTO bell_diary VALUES(?,?,?,?,?,?,?,?,?)',nonce,me,day,String(title).trim(),String(body).trim(),kind,media,audience,audience==='class'?1:0).run()
  return out()
 }
 if(op==='start'&&(value==='home'||value==='editor'&&admin)||op==='homeAdmin'){
  const editing=op==='homeAdmin'||value==='editor'
  if(editing)check(admin)
  const rows=await all(editing?'SELECT id,links FROM config WHERE id IN (2,3,10,11,12,601)':'SELECT id,links FROM config WHERE id IN (2,10,11,12,601)')
  const data=Object.fromEntries(rows.map(r=>[r.id,r.links]))
  const pref=JSON.parse(data[601]||'{}')
  const slides=originals.map((src,i)=>{
   const pic=readSlide(data[10+i],i)
   return pic.access==='public'||person?pic:readSlide(null,i)
  })
  const main=slides.slice()
  for(const i of [1,2])if(!slides[i].original&&pref.keep!==false)main.push(readSlide(null,i))
  const response={version:VERSION,resetAt,user:person||null,cover:JSON.parse(data[2]||'{}'),slides:main,pref}
  if(editing)response.notice=JSON.parse(data[3]||'{}').notice||''
  if(editing)response.backups=(await all('SELECT id FROM config WHERE id IN (611,612,613)')).map(r=>r.id-601)
  return out(response)
 }
 if(op==='homeVersion')return out({revision:(await cfg(601)).revision||''})
 if(op==='start'&&(!person||value!=='member'))return out({user:person||null,cover:await cfg(2),version:VERSION,resetAt})
 if(op==='image'&&[10,11,12].includes(slot)){
  const photo=readSlide((await one('SELECT links FROM config WHERE id=?',slot))?.links,slot-10)
  return out(photo.access==='public'||me?photo:readSlide(null,slot-10))
 }
 check(admin||s||t,'Please sign in again.',401)
 if(op==='session'){
  await initSessionMeta()
  await q('UPDATE bell_session_meta SET seen=unixepoch() WHERE token=? AND seen<unixepoch()-60',sid).run()
  return out({id:me})
 }
 const registerWrite=who=>q('INSERT OR REPLACE INTO class_revision(owner,stamp) VALUES(?,?)',who,crypto.randomUUID())
 if(['ownPhoto','portraitReview','portrait','profile','nickChoose','registerCheck','book','start'].includes(op)){
  await ensure('class_revision','CREATE TABLE IF NOT EXISTS class_revision(owner TEXT PRIMARY KEY,stamp TEXT NOT NULL)')
 }
 if(op==='registerCheck'){
  const changes=await all('SELECT owner,stamp FROM class_revision')
  const changed=changes.filter(x=>x.stamp!==value?.[x.owner]&&student.test(x.owner))
  if(!changed.length)return out([])
  const rows=await all("SELECT id,profile,EXISTS(SELECT 1 FROM config WHERE id=100+cast(substr(p.id,5) as integer)) AS photo FROM people p WHERE id IN (SELECT value FROM json_each(?))",JSON.stringify(changed.map(x=>x.owner)))
  return out(rows.map(r=>({...r,profile:JSON.parse(r.profile||'{}'),stamp:changed.find(x=>x.owner===r.id).stamp})))
 }
 if(op==='devices'||op==='revokeDevice'){
  await initSessions();await initSessionMeta()
  if(op==='revokeDevice'){
   check(typeof value==='string'&&/^[a-f0-9]{12}$/.test(value),'Invalid device.',400)
   const target=await one('SELECT token FROM bell_sessions WHERE owner=? AND substr(token,1,12)=?',me,value)
   if(target){
    await db.batch([q('DELETE FROM bell_sessions WHERE token=?',target.token),q('DELETE FROM bell_session_meta WHERE token=?',target.token)])
   }
   return out({revokedSelf:target?.token===sid})
  }
  await q('INSERT OR IGNORE INTO bell_session_meta VALUES(?,?,unixepoch(),unixepoch())',sid,deviceName(req.headers.get('User-Agent')||'')).run()
  await q('UPDATE bell_session_meta SET seen=unixepoch() WHERE token=?',sid).run()
  const rows=await all('SELECT b.token,b.until_at,m.device,m.created,m.seen FROM bell_sessions b LEFT JOIN bell_session_meta m ON m.token=b.token WHERE b.owner=? AND b.until_at>unixepoch() ORDER BY COALESCE(m.seen,b.until_at) DESC',me)
  return out(rows.map(r=>({id:r.token.slice(0,12),current:r.token===sid,device:r.device||'Signed-in browser',created:r.created||0,seen:r.seen||0,expires:r.until_at})))
 }
 if(op==='passwordInfo'||op==='passwordChange'||op==='forget'){
  check(s||t)
  await initLocks()
  const lock=await one('SELECT * FROM diary_locks WHERE id=?',me)
  check(lock,'Please sign in again.',401)
  if(op==='passwordInfo')return out({salt:lock.salt,first:!lock.verifier,iters:pbkdf2Iters(lock.salt)})
  if(op==='passwordChange'){
   const nowSec=Math.floor(Date.now()/1000)
   if(lock.blocked>nowSec)check(false,'Try again after the countdown.',429,{retryAfter:Math.max(1,lock.blocked-nowSec)})
   const good=lock.verifier?typeof proof==='string'&&await sha(proof)===lock.verifier:typeof proof==='string'&&!!proof&&!!await one('SELECT id FROM people WHERE id=? AND digest=?',me,await sha(proof))
   if(!good){
    await q('UPDATE diary_locks SET blocked=CASE WHEN tries>=4 THEN unixepoch()+600 ELSE blocked END,tries=(tries+1)%5 WHERE id=?',me).run()
    check(false,'Current password is incorrect.')
   }
   const nextPass=isObj(value)?value.password:value
   const revokeQr=isObj(value)&&value.revokeQr===true
   check(typeof nextPass==='string'&&nextPass.trim().length>=8&&nextPass.length<=128&&!['class10thi',person.name.toLowerCase(),me].includes(nextPass.trim().toLowerCase()),'Choose a different password with 8 or more characters.',400)
   const salt='v8:'+crypto.randomUUID(),enc=new TextEncoder()
   const mat=await crypto.subtle.importKey('raw',enc.encode(nextPass),'PBKDF2',false,['deriveBits'])
   const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(salt)},mat,256)
   const verifier=await sha(Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join(''))
   const changed=await q('UPDATE diary_locks SET verifier=?,salt=?,tries=0,blocked=0 WHERE id=? AND salt=? AND EXISTS (SELECT 1 FROM bell_sessions WHERE token=? AND owner=?)',verifier,salt,me,lock.salt,sid,me).run()
   check(changed.meta.changes,'Please sign in again.',401)
   if(revokeQr){
    const rotated=await sha(crypto.randomUUID()+crypto.randomUUID())
    await q('UPDATE people SET digest=? WHERE id=?',rotated,me).run()
   }
  }
  await initSessionMeta()
  await db.batch([q('DELETE FROM bell_session_meta WHERE token IN (SELECT token FROM bell_sessions WHERE owner=?)',me),q('DELETE FROM bell_sessions WHERE owner=?',me)])
  const r=out()
  for(const k of ['bell','classDevice'])r.headers.append('Set-Cookie','__Host-'+k+'=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0')
  return r
 }
 if(op==='image'){
  check(validSlot(slot))
  const row=await one('SELECT links FROM config WHERE id=?',slot)
  return out({src:row?.links||(slot===30||slot===31?ride[slot-30]:slot===32?'0.jpg':''),original:!row})
 }
 if(op==='images'){
  check(Array.isArray(value)&&value.length>0&&value.length<=15,'Invalid image batch.',400)
  const slots=Array.from(new Set(value.map(Number))).filter(validSlot)
  check(slots.length>0,'Invalid image slots.',400)
  const rows=await all('SELECT id,links FROM config WHERE id IN ('+slots.map(()=>'?').join(',')+')',...slots)
  const map=new Map(rows.map(r=>[r.id,r.links]))
  const res={}
  for(const sl of slots){
   const raw=map.get(sl)
   res[sl]={src:raw||(sl===30||sl===31?ride[sl-30]:sl===32?'0.jpg':''),original:!raw}
  }
  return out(res)
 }
 if(op==='book'||op==='start'){
  if(admin)await q("INSERT OR IGNORE INTO people(id,name) SELECT 't_9','Alka Srivastava' WHERE (SELECT count(*) FROM people WHERE id GLOB 't_[1-8]')=8").run()
  const page=op==='book'?'book':payload.page
  const letters=page==='desk'||page==='book'
  const full=letters||['batch','thoughts','admin'].includes(page)
  const result=await db.batch([
   q("SELECT id,name,roll,"+(full?'profile':"'{}' AS profile")+"  FROM people WHERE id GLOB 'stu_*' OR id GLOB 't_*' ORDER BY id"),
   q("SELECT * FROM notes WHERE (published=1 AND target='batch') OR author=? OR (published=1 AND target=?)",letters&&t?me:'-',letters&&s?me:'-'),
   q("SELECT id,links FROM config WHERE id IN (1,2,3)"),
   q("SELECT owner,stamp FROM class_revision"),
   q("SELECT id FROM config WHERE id BETWEEN 101 AND 144")
  ])
  const [members,notes,config,stamps,photos]=result.map(x=>x.results)
  const state=Object.fromEntries(config.map(x=>[x.id,JSON.parse(x.links||'{}')]))
  const book={members:members.map(m=>({...m,profile:JSON.parse(m.profile||'{}')})),notes,copy:state[3]||{},links:state[1]||{},stamps:Object.fromEntries(stamps.map(x=>[x.owner,x.stamp])),photos:photos.map(x=>x.id)}
  return op==='book'?out(book):out({user:person,book,version:VERSION,cover:state[2]||{}})
 }
 const clean=(str,n=500)=>String(str||'').trim().slice(0,n)
 if(op==='recess'||op==='recessPick'){
  check(s)
  const games=[
   {label:'After school · TPTL',title:'Momos paanch logon ke…',story:'Sujal, Ayush, Ayushman, Kaustubh aur Roshan. Plate sabki, paise Ayush ke. Bhai, agli baar split kar lein?',ask:'Agli plate ka kya scene hai?',options:['Iss baar meri taraf se','Split karte hain','Ayush ko treat do!']},
   {label:'Lunch ke baad',title:'Bhai, ghoomne ka mann kar raha hai.',story:'Lunch khatam. Kisi ne timetable dekha. Agla period Shalini Ma’am ya Ritesh Sir ka. Bas ussi waqt poora school ghoomne ka mann kyun karta hai?',ask:'Bell bajne se pehle?',options:['Ek corridor round','Bottle bharne chalein?','Main toh seat pe hoon']},
   {label:'Last corner · Card table',title:'Ma’am, ek aur round?',story:'Shonali Ma’am ke saath UNO. Ek card bacha aur poori class ko bas ek hi kaam yaad tha — dekhna kisne UNO nahi bola.',ask:'Last card. Kya karoge?',options:['UNO!','Reverse','Chup chaap nikal lo']},
   {label:'SST · Special performance',title:'Swasvit, mic tumhara.',story:'Shalini Ma’am ki class mein Swasvit ne non-negative marks ke liye gaana gaya. Us din marks bachane ka syllabus musical tha.',ask:'Audience ki taraf se?',options:['Once more!','Full marks, Ma’am','Main chorus mein hoon']}
  ]
  await ensure('recess_picks','CREATE TABLE IF NOT EXISTS recess_picks(owner TEXT,game INTEGER,pick INTEGER,PRIMARY KEY(owner,game))')
  if(op==='recessPick'){
   check(Number.isInteger(slot)&&games[slot])
   if(value===null)await q('DELETE FROM recess_picks WHERE owner=? AND game=?',me,slot).run()
   else{
    check(Number.isInteger(value)&&games[slot].options[value])
    await q('INSERT OR REPLACE INTO recess_picks VALUES(?,?,?)',me,slot,value).run()
   }
  }
  return out({games,picks:await all('SELECT * FROM recess_picks ORDER BY rowid')})
 }
 if(op==='ownPhoto'){
  check(s)
  check(value===null||validImage(value),'Choose a smaller photo.',400)
  const code=100+Number(me.slice(4))
  await ensure('pending_pics','CREATE TABLE IF NOT EXISTS pending_pics(owner TEXT PRIMARY KEY,ref TEXT UNIQUE,src TEXT)')
  await db.batch([
   value===null?q('DELETE FROM config WHERE id=?',code):q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',code,value),
   q('DELETE FROM pending_pics WHERE owner=?',me),registerWrite(me)
  ])
  return out()
 }
 if(['portraitRequest','portraitQueue','portraitCheck','portraitReview'].includes(op)){
  await ensure('pending_pics','CREATE TABLE IF NOT EXISTS pending_pics(owner TEXT PRIMARY KEY,ref TEXT UNIQUE,src TEXT)')
  if(op==='portraitRequest'){
   check(s)
   if(value===null)await q('DELETE FROM pending_pics WHERE owner=?',me).run()
   else{
    check(validImage(value),'Choose a smaller photo.',400)
    await q('INSERT OR REPLACE INTO pending_pics VALUES(?,?,?)',me,crypto.randomUUID(),value).run()
   }
  }else if(op==='portraitCheck'){
   check(s||admin&&student.test(id))
   return out(await one('SELECT ref,src FROM pending_pics WHERE owner=?',s?me:id)||{})
  }else{
   check(admin)
   if(op==='portraitQueue')return out(await all('SELECT owner FROM pending_pics ORDER BY rowid'))
   check(student.test(id)&&isObj(value)&&value.ref)
   const writes=[]
   if(value.allow===true)writes.push(q('INSERT OR REPLACE INTO config(id,links) SELECT ?,src FROM pending_pics WHERE owner=? AND ref=?',100+Number(id.slice(4)),id,value.ref))
   writes.push(q('DELETE FROM pending_pics WHERE owner=? AND ref=?',id,value.ref))
   writes.push(registerWrite(id))
   await db.batch(writes)
   await logAudit(value.allow===true?'portrait_approve':'portrait_decline',id)
  }
  return out()
 }
 if(['friends','suggest','decide','nickVote','nickChoose'].includes(op)){
  check(student.test(id))
  await ensure('class_stories','CREATE TABLE IF NOT EXISTS class_stories(ref TEXT PRIMARY KEY,writer TEXT,subject TEXT,nick TEXT,story TEXT,live INTEGER,UNIQUE(writer,subject))')
  await ensure('nick_votes','CREATE TABLE IF NOT EXISTS nick_votes(voter TEXT,subject TEXT,ref TEXT,PRIMARY KEY(voter,subject))')
  if(op==='friends')return out(await all(`SELECT c.*,
    (SELECT count(*) FROM nick_votes v WHERE v.ref=c.ref) AS votes,
    EXISTS(SELECT 1 FROM nick_votes v WHERE v.ref=c.ref AND voter=?) AS voted
    FROM class_stories c WHERE subject=? AND (live=1 OR subject=? OR writer=?) ORDER BY rowid DESC`,me,id,me,me))
  if(op==='nickVote'||op==='nickChoose'){
   check(s)
   if(op==='nickVote'){
    check(id!==me)
    if(value===null)await q('DELETE FROM nick_votes WHERE voter=? AND subject=?',me,id).run()
    else check((await q("INSERT OR REPLACE INTO nick_votes SELECT ?,subject,ref FROM class_stories WHERE subject=? AND ref=? AND live=1 AND nick<>''",me,id,value).run()).meta.changes)
   }else{
    check(id===me)
    check((await q("UPDATE people SET profile=json_set(COALESCE(NULLIF(profile,''),'{}'),'$.nick',c.nick) FROM class_stories AS c WHERE people.id=? AND subject=people.id AND c.ref=? AND c.live=1 AND c.nick<>''",me,value).run()).meta.changes)
    await registerWrite(me).run()
   }
   return out()
  }
  check(s&&isObj(value))
  if(op==='suggest'){
   const nick=clean(value.nick,40),story=clean(value.story,750)
   check(me!==id&&(nick||story),'Write a story or a nickname.',400)
   await q('INSERT OR REPLACE INTO class_stories VALUES(?,?,?,?,?,0)',crypto.randomUUID(),me,id,nick,story).run()
  }else{
   const edit=value.approve?
    q('UPDATE class_stories SET live=1 WHERE ref=? AND subject=? AND subject=?',value.ref,id,me):
    q('DELETE FROM class_stories WHERE ref=? AND subject=? AND (subject=? OR writer=?)',value.ref,id,me,me)
   check((await edit.run()).meta.changes,'This entry changed. Reopen the page.')
  }
  return out()
 }
 if(['myVoice','writeVoice','voiceQueue','reviewVoice'].includes(op)){
  await initVoices()
  if(op==='myVoice'||op==='writeVoice'){
   check(s)
   if(op==='myVoice')return out(await one('SELECT * FROM voices WHERE owner=?',me)||{})
   if(!value)await q('DELETE FROM voices WHERE owner=?',me).run()
   else{
    check(isObj(value),'Write a thought first.',400)
    const body=clean(value.body,1200)
    check(body&&['private','class','pending'].includes(value.state),'Write a thought first.',400)
    const byline=value.credit==='full'?person.name:person.name.trim().split(/\s+/)[0]
    check(value.state!=='pending'||value.consent===true)
    await q('INSERT OR REPLACE INTO voices VALUES(?,?,?,?,?)',me,crypto.randomUUID(),body,byline,value.state).run()
   }
  }else{
   check(admin)
   if(op==='voiceQueue')return out(await all("SELECT * FROM voices WHERE state IN ('pending','live') ORDER BY rowid DESC"))
   check((await q("UPDATE voices SET state=? WHERE ref=? AND state IN ('pending','live')",value===true?'live':'private',id).run()).meta.changes,'This submission changed. Refresh before reviewing.')
   await logAudit(value===true?'voice_publish':'voice_return',id)
  }
  return out()
 }
 if(op==='classVoices'){await initVoices();return out(await all("SELECT byline,body FROM voices WHERE state='class'"))}
 if(['chatList','thread','sendChat','removeChat','chatMedia'].includes(op)){
  check(s||t)
  await ensure('bell_chat','CREATE TABLE IF NOT EXISTS bell_chat(seq INTEGER PRIMARY KEY AUTOINCREMENT,author TEXT NOT NULL,recipient TEXT NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL)')
  await ensure('bell_chat_reads','CREATE TABLE IF NOT EXISTS bell_chat_reads(owner TEXT NOT NULL,peer TEXT NOT NULL,last_seq INTEGER NOT NULL,PRIMARY KEY(owner,peer))')
  await ensure('bell_chat_media','CREATE TABLE IF NOT EXISTS bell_chat_media(seq INTEGER PRIMARY KEY,media TEXT NOT NULL)')
  await ensure('chat_pair','CREATE INDEX IF NOT EXISTS chat_pair9 ON bell_chat(author,recipient,seq)')
  await ensure('chat_in','CREATE INDEX IF NOT EXISTS chat_in9 ON bell_chat(recipient,author,seq)')
  if(op==='chatList'){
   return out(await all(`SELECT peer,recent,
    (SELECT count(*) FROM bell_chat m WHERE m.author=c.peer AND m.recipient=? AND m.seq>COALESCE((SELECT last_seq FROM bell_chat_reads r WHERE r.owner=? AND r.peer=c.peer),0)) AS unread
    FROM (SELECT CASE WHEN author=? THEN recipient ELSE author END AS peer,max(seq) AS recent FROM bell_chat WHERE author=? OR recipient=? GROUP BY peer) c ORDER BY recent DESC`,me,me,me,me,me))
  }
  check((s&&teacher.test(id))||(t&&student.test(id)))
  if(op==='chatMedia'){
   check(Number.isSafeInteger(slot)&&slot>0,'Invalid voice note.',400)
   const msg=await one('SELECT seq FROM bell_chat WHERE seq=? AND ((author=? AND recipient=?) OR (recipient=? AND author=?))',slot,me,id,me,id)
   check(msg,'Voice note unavailable.',404)
   return out(await one('SELECT media FROM bell_chat_media WHERE seq=?',slot)||{})
  }
  if(op==='sendChat'){
   check(await one('SELECT id FROM people WHERE id=?',id))
   check((await one('SELECT COUNT(*) AS n FROM bell_chat WHERE author=? AND created>unixepoch()-60',me)).n<25,'Please wait a minute before sending more.',429)
   await ensure('chat_delivery','CREATE TABLE IF NOT EXISTS chat_delivery(sender TEXT,nonce TEXT,PRIMARY KEY(sender,nonce))')
   const nonce=typeof slot==='string'&&slot.length===36?slot:crypto.randomUUID()
   let text,audio
   if(isObj(value)&&value.audio){
    audio=value.audio
    check(typeof audio==='string'&&audio.length<380000&&/^data:audio\/(webm|mp4|mpeg|ogg|wav);base64,[A-Za-z0-9+/]+=*$/.test(audio),'Use a shorter voice note.',400)
    text='[[voice:'+Math.min(15,Math.max(1,Math.round(Number(value.secs)||1)))+']]'
   }else{
    check(typeof value==='string'&&value.trim()&&value.length<=1200,'Write up to 1,200 characters.',400)
    text=value.trim()
   }
   const once=' WHERE NOT EXISTS(SELECT 1 FROM chat_delivery WHERE sender=? AND nonce=?)'
   const writes=[q('INSERT INTO bell_chat(author,recipient,body,created) SELECT ?,?,?,unixepoch()'+once,me,id,text,me,nonce)]
   if(audio)writes.push(q('INSERT INTO bell_chat_media(seq,media) SELECT (SELECT max(seq) FROM bell_chat WHERE author=? AND recipient=?),?'+once,me,id,audio,me,nonce))
   writes.push(q('INSERT OR IGNORE INTO chat_delivery VALUES(?,?)',me,nonce))
   await db.batch(writes)
  }
  if(op==='removeChat'){
   await db.batch([
    q('DELETE FROM bell_chat_media WHERE seq IN (SELECT seq FROM bell_chat WHERE seq=? AND author=? AND recipient=?)',value,me,id),
    q('DELETE FROM bell_chat WHERE seq=? AND author=? AND recipient=?',value,me,id)
   ])
  }
  if(op==='thread'&&Number.isSafeInteger(value?.seen)&&value.seen>0){
   await q("INSERT INTO bell_chat_reads(owner,peer,last_seq) SELECT ?,?,seq FROM bell_chat WHERE seq=? AND recipient=? AND author=? ON CONFLICT(owner,peer) DO UPDATE SET last_seq=max(last_seq,excluded.last_seq)",me,id,value.seen,me,id).run()
  }
  if(op==='thread'&&typeof value?.search==='string'){
   const term=value.search.trim().slice(0,100)
   check(term)
   const hits=await all("SELECT seq,author,created,body FROM bell_chat WHERE ((author=? AND recipient=?) OR (recipient=? AND author=?)) AND instr(lower(body),lower(?))>0 ORDER BY seq DESC LIMIT 101",me,id,me,id,term)
   return out({items:hits.slice(0,100).reverse(),more:hits.length>100})
  }
  if(op==='thread'&&isObj(value)&&Number.isSafeInteger(value.after)&&value.after>=0){
   const fresh=await all('SELECT * FROM bell_chat WHERE seq>? AND ((author=? AND recipient=?) OR (recipient=? AND author=?)) ORDER BY seq ASC LIMIT 100',value.after,me,id,me,id)
   const peerRead=(await one('SELECT last_seq FROM bell_chat_reads WHERE owner=? AND peer=?',id,me))?.last_seq||0
   const visible=Array.isArray(value.visible)?value.visible.filter(Number.isSafeInteger).slice(-500):[]
   const active=visible.length?await all("SELECT seq FROM bell_chat WHERE seq IN (SELECT value FROM json_each(?)) AND ((author=? AND recipient=?) OR (recipient=? AND author=?))",JSON.stringify(visible),me,id,me,id):[]
   return out({items:fresh,peerRead,removed:visible.filter(n=>!active.some(r=>r.seq===n))})
  }
  const before=Number.isSafeInteger(slot)&&slot>0?slot:Number.MAX_SAFE_INTEGER
  const items=(await all('SELECT * FROM bell_chat WHERE seq<? AND ((author=? AND recipient=?) OR (recipient=? AND author=?)) ORDER BY seq DESC LIMIT 50',before,me,id,me,id)).reverse()
  const peerRead=(await one('SELECT last_seq FROM bell_chat_reads WHERE owner=? AND peer=?',id,me))?.last_seq||0
  if(isObj(value)&&value.meta)return out({items,peerRead})
  return out(items)
 }
 if(['messages','post','moderate'].includes(op)){
  await ensure('legacy_posts','CREATE TABLE IF NOT EXISTS legacy_posts(ref TEXT PRIMARY KEY,owner TEXT,dest TEXT,body TEXT,live INTEGER,UNIQUE(owner,dest))')
  if(op==='messages'){
   if(id&&(teacher.test(id)||student.test(id)))return out(await all('SELECT * FROM legacy_posts WHERE dest=? AND (live=1 OR owner=? OR dest=? OR ?=1) ORDER BY rowid DESC',id,me,me,admin?1:0))
   return out(await all('SELECT * FROM legacy_posts WHERE live=1 OR owner=? OR dest=? OR ?=1 ORDER BY rowid DESC',me,me,admin?1:0))
  }
  if(op==='post'){
   check(s&&teacher.test(id)&&clean(value,350),'Write a line first.',400)
   await q('INSERT OR REPLACE INTO legacy_posts VALUES(?,?,?,?,1)',crypto.randomUUID(),me,id,clean(value,350)).run()
  }else{
   const post=await one('SELECT * FROM legacy_posts WHERE ref=?',id)
   check(post&&(admin||me===post.dest||(!value&&post.owner===me)))
   if(value)await q('UPDATE legacy_posts SET live=1 WHERE ref=?',id).run()
   else await q('DELETE FROM legacy_posts WHERE ref=?',id).run()
   if(admin)await logAudit(value?'tribute_publish':'tribute_delete',id)
  }
  return out()
 }
 if(['albums','frame','addFrame','deleteFrame'].includes(op)){
  await ensure('legacy_frames','CREATE TABLE IF NOT EXISTS legacy_frames(ref TEXT PRIMARY KEY,album TEXT,title TEXT,caption TEXT,src TEXT,clip TEXT)')
  if(op==='albums')return out(await all('SELECT ref,album,title,caption,clip FROM legacy_frames ORDER BY rowid'))
  if(op==='frame')return out(await one('SELECT src FROM legacy_frames WHERE ref=?',id)||{})
  check(admin)
  if(op==='deleteFrame'){await q('DELETE FROM legacy_frames WHERE ref=?',id).run();await logAudit('album_delete',id)}
  else{
   check(isObj(value),'Invalid photo submission.',400)
   const clip=clean(value.clip,1500)
   check(validImage(value.src)&&clean(value.album)&&clean(value.title)&&(!clip||/^https:\/\/[^\s]+$/i.test(clip)),'Use a photo, album name, title and optional HTTPS link.',400)
   await q('INSERT INTO legacy_frames VALUES(?,?,?,?,?,?)',crypto.randomUUID(),clean(value.album,60),clean(value.title,90),clean(value.caption,500),value.src,clip).run()
   await logAudit('album_add','Class album')
  }
  return out()
 }
 if(op==='portrait'){
  check(student.test(id)&&admin&&slot===1)
  const code=100+Number(id.slice(4))
  if(!value)await q('DELETE FROM config WHERE id=?',code).run()
  else{
   check(validImage(value),'Choose a smaller photo.',400)
   await q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',code,value).run()
  }
  await registerWrite(id).run()
  await logAudit(value?'portrait_set':'portrait_remove',id)
  return out()
 }
 if(op==='directory')return out((await all('SELECT id FROM config WHERE id BETWEEN 101 AND 144')).map(r=>r.id))
 if(op==='activate'){
  check(admin&&Array.isArray(value)&&value.length>0&&value.length<=53)
  const normal=n=>String(n||'').toLowerCase().replace(/[^a-z]/g,'').replace(/(maam|sir)$/,'')
  const roster=await all('SELECT id,name FROM people')
  const seen=new Set()
  for(const r of value){
   check(isObj(r)&&(student.test(r.id)||teacher.test(r.id))&&/^[a-f0-9]{64}$/.test(r.digest)&&!seen.has(r.id)&&!seen.has(r.digest))
   const member=roster.find(m=>m.id===r.id)
   check(member&&normal(member.name)===normal(r.name),'Name mismatch for '+r.id+'. Use People & QR to issue a matching replacement.')
   seen.add(r.id);seen.add(r.digest)
  }
  await initLocks();await initSessions()
  await ensure('issued_cards','CREATE TABLE IF NOT EXISTS issued_cards(digest TEXT PRIMARY KEY)')
  const packed=JSON.stringify(value)
  const changed=await db.batch([
   q("UPDATE people SET digest=json_extract(entry.value,'$.digest'),expires=unixepoch()+31536000 FROM json_each(?) AS entry WHERE people.id=json_extract(entry.value,'$.id') AND NOT EXISTS(SELECT 1 FROM diary_locks WHERE id=people.id AND verifier IS NOT NULL) AND NOT EXISTS(SELECT 1 FROM issued_cards WHERE digest=json_extract(entry.value,'$.digest')) RETURNING people.id",packed),
   q("INSERT OR IGNORE INTO issued_cards SELECT json_extract(value,'$.digest') FROM json_each(?)",packed),
   q("DELETE FROM bell_sessions WHERE NOT EXISTS(SELECT 1 FROM people WHERE people.id=bell_sessions.owner AND people.digest=bell_sessions.pass)")
  ])
  const ids=changed[0].results.map(r=>r.id)
  await logAudit('cards_activate',ids.length+' cards')
  return out({ids})
 }
 if(op==='reset'||op==='batchPass'){
  check(admin)
  const rows=op==='reset'?[{id,digest:value}]:value
  check(Array.isArray(rows)&&rows.length&&rows.length<=53)
  check(new Set(rows.map(r=>r?.id)).size===rows.length)
  for(const r of rows)check(isObj(r)&&typeof r.id==='string'&&(teacher.test(r.id)||student.test(r.id))&&typeof r.digest==='string'&&/^[a-f0-9]{64}$/.test(r.digest))
  await initLocks();await initSessions()
  const packed=JSON.stringify(rows.map(({id,digest})=>({id,digest})))
  const writes=[
   q("UPDATE people SET digest=(SELECT json_extract(value,'$.digest') FROM json_each(?) WHERE json_extract(value,'$.id')=people.id),expires=unixepoch()+31536000 WHERE id IN (SELECT json_extract(value,'$.id') FROM json_each(?))",packed,packed),
   q("DELETE FROM bell_sessions WHERE owner IN (SELECT json_extract(value,'$.id') FROM json_each(?))",packed)
  ]
  if(op==='reset')writes.push(q('DELETE FROM diary_locks WHERE id=?',id))
  await db.batch(writes)
  await logAudit(op==='reset'?'password_reset':'batch_pass',op==='reset'?id:rows.length+' passes')
  return out()
 }
 if(op==='note'&&t){
  check((id==='batch'||student.test(id))&&isObj(value))
  const body=clean(value.body,3000)
  const old=value.previous
  check(old===null||isObj(old),'Reload My Desk before editing a letter.',409)
  const changed=old===null
   ?body&&await q("INSERT OR IGNORE INTO notes(author,target,body,published) VALUES(?,?,?,?)",me,id,body,value.live?1:0).run()
   :body?await q("UPDATE notes SET body=?,published=? WHERE author=? AND target=? AND body=? AND published=?",body,value.live?1:0,me,id,old.body,old.published?1:0).run()
   :await q("DELETE FROM notes WHERE author=? AND target=? AND body=? AND published=?",me,id,old.body,old.published?1:0).run()
  check(changed?.meta.changes,'Letter changed in another tab. Copy your edits and reload before saving.',409)
 }else if(op==='profile'&&s){
  check(isObj(value),'Invalid profile.',400)
  const profile=JSON.parse((await one('SELECT profile FROM people WHERE id=?',me)).profile||'{}')
  for(const k of ['nick','quote','likely','memory','thought'])profile[k]=clean(value[k],750)
  await db.batch([q('UPDATE people SET profile=? WHERE id=?',JSON.stringify(profile),me),registerWrite(me)])
 }else if(op==='message'){
  check(clean(value),'Enter a message.',400)
  await q('INSERT INTO feedback(sender,body,sent) VALUES(?,?,?)',me,clean(value,1200),Date.now()).run()
 }else if(op==='wall')return out(await all("SELECT name,signature FROM people WHERE signature<>''"))
 else if(op==='sign'){
  check(value===''||validImage(value),'Invalid signature.',400)
  await q('UPDATE people SET signature=? WHERE id=?',value,me).run()
 }else{
  check(admin)
  if(op==='publishHome'){
   check(Number.isInteger(slot)&&slot>=10&&slot<=12&&isObj(value)&&isObj(value.cover))
   const revision=crypto.randomUUID()
   const old=await cfg(601)
   check((old.revision||'')===value.revision,'Another editor saved changes. Reload this page before publishing.',409)
   const writes=[],write=(i,obj)=>writes.push(q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',i,JSON.stringify(obj)))
   const pic=value.photo
   if(pic){
    check(isObj(pic)&&['replace','original','undo'].includes(pic.action))
    const previous=await one('SELECT links FROM config WHERE id=?',slot)
    const backup=slot+601
    if(pic.action==='replace'){
     check(validImage(pic.src)&&pic.consent===true&&['public','members'].includes(pic.access),'Confirm permission and choose who can see this photo.')
     write(slot,{src:pic.src,caption:clean(pic.caption,80),access:pic.access})
    }else if(pic.action==='undo'){
     const stored=await one('SELECT links FROM config WHERE id=?',backup)
     check(stored,'No previous photo available.')
     if(stored.links==='{}')writes.push(q('DELETE FROM config WHERE id=?',slot))
     else writes.push(q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',slot,stored.links))
    }else writes.push(q('DELETE FROM config WHERE id=?',slot))
    writes.push(q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',backup,previous?.links||'{}'))
   }
   write(2,{title:clean(value.cover.title,20),intro:clean(value.cover.intro,120),tag:clean(value.cover.tag,48)})
   if(typeof value.notice==='string')writes.push(q("INSERT INTO config(id,links) VALUES(3,json_object('notice',?)) ON CONFLICT(id) DO UPDATE SET links=json_set(links,'$.notice',?)",clean(value.notice),clean(value.notice)))
   write(601,{revision,keep:value.keep!==false,featured:pic?slot:(old.featured||10)})
   await db.batch(writes)
   await logAudit('home_publish','Slide '+(slot-9)+(pic?' ('+pic.action+')':''))
   return out({revision})
  }
  if(op==='export')return out(await all('SELECT id,links FROM config ORDER BY id'))
  if(op==='fullBackup'){
   await Promise.all([
    ensure('bell_diary','CREATE TABLE IF NOT EXISTS bell_diary(ref TEXT PRIMARY KEY,owner TEXT,day TEXT,title TEXT,body TEXT,kind TEXT,media TEXT,audience TEXT,live INTEGER)'),
    initVoices(),
    ensure('class_stories','CREATE TABLE IF NOT EXISTS class_stories(ref TEXT PRIMARY KEY,writer TEXT,subject TEXT,nick TEXT,story TEXT,live INTEGER,UNIQUE(writer,subject))'),
    ensure('nick_votes','CREATE TABLE IF NOT EXISTS nick_votes(voter TEXT,subject TEXT,ref TEXT,PRIMARY KEY(voter,subject))'),
    ensure('legacy_posts','CREATE TABLE IF NOT EXISTS legacy_posts(ref TEXT PRIMARY KEY,owner TEXT,dest TEXT,body TEXT,live INTEGER,UNIQUE(owner,dest))'),
    ensure('recess_picks','CREATE TABLE IF NOT EXISTS recess_picks(owner TEXT,game INTEGER,pick INTEGER,PRIMARY KEY(owner,game))'),
    initAudit()
   ])
   const [people,notes,config,feedback,diaryRows,voices,stories,votes,tributes,recessPicks,audit]=await Promise.all([
    all("SELECT id,name,roll,profile,signature FROM people WHERE id<>'admin' ORDER BY id"),
    all("SELECT author,target,body,published FROM notes WHERE published=1 AND target='batch'"),
    all('SELECT id,links FROM config ORDER BY id'),
    all('SELECT * FROM feedback ORDER BY sent DESC'),
    all('SELECT ref,owner,day,title,body,kind,audience,live FROM bell_diary ORDER BY day DESC,rowid DESC'),
    all("SELECT * FROM voices WHERE state IN ('live','class') ORDER BY rowid DESC"),
    all('SELECT * FROM class_stories WHERE live=1 ORDER BY rowid DESC'),
    [],
    all('SELECT * FROM legacy_posts ORDER BY rowid DESC'),
    [],
    all('SELECT * FROM bell_audit ORDER BY id DESC LIMIT 100')
   ])
   return out({saved:new Date().toISOString(),version:VERSION,note:'Partial export. Excludes private drafts, pending stories, nickname votes, student-only lunch picks and diary attachments. Password hashes, active sessions, private teacher letters and private 1-to-1 chats are excluded for privacy (use Wrangler D1 export for raw SQL).',people,notes,config,feedback,diary:diaryRows,voices,class_stories:stories,nick_votes:votes,tributes,recess_picks:recessPicks,audit})
  }
  if(op==='auditLog'){
   await initAudit()
   return out(await all('SELECT id,at,action,detail FROM bell_audit ORDER BY id DESC LIMIT 100'))
  }
  if(op==='inbox')return out(await all('SELECT * FROM feedback ORDER BY sent DESC LIMIT 200'))
  if(op==='access'){await initLocks();return out(await all("SELECT p.id,p.expires,p.digest IS NOT NULL AS active,l.verifier IS NOT NULL AS claimed FROM people p LEFT JOIN diary_locks l ON p.id=l.id WHERE p.id<>'admin'"))}
  if(op==='pass'){
   check(student.test(id)||teacher.test(id))
   check(value===null||/^[a-f0-9]{64}$/.test(value))
   await initSessions()
   await db.batch([q('UPDATE people SET digest=?,expires=unixepoch()+31536000 WHERE id=?',value,id),q('DELETE FROM bell_sessions WHERE owner=?',id)])
   await logAudit(value===null?'pass_revoke':'pass_issue',id)
  }else if(op==='photo'){
   check(Number.isInteger(slot)&&slot>=21&&slot<=35,'Reload Admin before editing homepage photos.',409)
   if(!value)await q('DELETE FROM config WHERE id=?',slot).run()
   else{
    check(isObj(value)&&validImage(value.src),'Upload a smaller JPEG.',400)
    await q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',slot,value.src).run()
   }
   await logAudit(value?'photo_update':'photo_restore','Slot '+slot)
  }else if(op==='edit'){
   check([1,2,3].includes(slot)&&isObj(value))
   const current=await cfg(slot)
   for(const [k,v] of Object.entries(value)){
    check(slot===1?/^(photos|group|album|email)$/.test(k):slot===2?/^(title|intro|tag)$/.test(k):/^(notice|letter|(?:quote|memory|photo|award|remark|signed|scene|heading)[0-8]|(?:skill|mark)[0-8][0-2])$/.test(k))
    if(slot===1&&v)check(k==='email'?/^[\w.+-]+@[\w.-]+$/.test(v):/^https:\/\/[^\s]+$/.test(v),'Use an HTTPS link or valid email.',400)
    current[k]=clean(v,k==='letter'?2600:500)
   }
   await set(slot,current)
   await logAudit('config_edit','Slot '+slot)
  }else check(false)
 }
 return out()
 }catch(e){return out({error:e.error||'Could not complete this request. Check the D1 connection.',...(e.extra||{})},e.status||500)}
}}
