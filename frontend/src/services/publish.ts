import {offline, type Edits, type FieldMap} from '../stores/content'
import {siteRequest} from '../api/client'
import {shallowReactive} from 'vue'
import {registerPlan} from './catalog.js'
import {applyEdits,verifyEdits,bookFields} from './fields.js'
import {published,versions} from '../stores/revisions'
import {plans,sourceById} from '../stores/study.js'
import {orderVersion,setOrder,type TopicOrder} from '../stores/topicOrder'
import {hub, commit} from '../stores/workspace.js'
import {toast} from '../utils/dom.js'
import {algoRecord} from '../stores/algorithm.js'
import {editPart,waitUntil} from './parts'

type Rows=[string,number,FieldMap][]
type Plan=[number,number,string[][]]
type Index={owner:boolean;canRun?:boolean;layouts?:Plan[];orders?:TopicOrder[];items:[string,number,string|null][]}
type Site={ready:boolean;owner:boolean;canRun?:boolean;failed:boolean;published:Edits;versions:Record<string,number>;publish:typeof saveRevision}
export const site:Site=shallowReactive({ready:offline,owner:false,failed:false,published,versions,publish:saveRevision})
type LibraryView={
 current:()=>string|undefined
 editing:()=>boolean
 indexed:(change:{owner:boolean;connected:boolean;layouts:Plan[];titles:string[];revised:boolean})=>void
 updated:(keys:string[])=>void
}
let view:LibraryView|undefined
export function observeLibrary(listener:LibraryView){view=listener}
const loaded=new Set<string>()
const active=new Map<string,Promise<void>>()
const cacheKey=(key:string)=>'jj.public.v1.'+key
// Drop only a superseded copy after the complete public version passes validation.
// Legacy solutions may contain private notes and must never be discarded or published.
export function discardSuperseded(keys:Iterable<string>){
 if(offline||!hub.edits)return
 const stale=Array.from(keys).filter(key=>loaded.has(key)&&hub.edits?.[key]&&
  !(key.startsWith('z')&&(algoRecord(key.slice(1)).privateSolution||algoRecord(key.slice(1)).note)))
 if(stale.length)commit((h:{edits?:Edits})=>{
  for(const key of stale)delete h.edits?.[key]
 })
}
function store(key:string,rev:number,fields:FieldMap){
 if(!bookFields.has(key)||site.versions[key]>rev||loaded.has(key)&&site.versions[key]===rev)return
 verifyEdits({[key]:fields},true)
 site.published[key]=fields
 site.versions[key]=rev
 loaded.add(key)
 discardSuperseded([key])
 applyEdits(hub.edits,[key])
 try{sessionStorage.setItem(cacheKey(key),JSON.stringify([rev,fields]))}catch{/* optional cache */}
}
function cached(key:string){
 if(loaded.has(key))return true
 try{
  const [rev,fields]=JSON.parse(sessionStorage.getItem(cacheKey(key))||'[]')
  if(rev===site.versions[key]){store(key,rev,fields);return true}
  if(rev!=null)sessionStorage.removeItem(cacheKey(key))
 }catch{/* invalid cache entries are fetched again */}
 return false
}
// Bound the wait for a foreground read. Bulk export and search have a larger payload.
async function readPublic<T>(path:string){
 const cancel=new AbortController()
 const timer=setTimeout(()=>cancel.abort(),7500)
 try{return await siteRequest<T>(path,undefined,'GET',false,cancel.signal)}
 finally{clearTimeout(timer)}
}
async function fetchUpdates(group:string){
 const keys=Object.keys(site.versions).filter(k=>group==='all'||editPart(k)===group)
 const fresh=keys.filter(k=>!loaded.has(k))
 const missing=fresh.filter(k=>!cached(k))
 if(missing.length){
  const {items}=group==='all'
   ?await siteRequest<{items:Rows}>('library')
   :await readPublic<{items:Rows}>('library?part='+encodeURIComponent(group))
  for(const [k,rev,fields] of items)store(k,rev,fields)
  if(missing.some(k=>!loaded.has(k)))throw Error('Incomplete update')
 }
 view?.updated(fresh)
}
function updates(group:string){
 const running=active.get(group)
 if(running)return running
 const job=fetchUpdates(group).finally(()=>active.delete(group))
 active.set(group,job)
 return job
}
// A tab may outlive several publications. Only an index check can invalidate
// a complete in-memory revision. Never reuse the permissions of a cached index.
let checking:Promise<void>|undefined
let checkedAt=0
const needsIndex=()=>!site.ready||site.failed||Date.now()-checkedAt>5000
let deferred=false
function dropRemoved(topic:number,keep:Set<string>){
 for(const key of Object.keys(site.versions)){
  const source=key.startsWith('q')&&sourceById[key.slice(1)]
  if(source?.custom&&source.i===topic&&!keep.has(source.id)){
   delete site.versions[key];delete site.published[key];loaded.delete(key)
   try{sessionStorage.removeItem(cacheKey(key))}catch{}
  }
 }
}
async function loadIndex(){
 const {owner,canRun,items,layouts=[],orders=[]}=await readPublic<Index>('library?view=index')
 // Do not change a form's base version or replace the node holding the cursor.
 if(site.ready&&view?.editing()){
  deferred=true
  if(items.some(([key,rev])=>rev>(site.versions[key]||0))||
     layouts.some(([i,rev])=>rev>(plans.get(i)?.rev||0))){
   toast('另一端已更新，当前输入已保留，关闭编辑后核对新版')
  }
  return
 }
 const changed=layouts.filter(([i,rev])=>rev>(plans.get(i)?.rev||0))
 for(const order of orders)if(order[1]>orderVersion(order[0]))setOrder(order)
 for(const [i,rev,plan] of changed){
  registerPlan(i,rev,plan)
  dropRemoved(i,new Set(items.map(([k])=>k.slice(1))))
 }
 const connected=owner&&!site.owner
 site.canRun=!!canRun
 site.owner=owner
 site.failed=false
 const titles:string[]=[]
 let revised=false
 for(const [key,rev,title] of items){
  if(!bookFields.has(key)||rev<=(site.versions[key]||0))continue
  revised=true
  loaded.delete(key)
  const previous=site.published[key]
  site.versions[key]=rev
  const fields={...previous}
  if(title!=null){verifyEdits({[key]:{title}},true);fields.title=title}
  else delete fields.title
  // Keep the last validated body visible while the new one is in transit.
  site.published[key]=fields
  if(title!=null||previous?.title!=null||hub.edits?.[key]){
   applyEdits(hub.edits,[key])
   titles.push(key)
  }
 }
 checkedAt=Date.now()
 site.ready=true
 view?.indexed({owner,connected,layouts:changed,titles,revised})
}
function checkIndex(){
 if(!checking)checking=loadIndex().catch(()=>{
  if(!site.failed)toast('暂时无法核对更新，当前显示已有内容')
  site.failed=true
 }).finally(()=>{checking=undefined})
 return checking
}
export function startLibrary(){
 if(offline)return Promise.resolve()
 return checking??(site.ready&&!site.failed?Promise.resolve():checkIndex())
}
export const syncStatus=shallowReactive(new Map<string,'loading'|'failed'>())
export async function loadGroup(group:string){
 if(offline)return
 syncStatus.set(group,'loading')
 try{
  await startLibrary()
  if(site.failed)throw Error('版本索引未加载')
  await updates(group)
  syncStatus.delete(group)
 }catch{
  syncStatus.set(group,'failed')
  if(!site.failed)toast('未能获取网站修改，当前内容可能不是最新版')
  if(site.owner)throw Error('更新未加载')
 }
}
// Focus and visibility events are coalesced by the router. Normal navigation
// reuses a recent index. Only a visible, already hydrated part needs a refetch.
export async function refreshLibrary(force=false){
 if(offline)return
 if(force||needsIndex())await checkIndex()
 if(deferred||site.failed)return
 const group=view?.current()
 if(group&&(force||!syncStatus.has(group))&&Object.keys(site.versions).some(k=>!loaded.has(k)&&editPart(k)===group)){
  await loadGroup(group).catch(()=>{})
 }
}
export function resumeLibrary(){
 if(!deferred||view?.editing())return
 deferred=false
 void refreshLibrary(true)
}
export async function allPublished(){
 if(offline)return
 await (needsIndex()?checkIndex():startLibrary())
 if(site.failed)throw Error('更新未加载')
 await updates('all')
}
// When the first screen was opened before the session arrived, wait for its public base
// before opening the editor, even if the static reader is already usable.
export function waitForRevision(key:string,resume:()=>void){
 return !offline&&!!site.versions[key]&&!loaded.has(key)&&
        waitUntil(()=>updates(editPart(key)),'同步网站修改',resume)
}
type BankResponse={id:string;rev:number;plan:string[][];titles:FieldMap;bodies:FieldMap}
export async function changeBank(topic:number,version:number,change:object){
 if(!site.owner)throw Error('请先登录站长账号。')
 const result=await siteRequest<BankResponse>('bank',{topic,version,...change},'PUT')
 const {id,rev,plan,titles,bodies}=result
 if(plans.get(topic)?.plan.length!==plan.length)registerPlan(topic,rev,plan)
 else plans.set(topic,{rev,plan})
 dropRemoved(topic,new Set(Object.keys(titles)))
 for(const [source,title] of Object.entries(titles)){
  store('q'+source,rev,{title,body:bodies[source]})
 }
 return id
}
export async function saveRevision(key:string,fields:FieldMap,expected=site.versions[key]||0){
 if(!site.owner)throw Error('请先登录站长账号。')
 if(site.versions[key]&&!loaded.has(key))throw Error('网站修改仍在加载，请刷新后重试。')
 verifyEdits({[key]:fields},true)
 if(JSON.stringify(fields)===JSON.stringify(site.published[key]||{}))return true
 if(key.startsWith('q')&&sourceById[key.slice(1)]?.custom){
  await changeBank(sourceById[key.slice(1)].i,expected,{op:'update',target:key.slice(1),title:fields.title,body:fields.body})
  return true
 }
 const {rev}=await siteRequest<{rev:number}>('edit',{key,version:expected,fields},'PUT')
 store(key,rev,fields)
 return true
}
