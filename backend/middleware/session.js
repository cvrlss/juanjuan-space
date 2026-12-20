import {hash} from '../services/credentials.js'
import {fail} from './http.js'

export async function session(req,owners,now){
 const raw=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-juan=([a-f0-9]{64})(?:;|$)/)?.[1]
 const digest=raw?await hash(raw):''
 const valid=async()=>Boolean(digest&&await owners.findSession(digest,now))
 async function requireOwner(){
  if(!await valid())fail(401,'session')
 }
 return {digest,valid,requireOwner}
}
