import {fail,parse,reply,ttl} from '../middleware/http.js'
import {hash,random,verifier,matches} from '../services/credentials.js'

export async function logout({owners,auth}){
 if(auth.digest)await owners.revoke(auth.digest)
 return reply({ok:true},200,'')
}

export async function authenticate({req,auth,owners,now,compare=matches},changing){
 const {name,proof,next}=await parse(req,1024)
 if(changing)await auth.requireOwner()
 const isProof=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
 if(typeof name!=='string'||!isProof(proof)||changing&&!isProof(next))fail(400,'format')
 const win=Math.floor(now/600)
 const bucket=await hash('jj:'+win+':'+(req.headers.get('CF-Connecting-IP')||'local'))
 const {hits}=await owners.recordAttempt(bucket,(win+1)*600)
 if(hits>15)fail(429,'rate')
 const owner=await owners.findOwner()
 if(!owner)fail(503,'unavailable')
 // Keep the original login salt compatible after the account rename.
 const loginName=owner.name==='juan-admin'?'admin':owner.name
 const value=await verifier(proof,owner.salt)
 if(!compare(value,owner.verifier)||loginName!==name)fail(401,'credentials')
 if(changing){
  const salt=random()
  if(!await owners.changePassword(owner,loginName,salt,await verifier(next,salt)))fail(409,'conflict')
  return reply({ok:true},200,'')
 }
 const token=random()
 if(!await owners.signIn(owner,loginName,auth.digest,await hash(token),now,now+ttl))fail(401,'credentials')
 return reply({ok:true},200,token)
}
