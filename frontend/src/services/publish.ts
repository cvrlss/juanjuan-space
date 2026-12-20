import {offline, type Edits, type FieldMap} from '../stores/content'
import {accountLine} from '../features/account.js'
import {siteRequest} from '../api/client'
import {shallowReactive} from 'vue'
import {applyEdits,verifyEdits,bookFields,refreshRevision} from './editor.js'
import {home} from '../features/space.js'
import {hub, commit} from '../stores/workspace.js'
import {toast, modal} from '../utils/dom.js'
import {go} from '../router/actions.js'
import {algoRecord} from '../stores/algorithm.js'
import {nav} from '../router/navigation'
import {editPart,available,fetchPart,waitUntil} from './loader'
import {feature} from '../router/feature'

type Rows=[string,number,FieldMap][]
type Index={owner:boolean;items:[string,number,string|null][]}
type Site={owner:boolean;failed:boolean;published:Edits;versions:Record<string,number>;publish:typeof saveRevision}
export const site:Site={owner:false,failed:false,published:{},versions:shallowReactive<Record<string,number>>({}),publish:saveRevision}
const loaded=new Set<string>()
const active=new Map<string,Promise<void>>()
let startup:Promise<void>|undefined
const cacheKey=(key:string)=>'jj.public.v1.'+key
function store(key:string,rev:number,fields:FieldMap){
 if(!bookFields.has(key)||site.versions[key]>rev)return
 verifyEdits({[key]:fields},true)
 site.published[key]=fields
 site.versions[key]=rev
 loaded.add(key)
 applyEdits(hub.edits,[key])
 try{sessionStorage.setItem(cacheKey(key),JSON.stringify([rev,fields]))}catch{/* optional cache */}
}
function cached(key:string){
 if(loaded.has(key))return true
 try{
  const [rev,fields]=JSON.parse(sessionStorage.getItem(cacheKey(key))||'[]')
  if(rev===site.versions[key]){store(key,rev,fields);return true}
 }catch{/* invalid cache entries are fetched again */}
 return false
}
function refresh(key:string){
 if(modal.open)return
 const group=editPart(key)
 if(!available.has(group))return
 if((nav.page==='doc'&&group==='bank-'+nav.idx)||
    (nav.page==='chapter'&&group==='course-'+nav.ccIndex)||
    (nav.page==='algoTask'&&group==='algo-'+feature.algo?.algoCurrent)){
  refreshRevision(key)
 }
}
async function fetchUpdates(group:string){
 const keys=Object.keys(site.versions).filter(k=>group==='all'||editPart(k)===group)
 const fresh=keys.filter(k=>!loaded.has(k))
 const missing=fresh.filter(k=>!cached(k))
 if(missing.length){
  const {items}:{items:Rows}=await siteRequest(group==='all'?'library':'library?part='+encodeURIComponent(group))
  for(const [k,rev,fields] of items)store(k,rev,fields)
  if(missing.some(k=>!loaded.has(k)))throw Error('Incomplete update')
 }
 for(const key of fresh)refresh(key)
}
function updates(group:string){
 const running=active.get(group)
 if(running)return running
 const job=fetchUpdates(group).finally(()=>active.delete(group))
 active.set(group,job)
 return job
}
async function loadIndex(){
 const {owner,items}:Index=await siteRequest('library?view=index')
 site.owner=owner
 site.failed=false
 document.documentElement.classList.toggle('canEdit',owner)
 const titles:string[]=[]
 for(const [key,rev,title] of items){
  if(!bookFields.has(key)||loaded.has(key))continue
  site.versions[key]=rev
  if(title!=null){
   verifyEdits({[key]:{title}},true)
   site.published[key]={title}
   applyEdits(hub.edits,[key])
   titles.push(key)
  }
 }
 if(owner)for(const button of document.querySelectorAll<HTMLElement>('.historyBtn.waiting')){
  if(site.versions[button.dataset.v!])button.classList.remove('waiting')
 }
 const line=document.getElementById('accountLine')
 if(line)line.outerHTML=accountLine()
 if(!modal.open&&titles.length&&!document.activeElement?.matches('input,textarea,select')){
  if(nav.page==='home')home()
  else if(['bank','course','algo','star','journal','clock'].includes(nav.page)){
   const y=scrollY;go(nav.page);scrollTo(0,y)
  }
 }
}
export function startLibrary(){
 if(offline)return Promise.resolve()
 if(!startup) startup=loadIndex().catch(()=>{
  site.failed=true;startup=undefined
  toast('网站更新暂时未加载，当前显示本地版本')
 })
 return startup
}
export async function loadGroup(group:string){
 if(offline)return
 // Static reading remains usable when D1 is slow. Late changes refresh only the current screen.
 const job=startLibrary().then(async()=>{
  if(!site.failed)await updates(group)
 }).catch(()=>{toast('本次未能获取网站修改，将显示内置内容');if(site.owner)throw Error('更新未加载')})
 if(site.owner)return job
 await Promise.race([job,new Promise(resolve=>setTimeout(resolve,250))])
}
export async function allPublished(){
 if(offline)return
 await startLibrary()
 if(site.failed)throw Error('更新未加载')
 await updates('all')
}
// When the first screen was opened before the session arrived, wait for its public base
// before opening the editor, even if the static reader is already usable.
export function waitForRevision(key:string,resume:()=>void){
 return !offline&&!!site.versions[key]&&!loaded.has(key)&&
        waitUntil(()=>updates(editPart(key)),'同步网站修改',resume)
}
export async function saveRevision(key:string,fields:FieldMap,expected=site.versions[key]||0,restore=false){
 if(!site.owner)throw Error('请先登录站长账号。')
 if(site.versions[key]&&!loaded.has(key))throw Error('网站修改仍在加载，请刷新后重试。')
 verifyEdits({[key]:fields},true)
 if(!restore&&JSON.stringify(fields)===JSON.stringify(site.published[key]||{}))return true
 const {rev}=await siteRequest<{rev:number}>('edit',{key,version:expected,fields},'PUT')
 if(!restore&&hub.edits?.[key]&&!(key.startsWith('z')&&algoRecord(key.slice(1)).note)){
  if(!commit((h:{edits:Edits})=>delete h.edits[key])){delete hub.edits[key];alert('网站已保存，本机旧修改未清理。请备份后刷新。')}
 }
 store(key,rev,fields)
 return true
}
export async function historyDialog(key:string){
 if(!site.owner)return
 try{
  const part=editPart(key)
  await fetchPart(part)
  if(!loaded.has(key))await updates(part)
  const {showHistory}=await import('../components/history')
  showHistory(key)
 }catch{toast('暂时无法打开编辑历史，请重试。')}
}