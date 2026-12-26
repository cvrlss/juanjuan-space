import {sourceById} from '../stores/study.js'

export const available=new Set<string>()
const pending=document.createElement('dialog')
pending.id='partLoad'
pending.setAttribute('aria-label','加载学习内容')
document.body.append(pending)
let ticket=0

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

export function editPart(key:string){
 // A question can move between topics without changing its permanent ID.
 if(key[0]==='q')return 'bank-'+sourceById[key.slice(1)].i
 const n=key.slice(1).split('-')[0]
 if('azj'.includes(key[0]))return 'algo-'+n
 if(key[0]==='r')return 'review'
 return ('su'.includes(key[0])?'course-':'bank-')+n
}
