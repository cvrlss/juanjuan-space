// All endpoints use the same response, body size and origin checks.
export const ttl = 14 * 86400
const cookie = '__Host-juan'
export function checkOrigin(req,url) {
 if(req.headers.get('X-Juan')!=='1'||(req.headers.get('Sec-Fetch-Site')||'same-origin')!=='same-origin'||
    (req.method!=='GET'&&req.headers.get('Origin')!==url.origin))fail(403,'origin')
}
export const fail = (status,error) => { throw Object.assign(new Error(error),{status}) };
export function reply(data,status=200,session){
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
 if(session!==undefined)headers['Set-Cookie']=cookie+'='+session+'; Path=/; Max-Age='+(session?ttl:0)+'; Secure; HttpOnly; SameSite=Lax';
 return new Response(JSON.stringify(data),{status,headers})
}
export async function parse(req,maximum){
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
