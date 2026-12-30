const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}})
const fail=(message='Access denied',code=403)=>reply({message},code)
const student=/^stu_(0[1-9]|[1-3][0-9]|4[0-4])$/
const teacher=/^t_[1-8]$/
export async function onRequestPost({request,env}){
 if(!env.DB)return fail('Connect D1 as DB and redeploy.',503)
 if(request.headers.get('Origin')!==new URL(request.url).origin||!request.headers.get('content-type')?.startsWith('application/json'))return fail()
 try{
 const raw=await request.text()
 if(raw.length>96000)return fail('File too large',413)
 const {token,identity_input='',op='read',dest='',msg='',pub=false,details={}}=JSON.parse(raw)
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)||typeof msg!=='string'||typeof dest!=='string')return fail()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
 const sql=(q,...params)=>params.length?env.DB.prepare(q).bind(...params):env.DB.prepare(q)
 const account=await sql('SELECT id,roll FROM people WHERE digest=? AND expires>unixepoch()',hash).first()
 if(!account||!(identity_input===''||identity_input===account.id||(account.roll!=null&&String(account.roll)===identity_input)))return fail('Check your ID and pass.')
 const me=account.id,admin=me==='admin',t=teacher.test(me),s=student.test(me)
 if(!admin&&!t&&!s)return fail()
 switch(op){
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
 const links=JSON.parse((await sql('SELECT links FROM config WHERE id=1').first())?.links||'{"email":"committee@example.com"}')
 if(admin)return reply({me,links,feedback:(await sql('SELECT * FROM feedback ORDER BY sent DESC LIMIT 100').all()).results,accounts:(await sql("SELECT id,name,digest IS NOT NULL AND expires>unixepoch() AS active FROM people WHERE id!='admin' ORDER BY id").all()).results})
 const students=(await sql("SELECT id,name,roll,profile FROM people WHERE id GLOB 'stu_*' ORDER BY id").all()).results.map(p=>({...p,profile:JSON.parse(p.profile)}))
 const notes=(await sql("SELECT * FROM notes WHERE author=? OR (published=1 AND target IN ('batch',?))",me,me).all()).results
 const signs=(op==='sign'||op==='wall')?(await sql("SELECT name,signature AS src FROM people WHERE signature<>''").all()).results:undefined
 return reply({me,links,students,notes,signs})
 }catch{return fail('Check D1 setup and try again.',500)}
}
