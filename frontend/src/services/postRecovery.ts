import {newId} from '../stores/workspace'
import type {Content,Kind} from './posts'

// One replaceable local copy per unfinished composer. Different tabs must not
// overwrite each other. These records never enter learning sync, search or exports.
const prefix='jj.admin.composer.v1.'
export type Copy={slot:string;kind:Kind;id:number;rev:number;at:number;content:Content}
function slots(){
 try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix))}
 catch{return []}
}
export const hasCopies=()=>slots().length>0
export function clearCopies(){
 for(const k of slots())localStorage.removeItem(k)
}
export function listCopies(kind:Kind){
 const copies:Copy[]=[]
 for(const slot of slots()){
  try{
   const c:Copy=JSON.parse(localStorage.getItem(slot)!)
   if(c.kind!==kind||!Number.isSafeInteger(c.id)||c.id<0||!Number.isSafeInteger(c.rev)||
      typeof c.content?.title!=='string'||typeof c.content.body!=='string'||!Number.isFinite(c.at))continue
   copies.push({...c,slot})
  }catch{/* A malformed entry should not prevent recovering the others. */}
 }
 return copies.sort((a,b)=>b.at-a.at)
}
export function forgetCopy(copy:Copy){
 if(!copy.slot.startsWith(prefix))return
 const raw=localStorage.getItem(copy.slot)
 if(raw&&JSON.parse(raw).at===copy.at)localStorage.removeItem(copy.slot)
}
export function saveCopy(previous:Copy|undefined,kind:Kind,id:number,rev:number,content:Content){
 let slot=previous?.slot
 if(previous&&slot){
  const raw=localStorage.getItem(slot)
  if(!raw||JSON.parse(raw).at!==previous.at)slot=undefined
 }
 slot??=prefix+newId()
 const at=Math.max(Date.now(),(previous?.at??0)+1)
 const item={slot,kind,id,rev,at,content}
 localStorage.setItem(slot,JSON.stringify(item))
 return item
}
