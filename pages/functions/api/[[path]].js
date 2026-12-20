import groups from '../../groups.json';
import catalog from '../../catalog.json';
const enc = new TextEncoder();
const ttl = 14 * 86400;
const cookie = '__Host-juan';
const limit = 1500000;
const hex = bytes => Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async value => hex(await crypto.subtle.digest('SHA-256',enc.encode(value)));
const fail = (status,error) => { throw Object.assign(new Error(error),{status}) };
function reply(data,status=200,session){
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
 if(session!==undefined)headers['Set-Cookie']=cookie+'='+session+'; Path=/; Max-Age='+(session?ttl:0)+'; Secure; HttpOnly; SameSite=Lax';
 return new Response(JSON.stringify(data),{status,headers})
}
async function parse(req,maximum){
 if(!req.headers.get('content-type')?.startsWith('application/json'))fail(415,'format');
 if(+req.headers.get('content-length')>maximum)fail(413,'size');
 const reader=req.body?.getReader();
 if(!reader)fail(400,'format');
 let total=0,text='';
 const decoder=new TextDecoder();
 while(true){
  const {value,done}=await reader.read();
  if(done)break;
  total+=value.length;
  if(total>maximum){await reader.cancel();fail(413,'size')}
  text+=decoder.decode(value,{stream:true})
 }
 let obj;
 try{obj=JSON.parse(text+decoder.decode())}catch{fail(400,'format')}
 if(!obj||typeof obj!=='object'||Array.isArray(obj))fail(400,'format');
 return obj
}
async function verifier(proof,salt){
 // The login form applies PBKDF2-SHA256 with 600000 iterations before
 // transmission. Bind that secret again to an independent, random server salt.
 const key=await crypto.subtle.importKey('raw',enc.encode(proof),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:12000,hash:'SHA-256'},key,256))
}
function edits(rows){
 return rows.results.map(({id,rev,fields})=>[id,rev,JSON.parse(fields)])
}
async function route({request:req,env}){
 const url=new URL(req.url),path=url.pathname.slice(5),method=req.method,db=env.DB;
 const now=Math.floor(Date.now()/1000);
 if(!db)return reply({error:'unavailable'},503);
 if(req.headers.get('X-Juan')!=='1'||(req.headers.get('Sec-Fetch-Site')||'same-origin')!=='same-origin'||
    (method!=='GET'&&req.headers.get('Origin')!==url.origin))fail(403,'origin');
 const sql=(q,...args)=>db.prepare(q).bind(...args);
 const raw=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-juan=([a-f0-9]{64})(?:;|$)/)?.[1];
 const digest=raw?await hash(raw):'';
 const valid=async()=>!!(digest&&await sql('SELECT 1 FROM site_sessions WHERE digest=? AND expires>?',digest,now).first());
 if(path==='library' && method==='GET'){
  const part=url.searchParams.get('part');
  const mode=url.searchParams.get('view');
  if(mode==='index'){
   // Browsing the homepage needs the version map and changed titles only.
   const [owner,rows]=await Promise.all([valid(),sql(
    "SELECT id,rev,json_extract(fields,'$.title') AS title FROM site_edits"
   ).all()]);
   return reply({owner,items:rows.results.map(({id,rev,title})=>[id,rev,title])})
  }
  if(part!==null){
   const keys=Object.keys(groups).filter(id=>groups[id]===part);
   if(!keys.length)fail(404,'route');
   const rows=await sql('SELECT id,rev,fields FROM site_edits WHERE id IN (SELECT value FROM json_each(?))',JSON.stringify(keys)).all();
   return reply({items:edits(rows)})
  }
  // Full snapshot only for export, explicit full-text search and older clients.
  const [owner,rows]=await Promise.all([valid(),sql('SELECT id,rev,fields FROM site_edits').all()]);
  return reply({owner,items:edits(rows)})
 }
 if(path==='history'&&method==='GET'){
  if(!await valid())fail(401,'session');
  const key=url.searchParams.get('key');
  if(!key||!Object.hasOwn(catalog,key))fail(400,'format');
  if(url.searchParams.has('rev')){
   const rev=Number(url.searchParams.get('rev'));
   if(!Number.isSafeInteger(rev)||rev<1)fail(400,'format');
   const row=await sql('SELECT fields FROM site_history WHERE id=? AND rev=?',key,rev).first();
   if(!row)fail(404,'missing');
   return reply({rev,fields:JSON.parse(row.fields)})
  }
  const before=Number(url.searchParams.get('before')??Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<1)fail(400,'format');
  const rows=await sql('SELECT rev,updated FROM site_history WHERE id=? AND rev<? ORDER BY rev DESC LIMIT 21',key,before).all();
  return reply({items:rows.results.slice(0,20),more:rows.results.length>20})
 }
 if(method==='POST'&&path==='logout'){
  if(digest)await sql('DELETE FROM site_sessions WHERE digest=?',digest).run();
  return reply({ok:true},200,'')
 }
 if(method==='POST'&&(path==='login'||path==='password')){
  const {name,proof,next}=await parse(req,1024);
  const changing=path==='password';
  if(changing&&!await valid())fail(401,'session');
  const isProof=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
  if(typeof name!=='string'||!isProof(proof)||changing&&!isProof(next))fail(400,'format');
  const win=Math.floor(now/600);
  const bucket=await hash('jj:'+win+':'+(req.headers.get('CF-Connecting-IP')||'local'));
  const {hits}=await sql('INSERT INTO site_throttle(bucket,hits,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,(win+1)*600).first();
  if(hits>15)fail(429,'rate');
  const owner=await sql('SELECT name,salt,verifier FROM site_owner WHERE id=1').first();
  if(!owner)fail(503,'unavailable');
  // The single existing owner can sign in only under the new name. Persist the
  // rename in the next authenticated transaction without modifying the password.
  const loginName=owner.name==='juan-admin'?'admin':owner.name;
  const value=await verifier(proof,owner.salt);
  if(!crypto.subtle.timingSafeEqual(enc.encode(value),enc.encode(owner.verifier))||loginName!==name)fail(401,'credentials');
  if(changing){
   const salt=random();
   const result=await db.batch([
    sql('UPDATE site_owner SET name=?,salt=?,verifier=? WHERE id=1 AND salt=?',loginName,salt,await verifier(next,salt),owner.salt),
    sql('DELETE FROM site_sessions WHERE EXISTS(SELECT 1 FROM site_owner WHERE salt=?)',salt)
   ]);
   if(!result[0].meta.changes)fail(409,'conflict');
   return reply({ok:true},200,'')
  }
  const session=random();
  const result=await db.batch([
   ...(owner.name!==loginName?[sql('UPDATE site_owner SET name=? WHERE id=1 AND name=? AND salt=?',loginName,owner.name,owner.salt)]:[]),
   sql('DELETE FROM site_sessions WHERE digest=? OR expires<=?',digest,now),
   sql('DELETE FROM site_throttle WHERE expires<=?',now),
   sql('INSERT INTO site_sessions(digest,expires) SELECT ?,? WHERE EXISTS(SELECT 1 FROM site_owner WHERE salt=? AND name=?)',await hash(session),now+ttl,owner.salt,loginName)
  ]);
  if(!result.at(-1).meta.changes)fail(401,'credentials');
  return reply({ok:true},200,session)
 }
 if(path!=='edit'||method!=='PUT')fail(404,'route');
 if(!await valid())fail(401,'session');
 const {key,version,fields}=await parse(req,limit);
 if(typeof key!=='string'||!Object.hasOwn(catalog,key)||!Number.isSafeInteger(version)||version<0||
    !fields||typeof fields!=='object'||Array.isArray(fields))fail(400,'format');
 for(const [part,text] of Object.entries(fields)){
  if(!Object.hasOwn(catalog[key],part)||typeof text!=='string'||text.length>catalog[key][part]||
    (part==='title'&&(!text.trim()||/[\r\n]/.test(text)))||(!text.trim()&&!/^[ds]/.test(key)))fail(400,'format');
 }
 const guard='EXISTS(SELECT 1 FROM site_sessions WHERE digest=? AND expires>?)';
 const payload=JSON.stringify(fields);
 const result=version===0
  ?await sql('INSERT OR IGNORE INTO site_edits(id,rev,fields,updated) SELECT ?,1,?,? WHERE '+guard+' RETURNING rev',key,payload,now,digest,now).first()
  :await sql('UPDATE site_edits SET fields=?,updated=?,rev=rev+1 WHERE id=? AND rev=? AND '+guard+' RETURNING rev',payload,now,key,version,digest,now).first();
 if(!result)fail(409,'conflict');
 return reply({rev:result.rev})
}
export async function onRequest(context){
 try{return await route(context)}
 catch(err){return err.status&&err.status<500?reply({error:err.message},err.status):reply({error:'unavailable'},503)}
}