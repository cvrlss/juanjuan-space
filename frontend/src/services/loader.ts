import {alg, cc, offline, pathsJSON, portable, integrity, type Edits} from '../stores/content'
import {bookFields, revisionValues, edition} from './editor.js'
import {sourceById} from '../stores/study.js'
import {loadGroup} from './publish'

export const available=new Set<string>()
export const writers:Partial<{
 rich:typeof import('../writer/rich.js').default
 java:typeof import('../writer/java.js').default
}>={}
export const transfers=new Map<string,Promise<void>>()
export let markdown:{render:(body:string)=>string}
const pending=document.createElement('dialog')
pending.id='partLoad'
pending.setAttribute('aria-label','加载学习内容')
document.body.append(pending)
let ticket=0

function hydrate(rows: Edits){
 for(const [key,data] of Object.entries(rows)){
  const item=bookFields.get(key)
  for(const [part,value] of Object.entries(data)){
   if(part==='heading') sourceById[key.slice(1)].heading=value
   else item.fields[part].text=edition[key]?.[part]??value
  }
  item.write(revisionValues(key))
 }
}
export async function jsonPart<T>(key:string):Promise<T>{
 if(offline)return portable[key] as T
 const ctrl=new AbortController(), timeout=setTimeout(()=>ctrl.abort(),key==='search'?60000:25000)
 try{
  const res=await fetch(pathsJSON[key],{signal:ctrl.signal,mode:'same-origin',cache:'force-cache'})
  if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('resource')
  return await res.json()
 }finally{clearTimeout(timeout)}
}
async function loadMarkdown(){
 if(!offline)await new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=pathsJSON.md
  script.integrity=integrity.md
  const timeout=setTimeout(()=>{script.remove();reject(Error('timeout'))},25000)
  script.onload=()=>{clearTimeout(timeout);resolve()}
  script.onerror=()=>{clearTimeout(timeout);script.remove();reject(Error('markdown'))}
  document.head.append(script)
 })
 markdown=(window as any).markdownit({html:false,breaks:true})
}
export function fetchPart(key:string):Promise<void>{
 if(available.has(key))return Promise.resolve()
 const inFlight=transfers.get(key)
 if(inFlight)return inFlight
 const job=(async()=>{
  switch(key){
   case 'rich':{
    const [engine]=await Promise.all([import('../writer/rich.js'),fetchPart('md')])
    writers.rich=engine.default
    break
   }
   case 'java':writers.java=(await import('../writer/java.js')).default;break
   case 'md':await loadMarkdown();break
   case 'course-meta':{
    const {detail,...meta}=await jsonPart<{detail:Record<number,object>;sources:unknown;fig:unknown}>(key)
    Object.assign(cc,meta)
    for(const q of cc.q)Object.assign(q,detail[q.id])
    break
   }
   case 'algo-meta':{
    const {rows,...meta}=await jsonPart<typeof alg>(key)
    Object.assign(alg,meta)
    const details=new Map(rows.map(p=>[p.id,p]))
    for(const p of alg.rows){
     const {title, ...other}=details.get(p.id)!
     Object.assign(p,other)
    }
    break
   }
   default:{
    const [rows]=await Promise.all([jsonPart<Edits>(key), loadGroup(key)])
    hydrate(rows)
   }
  }
  available.add(key)
 })().finally(()=>transfers.delete(key))
 transfers.set(key,job)
 return job
}

document.addEventListener('click',e=>{
 if(!pending.open&&(e.target as Element).closest('[data-act]'))ticket++
},true)
document.addEventListener('keydown',e=>{
 if(!pending.open&&(e.key==='Escape'||(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))ticket++
},true)
function stopPart(){ticket++;pending.close()}
pending.oncancel=e=>{e.preventDefault();stopPart()}

// Navigation has a single owner. A stale transfer may fill the cache, never replace the next view.
export function waitUntil(load:()=>Promise<void>,label:string,resume:()=>void){
 const id=++ticket
 pending.innerHTML='<div role="status"><strong></strong><div class="skeleton"><i></i><i></i><i></i></div><p>正在加载内容…</p></div><div class="row"><button class="outline">取消</button><button class="primary" hidden>重试</button></div>'
 pending.querySelector('strong')!.textContent=label
 const [cancel,retry]=pending.querySelectorAll('button')
 cancel.onclick=stopPart
 retry.onclick=()=>waitUntil(load,label,resume)
 const show=()=>{if(!pending.open)pending.showModal()}
 const timer=setTimeout(()=>{if(id===ticket)show()},180)
 load().then(()=>{
  clearTimeout(timer)
  if(id!==ticket)return
  pending.close()
  resume()
 },()=>{
  clearTimeout(timer)
  if(id!==ticket)return
  pending.querySelector('p')!.textContent='内容加载失败，请检查网络后重试。'
  pending.querySelector('.skeleton')?.remove()
  retry.hidden=false
  show()
 })
 return true
}
export function waitForPart(key:string,label:string,resume:()=>void){
 return !available.has(key)&&waitUntil(()=>fetchPart(key),label,resume)
}
export function editPart(key:string){
 // A question can move between topics without changing its permanent ID.
 if(key[0]==='q')return 'bank-'+sourceById[key.slice(1)].i
 const n=key.slice(1).split('-')[0]
 if('azj'.includes(key[0]))return 'algo-'+n
 if(key[0]==='r')return 'review'
 return ('su'.includes(key[0])?'course-':'bank-')+n
}
