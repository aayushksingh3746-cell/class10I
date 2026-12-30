const staff=[
['Teacher 1','English · Class Teacher','The Boss. One coffee, forty-four bacche and a look that could silence the corridor.','Tum sab mere bacche ho.'],
['Teacher 2','English · Class Teacher, 10 H','Official staffroom bestie and the visitor who left us thinking about Bholi.','Why does the narrator call Bholi Sulekha at the end? (recalled in our words)'],
['Teacher 3','Hindi','A masterclass in how to correct an answer without breaking our hearts.','Beta, jo tum keh rahe ho woh galat nahi hai… par sahi bhi nahi hai!'],
['Teacher 4','Mathematics','The most reliable way of predicting attendance was to check the test schedule.','Aaj test hai, isliye bacche nahi aaye.'],
['Teacher 5','Social Science','We could locate rivers on a map. Our bottles belonged below the desk.','Paani neeche rakho.'],
['Teacher 6','Chemistry','A friendly reminder to underline the keywords, followed by enough PYQs to last the holidays.','Kal copy mein kaam ho jaana chahiye.'],
['Teacher 7','Physics','Our favourite unit of time was agli baar. Nobody could convert it into minutes.','Agli baar games leke chalunga.'],
['Teacher 8','Artificial Intelligence','Two favourites from AI class. A Bag of Words and a Confusion Matrix.','Bag of Words · Confusion Matrix'],
['Teacher 9','Marketing','The other half of our elective period. This page is for the voices of Marketing students.','What would you put in a campaign for 10 I?']];
const tributes=[
['A letter to Ma’am','“Seriously, guys?” Usually followed by a look at our answer sheets. Then came “I’m gonna die for sure by reading your answers.” And somewhere between “Get lost” and “Meri jaan”, you understood exactly what each of us needed.','You asked us to make you proud. We hope you’ll always call us your bacche.','Take a coffee break','Meri jaan… I hope you understood.'],
['A question from next door','One day the class teacher of 10 H came in with a question about the last few lines of Bholi. We had read right past the change of name.','Thank you for making us go back and read those lines again.','Why Sulekha?','Her own name marks the moment she speaks up for herself.'],
['The answer outside the syllabus','During CT 1, someone took “kuch bhi likh do” quite literally and started writing “Chandu ke chacha ne…” Sir’s correction was short and perfectly fair.','Thank you for catching our mistakes and letting us laugh at them.','What did Sir say?','Chapter se kuch bhi likh dete!'],
['A question of attendance','On quiz days, the classroom came alive. On test days Sir could count the missing faces before we could open our notebooks. His theory about our study routine? “Bas tum log dal-chawal kha ke so jaate ho.”','One day we’ll show you those study hours without being asked.','Set tomorrow’s homework','Study hour bhar ke lana kal.'],
['Glimpses of Geography','“Main Geography ki teacher hoon, meri hi class mein Geography ka map nahi kar paa rahe ho?” Give us a blank page today and we could still draw the way to our classroom.','For all the maps, and every correction along the way.','Open a water bottle','Paani neeche rakho. Mind map draw karo copy mein.'],
['The making of a revision plan','Just when we thought we had reached the last question, another set of previous years’ papers arrived.','We’ll remember to underline the keywords, Sir.','One more PYQ','Explain in two marks why there is no such thing as a last PYQ. Underline the keywords.'],
['The proposal for a games period','We asked for games. Sir asked us to take out our copies for numerical practice. And then there was that one day we played Werewolf with him.','Thank you for giving us a Physics period we’ll still talk about years from now.','Request games','Agli baar games leke chalunga. Ab copy nikalo aur likho.'],
['The confusion was mutual','True positive, true negative, false positive, false negative. Four boxes, and somehow a pretty good description of our exam preparation.','Thank you for the humour you brought into the AI classroom.','Predicted a free period. Got a test.','False positive. Unfortunately.'],
['A pitch for our classroom','A small challenge for the Marketing group. If you had just seven words to tell the next batch about our section, what would you write? Add your line to Our Thoughts.','Thank you for giving the Marketing students a voice in 10 I.','Read our pitch','Last corner. Second floor. Best year ever.']
];
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}})
const fail=(message='Access denied',code=403)=>reply({message},code)
const student=/^stu_(0[1-9]|[1-3][0-9]|4[0-4])$/
const teacher=/^t_[1-9]$/
async function onRequestPost({request,env}){
 if(!env.DB)return fail('Connect D1 as DB and redeploy.',503)
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return fail()
 try{
 if(Number(request.headers.get('content-length'))>430000)return fail('File too large',413)
 const raw=await request.text()
 if(raw.length>420000)return fail('File too large',413)
 const sql=(q,...params)=>params.length?env.DB.prepare(q).bind(...params):env.DB.prepare(q)
 const get=async id=>JSON.parse((await sql('SELECT links FROM config WHERE id=?',id).first())?.links||'{}')
 let payload
 try{payload=JSON.parse(raw)}catch{return fail('Invalid request',400)}
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return fail('Invalid request',400)
 const {proof,token,identity_input='',op='read',dest='',msg='',pub=false,details={}}=payload
 if(!details||typeof details!=='object'||Array.isArray(details))return fail('Invalid form data',400)
 const slides=async signed=>{
 const rows=(await sql("SELECT id,links FROM config WHERE id IN (10,11,12)"+(signed?'':" AND json_extract(links,'$.access')='public'")).all()).results;
 const result={};
 for(const row of rows){const v=JSON.parse(row.links);if(signed||v.access==='public')result[row.id-10]=v}
 return result
 }
 if(op==='publicScenes')return reply({slides:await slides(false)})
 if(op==='cover')return reply({cover:await get(2)})
 const sid=typeof token==='string'&&/^session:[a-f0-9]{32}$/.test(token)?token.slice(8):'';
 const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('')
 let account,cookie='',sessionKey='';
 const respond=body=>{const r=reply(sessionKey?{...body,sessionKey}:body);if(cookie)r.headers.set('Set-Cookie',cookie);return r};
 const cookieFor=(id,value,ttl)=>'__Host-aps'+id+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl;
 if(typeof msg!=='string'||typeof dest!=='string')return fail()
 if(sid){
 if(['claim','challenge'].includes(op))return fail()
 const secret=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('__Host-aps'+sid+'='))?.split('=')[1]
 if(!secret)return fail('Sign in again.',401)
 const digest=await sha(secret);
 if(op==='logout'){
 await sql('DELETE FROM book_sessions WHERE sid=? AND digest=?',sid,digest).run()
 cookie=cookieFor(sid,'',0);return respond({ok:true})
 }
 account=await sql('SELECT p.id,p.roll FROM book_sessions s JOIN people p ON p.id=s.owner AND p.digest=s.pass WHERE s.sid=? AND s.digest=? AND s.until_at>unixepoch() AND p.expires>unixepoch()',sid,digest).first()
 if(!account)return fail('Session expired. Please sign in again.',401)
 await sql('UPDATE book_sessions SET until_at=unixepoch()+900 WHERE sid=? AND until_at<unixepoch()+840',sid).run()
 if(op==='keep')return reply({ok:true})
 }else{

 const user=typeof token==='string'&&token.startsWith('user:')?token.slice(5):'';
 if(user&&(!student.test(user)&&!teacher.test(user)&&user!=='admin'||op==='claim'))return fail()
 if(typeof token!=='string'||(!user&&!/^[A-Za-z0-9_-]{43}$/.test(token))||typeof msg!=='string'||typeof dest!=='string')return fail()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
 account=user?await sql('SELECT id,roll,digest FROM people WHERE id=? AND digest IS NOT NULL AND expires>unixepoch()',user).first():await sql('SELECT id,roll,digest FROM people WHERE digest=? AND expires>unixepoch()',hash).first()
 if(!account||!(identity_input===''||identity_input===account.id||(account.roll!=null&&String(account.roll)===identity_input)))return fail('Check your username and password or request an active pass.')
 const me=account.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(!admin&&!t&&!s)return fail()

 if(op==='challenge'){
 await sql('CREATE TABLE IF NOT EXISTS diary_locks(id TEXT PRIMARY KEY,salt TEXT NOT NULL,verifier TEXT,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0)').run()
 await sql('INSERT OR IGNORE INTO diary_locks(id,salt) VALUES(?,?)',me,crypto.randomUUID()).run()
 const lock=await sql('SELECT salt,verifier FROM diary_locks WHERE id=?',me).first()
 return reply({salt:lock.salt,first:!lock.verifier,me})
 }
 if(typeof proof!=='string'||!/^[0-9a-f]{64}$/.test(proof))return fail()
 const verifier=await sha(proof)
 if(op==='claim'){
 if(user)return fail()
 const write=await sql('UPDATE diary_locks SET verifier=? WHERE id=? AND verifier IS NULL AND EXISTS(SELECT 1 FROM people WHERE id=? AND digest=?)',verifier,me,me,hash).run()
 if(!write.meta.changes)return fail('Already registered. Sign in again.')
 }
 const lock=await sql('SELECT verifier,tries,blocked FROM diary_locks WHERE id=?',me).first()
 if(!lock?.verifier)return fail()
 if(lock.blocked>Date.now()/1000)return fail('Too many attempts. Wait 10 minutes.',429)
 if(lock.verifier!==verifier){
 await sql('UPDATE diary_locks SET tries=(tries+1)%5,blocked=CASE WHEN tries>=4 THEN unixepoch()+600 ELSE blocked END WHERE id=?',me).run()
 return fail('Incorrect password. Five failures pause access for 10 minutes.')
 }
 if(lock.tries||lock.blocked)await sql('UPDATE diary_locks SET tries=0,blocked=0 WHERE id=?',me).run()
 if(payload.startSession===true&&(op==='claim'||op==='read')){
 const id=crypto.randomUUID().replaceAll('-',''),secret=crypto.randomUUID()+crypto.randomUUID()
 await sql('CREATE TABLE IF NOT EXISTS book_sessions(sid TEXT PRIMARY KEY,owner TEXT NOT NULL,pass TEXT NOT NULL,digest TEXT NOT NULL,until_at INTEGER NOT NULL)').run()
 await sql('DELETE FROM book_sessions WHERE until_at<=unixepoch()').run()
 await sql('INSERT INTO book_sessions VALUES(?,?,?,?,unixepoch()+900)',id,me,account.digest,await sha(secret)).run()
 cookie=cookieFor(id,secret,28800);sessionKey='session:'+id
 }
 }
 const me=account.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(!admin&&!t&&!s)return fail()

 if(admin&&['read','claim'].includes(op))await sql("INSERT OR IGNORE INTO people(id,name) VALUES ('t_9','Alka Srivastava')").run()
 const photoID=id=>teacher.test(id)?20+Number(id.slice(2)):100+Number(id.slice(4))
 switch(op){
 case 'album':{
 const rows=(await sql('SELECT id,links FROM config WHERE id BETWEEN 30 AND 35').all()).results
 return reply({photos:Object.fromEntries(rows.map(r=>[r.id-30,r.links]))})
 }
 case 'setAlbum':{
 const {slot,consent,remove}=details
 if(!admin||!Number.isInteger(slot)||slot<0||slot>5)return fail()
 if(remove===true)await sql('DELETE FROM config WHERE id=?',30+slot).run()
 else{
 if(consent!==true||msg.length>400000||msg.length<100||!msg.startsWith('data:image/jpeg;base64,/9j/')||/[^a-zA-Z0-9+/=]/.test(msg.slice(23)))return fail('Check the image and sharing permission.',400)
 await sql('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',30+slot,msg).run()
 }
 return reply({ok:true})
 }

 case 'portraits':{
 if(!['teachers','students'].includes(dest))return fail()
 const start=dest==='teachers'?20:100
 const rows=(await sql('SELECT id,links FROM config WHERE id BETWEEN ? AND ?',start+1,start+(start===20?9:44)).all()).results
 return reply({pictures:Object.fromEntries(rows.map(row=>[start===20?'t_'+(row.id-start):'stu_'+String(row.id-start).padStart(2,'0'),row.links]))})
 }
 case 'portrait':{
 if(!(admin&&(teacher.test(dest)||student.test(dest))||s&&dest===me))return fail()
 if(details.remove===true)await sql('DELETE FROM config WHERE id=?',photoID(dest)).run()
 else{
 if(details.consent!==true||msg.length>180000||msg.length<100||!msg.startsWith('data:image/jpeg;base64,/9j/')||/[^a-zA-Z0-9+/=]/.test(msg.slice(23)))return fail('Check your photo and permission.',400)
 await sql('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',photoID(dest),msg).run()
 }
 return reply({ok:true})
 }
 case 'elective':{
 if(!admin||!student.test(dest)||!['','AI','Marketing'].includes(msg))return fail()
 await sql("UPDATE people SET profile=json_set(COALESCE(profile,'{}'),'$.elective',?) WHERE id=?",msg,dest).run()
 break}

 case 'memberScenes':return reply({slides:await slides(true)})
 case 'setScene':{
 if(!admin)return fail()
 const {slot,access,caption,x,y,consent}=details
 if(![0,1,2].includes(slot))return fail()
 if(access==='reset'){
 await sql('DELETE FROM config WHERE id=?',10+slot).run()
 }else{
 if(!['public','members'].includes(access)||consent!==true||typeof caption!=='string'||!caption.trim()||caption.length>70||![x,y].every(n=>Number.isInteger(n)&&n>=0&&n<=100))return fail('Check photo settings.',400)
 if(msg.length>410000||msg.length<100||!msg.startsWith('data:image/jpeg;base64,/9j/')||/[^a-zA-Z0-9+/=]/.test(msg.slice(23)))return fail('Use a smaller JPEG photo.',400)
 await sql('INSERT OR REPLACE INTO config(id,links) VALUES(?,?)',10+slot,JSON.stringify({src:msg,access,caption,x,y})).run()
 }
 return reply({slides:await slides(true)})
 }

 case 'claim':break
 case 'issue':{
 if(!admin||!(student.test(dest)||teacher.test(dest))||!/^[a-f0-9]{64}$/.test(msg)||![7,30,90,365].includes(details.days))return fail()
 const result=await sql('UPDATE people SET digest=?,expires=unixepoch()+? WHERE id=?',msg,details.days*86400,dest).run()
 if(!result.meta.changes)return fail('Missing account.')
 break}
 case 'publish':{
 if(!admin)return fail()
 const visible={},batch={}
 for(const [k,n] of Object.entries({headline:60,intro:260,caption:60,tag:48}))visible[k]=String(details[k]??'').trim().slice(0,n)
 for(const [k,v] of Object.entries(details)){
 if(/^photo[0-5]$/.test(k)||/^quote[0-8]$/.test(k)||/^memory[0-8]$/.test(k)||/^story[0-8]$/.test(k)||k==='notice'||k==='letter')batch[k]=String(v).trim().slice(0,k==='letter'?2400:500)
 }
 await sql('INSERT OR REPLACE INTO config(id,links) VALUES(2,?),(3,?)',JSON.stringify(visible),JSON.stringify(batch)).run()
 break}
 case 'eraseFeedback':
 if(!admin||!Number.isSafeInteger(details.id))return fail()
 await sql('DELETE FROM feedback WHERE rowid=?',details.id).run();break
 case 'eraseNote':
 if(!t||!(dest==='batch'||student.test(dest)))return fail()
 await sql('DELETE FROM notes WHERE author=? AND target=?',me,dest).run();break

 case 'wall':case 'read':break
 case 'profile':{
 if(!s)return fail()
 const old=JSON.parse((await sql('SELECT profile FROM people WHERE id=?',me).first()).profile||'{}');const fields={elective:old.elective||''}
 for(const [k,n] of Object.entries({nick:40,quote:200,likely:120,memory:300,thought:750}))fields[k]=String(details[k]??'').slice(0,n)
 await sql('UPDATE people SET profile=? WHERE id=?',JSON.stringify(fields),me).run();break}
 case 'note':
 if(!t||!(dest==='batch'||student.test(dest))||!msg.trim()||msg.length>3000||typeof pub!=='boolean')return fail()
 await sql('INSERT OR REPLACE INTO notes VALUES(?,?,?,?)',me,dest,msg,Number(pub)).run();break
 case 'sign':
 if(admin||msg.length>90000||(msg&&!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(msg)))return fail()
 await sql('UPDATE people SET signature=? WHERE id=?',msg,me).run();break
 case 'feedback':
 if(admin||!msg.trim()||msg.length>1200)return fail()
 if(!(await sql('INSERT INTO feedback SELECT ?,?,unixepoch() WHERE NOT EXISTS(SELECT 1 FROM feedback WHERE sender=? AND sent>unixepoch()-30)',me,msg,me).run()).meta.changes)return fail('Wait 30 seconds',429)
 break
 case 'links':{
 if(!admin)return fail()
 const links={}
 for(const k of ['photos','group','album','email']){
 const v=String(details[k]||'').trim()
 if(v&&k!=='email'){
 let u;try{u=new URL(v)}catch{return fail('Enter a complete HTTPS address.',400)}
 if(u.protocol!=='https:'||u.username||u.password||!u.hostname)return fail('Enter a valid HTTPS address.',400)
 }
 if(v.length>1200||(v&&!(k==='email'?/^[\w.+-]+@[\w.-]+$/:/^https:\/\/[^\s]+$/).test(v)))return fail('Use HTTPS links and a valid email.',400)
 links[k]=v|| (k==='email'?'committee@example.com':'')
 }
 await sql('INSERT OR REPLACE INTO config VALUES(1,?)',JSON.stringify(links)).run();break}
 case 'revoke':case 'clear':
 if(!admin||!(student.test(dest)||teacher.test(dest)))return fail()
 if(op==='clear'&&teacher.test(dest))return fail('Use Teacher photos to remove a portrait.',400)
 if(op==='clear')await sql('DELETE FROM config WHERE id=?',photoID(dest)).run();await sql(op==='revoke'?'UPDATE people SET digest=NULL WHERE id=?':"UPDATE people SET profile='{}',signature='' WHERE id=?",dest).run();break
 default:return fail()
 }
 const content={...await get(2),...await get(3)}
 const faculty=(await sql("SELECT id,name FROM people WHERE id GLOB 't_*' ORDER BY id").all()).results
 const links=JSON.parse((await sql('SELECT links FROM config WHERE id=1').first())?.links||'{"email":"committee@example.com"}')
 if(admin)return respond({me,students:(await sql("SELECT id,name,roll,profile FROM people WHERE id GLOB 'stu_*' ORDER BY id").all()).results.map(p=>({...p,profile:JSON.parse(p.profile||'{}')})),notes:(await sql("SELECT * FROM notes WHERE target='batch' AND published=1").all()).results,signs:op==='wall'?(await sql("SELECT name,signature AS src FROM people WHERE signature<>''").all()).results:undefined,content,faculty,lessons:{staff,tributes},links,feedback:(await sql('SELECT rowid AS fid,* FROM feedback ORDER BY sent DESC LIMIT 100').all()).results,accounts:(await sql("SELECT p.id,name,json_extract(profile,'$.elective') AS elective,expires,digest IS NOT NULL AND expires>unixepoch() AS active,verifier IS NOT NULL AS claimed FROM people p LEFT JOIN diary_locks l ON l.id=p.id WHERE p.id!='admin' ORDER BY p.id").all()).results})
 const students=(await sql("SELECT id,name,roll,profile FROM people WHERE id GLOB 'stu_*' ORDER BY id").all()).results.map(p=>({...p,profile:JSON.parse(p.profile||'{}')}))
 const notes=(await sql("SELECT * FROM notes WHERE author=? OR (published=1 AND target IN ('batch',?))",me,me).all()).results
 const signs=(op==='sign'||op==='wall')?(await sql("SELECT name,signature AS src FROM people WHERE signature<>''").all()).results:undefined
 return respond({me,content,faculty,lessons:{staff,tributes},links,students,notes,signs})
 }catch{return fail('Check D1 setup and try again.',500)}
}


function result(message, status=200) {
  return Response.json({message}, {status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
export default {
  async fetch(request,env,ctx) {
    const path=new URL(request.url).pathname;
    if(path==='/api/book' && request.method==='POST'){
      try {return await onRequestPost({request,env,ctx});}
      catch {return result('Login service unavailable. Check Worker logs.',503);}
    }
    if(path==='/api/health' && request.method==='GET'){
      if(!env.DB)return result('Missing D1 binding DB',503);
      try {
        const row=await env.DB.prepare("SELECT 1 AS ok FROM people WHERE id='admin' AND digest IS NOT NULL AND expires>unixepoch() AND (SELECT count(*) FROM sqlite_master WHERE type='table' AND name IN ('config','feedback','notes'))=3").first();
        return row?.ok ? result('Ready') : result('Check the selected D1 database, schema and admin setup.',503);
      } catch {return result('Check D1 binding and schema.',503);}
    }
    if(path==='/api/book')return result('POST required.',405);
    if(path.startsWith('/api/'))return result('Unknown API route or method.',404);
    return env.ASSETS.fetch(request);
  }
};
