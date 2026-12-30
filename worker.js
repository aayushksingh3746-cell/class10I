const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}})
const fail=(message='Access denied',code=403)=>reply({message},code)
const student=/^stu_(0[1-9]|[1-3][0-9]|4[0-4])$/
const teacher=/^t_[1-8]$/
async function onRequestPost({request,env}){
 if(!env.DB)return fail('Connect D1 as DB and redeploy.',503)
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return fail()
 try{
 const raw=await request.text()
 if(raw.length>96000)return fail('File too large',413)
 const sql=(q,...params)=>params.length?env.DB.prepare(q).bind(...params):env.DB.prepare(q)
 const get=async id=>JSON.parse((await sql('SELECT links FROM config WHERE id=?',id).first())?.links||'{}')
 const {proof,token,identity_input='',op='read',dest='',msg='',pub=false,details={}}=JSON.parse(raw)
 if(op==='cover')return reply({cover:await get(2)})
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)||typeof msg!=='string'||typeof dest!=='string')return fail()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
 const account=await sql('SELECT id,roll FROM people WHERE digest=? AND expires>unixepoch()',hash).first()
 if(!account||!(identity_input===''||identity_input===account.id||(account.roll!=null&&String(account.roll)===identity_input)))return fail('Check your ID and pass.')
 const me=account.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(!admin&&!t&&!s)return fail()
 const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('')
 if(op==='challenge'){
 await sql('CREATE TABLE IF NOT EXISTS diary_locks(id TEXT PRIMARY KEY,salt TEXT NOT NULL,verifier TEXT,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0)').run()
 await sql('INSERT OR IGNORE INTO diary_locks(id,salt) VALUES(?,?)',me,crypto.randomUUID()).run()
 const lock=await sql('SELECT salt,verifier FROM diary_locks WHERE id=?',me).first()
 return reply({salt:lock.salt,first:!lock.verifier,me})
 }
 if(!/^[0-9a-f]{64}$/.test(proof)||typeof proof!=='string')return fail()
 const verifier=await sha(proof)
 if(op==='claim'){
 const write=await sql('UPDATE diary_locks SET verifier=? WHERE id=? AND verifier IS NULL AND EXISTS(SELECT 1 FROM people WHERE id=? AND digest=?)',verifier,me,me,hash).run()
 if(!write.meta.changes)return fail('Already registered. Sign in again.')
 }
 const lock=await sql('SELECT verifier,tries,blocked FROM diary_locks WHERE id=?',me).first()
 if(!lock?.verifier)return fail()
 if(lock.blocked>Date.now()/1000)return fail('Too many attempts. Wait 10 minutes.',429)
 if(lock.verifier!==verifier){
 await sql('UPDATE diary_locks SET tries=(tries+1)%5,blocked=CASE WHEN tries>=4 THEN unixepoch()+600 ELSE blocked END WHERE id=?',me).run()
 return fail('Incorrect passphrase. Five failures pause access for 10 minutes.')
 }
 if(lock.tries||lock.blocked)await sql('UPDATE diary_locks SET tries=0,blocked=0 WHERE id=?',me).run()
 switch(op){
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
 if(/^photo[0-5]$/.test(k)||/^quote[0-7]$/.test(k)||/^memory[0-7]$/.test(k)||k==='notice'||k==='letter')batch[k]=String(v).trim().slice(0,k==='letter'?2400:500)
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
 const fields={}
 for(const [k,n] of Object.entries({nick:40,quote:200,likely:120,memory:300}))fields[k]=String(details[k]??'').slice(0,n)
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
 if(v.length>1200||(v&&!(k==='email'?/^[\w.+-]+@[\w.-]+$/:/^https:\/\/[^\s]+$/).test(v)))return fail('Use HTTPS links and a valid email.',400)
 links[k]=v|| (k==='email'?'committee@example.com':'')
 }
 await sql('INSERT OR REPLACE INTO config VALUES(1,?)',JSON.stringify(links)).run();break}
 case 'revoke':case 'clear':
 if(!admin||!(student.test(dest)||teacher.test(dest)))return fail()
 await sql(op==='revoke'?'UPDATE people SET digest=NULL WHERE id=?':"UPDATE people SET profile='{}',signature='' WHERE id=?",dest).run();break
 default:return fail()
 }
 const content={...await get(2),...await get(3)}
 const faculty=(await sql("SELECT id,name FROM people WHERE id GLOB 't_*' ORDER BY id").all()).results
 const links=JSON.parse((await sql('SELECT links FROM config WHERE id=1').first())?.links||'{"email":"committee@example.com"}')
 if(admin)return reply({me,content,faculty,links,feedback:(await sql('SELECT rowid AS fid,* FROM feedback ORDER BY sent DESC LIMIT 100').all()).results,accounts:(await sql("SELECT p.id,name,expires,digest IS NOT NULL AND expires>unixepoch() AS active,verifier IS NOT NULL AS claimed FROM people p LEFT JOIN diary_locks l ON l.id=p.id WHERE p.id!='admin' ORDER BY p.id").all()).results})
 const students=(await sql("SELECT id,name,roll,profile FROM people WHERE id GLOB 'stu_*' ORDER BY id").all()).results.map(p=>({...p,profile:JSON.parse(p.profile)}))
 const notes=(await sql("SELECT * FROM notes WHERE author=? OR (published=1 AND target IN ('batch',?))",me,me).all()).results
 const signs=(op==='sign'||op==='wall')?(await sql("SELECT name,signature AS src FROM people WHERE signature<>''").all()).results:undefined
 return reply({me,content,faculty,links,students,notes,signs})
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
    if(path.startsWith('/api/'))return result('Unknown API route or method.',404);
    return env.ASSETS.fetch(request);
  }
};
