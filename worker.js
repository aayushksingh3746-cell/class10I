// Last Bell. Same-origin JSON API. D1 already holds people, notes, feedback and config.
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')
const student=/^stu_(0[1-9]|[123]\d|4[0-4])$/,teacher=/^t_[1-9]$/
function check(ok,error='Access denied',status=403){if(!ok)throw {error,status}}
function validImage(v){return typeof v==='string'&&v.length<440000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
 const out=(data={},status=200)=>Response.json(data,{headers,status})
 try{
 const db=env.DB,q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const one=(...args)=>q(...args).first(), all=async(...args)=>(await q(...args).all()).results
 const cfg=async id=>JSON.parse((await one('SELECT links FROM config WHERE id=?',id))?.links||'{}')
 const set=(id,v)=>q('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',id,JSON.stringify(v)).run()
 if(url.pathname==='/api/health')return out({ready:!!await one("SELECT 1 FROM people WHERE id='admin' AND expires>unixepoch() AND digest IS NOT NULL")})
 check(url.pathname==='/api/vault'&&req.method==='POST'&&req.headers.get('Origin')===url.origin&&req.headers.get('content-type')==='application/json')
 check(Number(req.headers.get('content-length'))<470000,'File too large',413)
 const {op,id='',key='',proof='',value,slot}=await req.json()
 const cookie=req.headers.get('Cookie')?.match(/(?:^|; *)__Host-bell=([a-f0-9-]{72})(?:;|$)/)?.[1]
 const sid=await sha(cookie||'')
 const init=()=>q('CREATE TABLE IF NOT EXISTS bell_sessions(token TEXT PRIMARY KEY,owner TEXT,pass TEXT,until_at INTEGER)').run()
 if(op==='challenge'||op==='login'){
  const bad='Check your username and password or scan a current pass.'
  const p=key?await one('SELECT * FROM people WHERE digest=? AND expires>unixepoch()',await sha(key)):
    await one('SELECT * FROM people WHERE (id=? OR CAST(roll AS TEXT)=?) AND expires>unixepoch() AND digest IS NOT NULL',id,id)
  check(p&&(!id||id===p.id||String(p.roll)===id),bad)
  await q('CREATE TABLE IF NOT EXISTS diary_locks(id TEXT PRIMARY KEY,salt TEXT NOT NULL,verifier TEXT,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0)').run()
  await q('INSERT OR IGNORE INTO diary_locks(id,salt) VALUES (?,?)',p.id,crypto.randomUUID()).run()
  const lock=await one('SELECT * FROM diary_locks WHERE id=?',p.id)
  if(op==='challenge')return out({id:p.id,salt:lock.salt,first:!lock.verifier})
  check(/^[a-f0-9]{64}$/.test(proof),bad)
  check(lock.blocked<=Date.now()/1000,'Try again in ten minutes.',429)
  const hash=await sha(proof)
  if(!lock.verifier){
   check(key&&value===true,'Use your first-login pass.')
   check((await q('UPDATE diary_locks SET verifier=? WHERE id=? AND verifier IS NULL AND EXISTS(SELECT 1 FROM people WHERE id=? AND digest=?)',hash,p.id,p.id,p.digest).run()).meta.changes,bad)
  }else if(hash!==lock.verifier){
   await q('UPDATE diary_locks SET blocked=CASE WHEN tries>=4 THEN unixepoch()+600 ELSE blocked END,tries=(tries+1)%5 WHERE id=?',p.id).run()
   check(false,bad)
  }
  await init()
  const secret=crypto.randomUUID()+crypto.randomUUID()
  await db.batch([q('UPDATE diary_locks SET tries=0,blocked=0 WHERE id=?',p.id),q('DELETE FROM bell_sessions WHERE token=? OR until_at<=unixepoch()',sid),q('INSERT INTO bell_sessions VALUES(?,?,?,unixepoch()+3600)',await sha(secret),p.id,p.digest)])
  headers['Set-Cookie']='__Host-bell='+secret+'; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age=3600'
  return out({id:p.id})
 }
 if(op==='logout'){
  headers['Set-Cookie']='__Host-bell=; HttpOnly; Secure; Path=/; SameSite=Strict; Max-Age=0'
  if(cookie)await q('DELETE FROM bell_sessions WHERE token=?',sid).run()
  return out()
 }
 const person=cookie&&await one('SELECT p.id,p.name FROM people p JOIN bell_sessions b ON b.owner=p.id AND b.pass=p.digest WHERE token=? AND b.until_at>unixepoch() AND p.expires>unixepoch()',sid)
 const me=person?.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(op==='start')return out({user:person||null,cover:await cfg(2)})
 if(op==='image'&&[10,11,12].includes(slot)){
  const photo=await cfg(slot)
  return out(photo.access==='public'||me?photo:{})
 }
 check(admin||s||t,'Please sign in again.',401)
 if(op==='image'){
  check(Number.isInteger(slot)&&(slot>=21&&slot<=29||slot>=30&&slot<=35||slot>=101&&slot<=144))
  const row=await one('SELECT links FROM config WHERE id=?',slot)
  return out({src:row?.links||''})
 }
 if(op==='book'){
  if(admin)await q("INSERT OR IGNORE INTO people(id,name) SELECT 't_9','Alka Srivastava' WHERE (SELECT count(*) FROM people WHERE id GLOB 't_[1-8]')=8").run()
  const members=await all("SELECT id,name,roll,profile FROM people WHERE id GLOB 'stu_*' OR id GLOB 't_*' ORDER BY id")
  const notes=await all("SELECT * FROM notes WHERE (published=1 AND target='batch') OR author=? OR (published=1 AND target=?)",t?me:'-',s?me:'-')
  return out({members:members.map(m=>({...m,profile:JSON.parse(m.profile||'{}')})),notes,copy:await cfg(3),links:await cfg(1)})
 }
 const clean=(str,n=500)=>String(str||'').trim().slice(0,n)
 if(op==='note'&&t){
  check(id==='batch'||student.test(id))
  const body=clean(value.body,3000)
  if(body)await q('INSERT OR REPLACE INTO notes(author,target,body,published) VALUES(?,?,?,?)',me,id,body,value.live?1:0).run()
  else await q('DELETE FROM notes WHERE author=? AND target=?',me,id).run()
 }else if(op==='profile'&&s){
  const profile=JSON.parse((await one('SELECT profile FROM people WHERE id=?',me)).profile||'{}')
  for(const k of ['nick','quote','likely','memory','thought'])profile[k]=clean(value[k],750)
  await q('UPDATE people SET profile=? WHERE id=?',JSON.stringify(profile),me).run()
 }else if(op==='message'){
  check(clean(value))
  await q('INSERT INTO feedback(sender,body,sent) VALUES(?,?,?)',me,clean(value,1200),Date.now()).run()
 }else if(op==='wall')return out(await all("SELECT name,signature FROM people WHERE signature<>''"))
 else if(op==='sign'){
  check(value===''||validImage(value))
  await q('UPDATE people SET signature=? WHERE id=?',value,me).run()
 }else{
  check(admin)
  if(op==='inbox')return out(await all('SELECT * FROM feedback ORDER BY sent DESC LIMIT 200'))
  if(op==='access')return out(await all("SELECT p.id,p.expires,p.digest IS NOT NULL AS active,l.verifier IS NOT NULL AS claimed FROM people p LEFT JOIN diary_locks l ON p.id=l.id WHERE p.id<>'admin'"))
  if(op==='pass'){
   check(student.test(id)||teacher.test(id))
   check(value===null||/^[a-f0-9]{64}$/.test(value))
   await db.batch([q('UPDATE people SET digest=?,expires=unixepoch()+31536000 WHERE id=?',value,id),q('DELETE FROM bell_sessions WHERE owner=?',id)])
  }else if(op==='photo'){
   check(Number.isInteger(slot)&&([10,11,12].includes(slot)||slot>=21&&slot<=35))
   if(!value)await q('DELETE FROM config WHERE id=?',slot).run()
   else{
    check(validImage(value.src),'Upload a smaller JPEG.',400)
    if(slot<20)await set(slot,{src:value.src,access:value.public?'public':'members',caption:clean(value.caption,80)})
    else await q('INSERT OR REPLACE INTO config VALUES(?,?)',slot,value.src).run()
   }
  }else if(op==='edit'){
   check([1,2,3].includes(slot))
   const current=await cfg(slot)
   for(const [k,v] of Object.entries(value)){
    check(slot===1?/^(photos|group|album|email)$/.test(k):slot===2?/^(title|intro|tag)$/.test(k):/^(notice|letter|(?:quote|memory|photo|award)[0-8])$/.test(k))
    if(slot===1&&v)check(k==='email'?/^[\w.+-]+@[\w.-]+$/.test(v):/^https:\/\/[^\s]+$/.test(v),'Use an HTTPS link or valid email.',400)
    current[k]=clean(v,k==='letter'?2600:500)
   }
   await set(slot,current)
  }else check(false)
 }
 return out()
 }catch(e){return out({error:e.error||'Could not complete this request. Check the D1 connection.'},e.status||500)}
}}
