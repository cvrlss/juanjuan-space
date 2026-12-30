import {readLearning,writeLearning,pack,packStudy,combine,same,applyChanges,capacity,ensureCapacity} from './learningModel'
import {profile} from '../stores/profile.js'
import {s,theme} from '../stores/study.js'
import {hub,newId,replaceSpace,keepScene} from '../stores/workspace.js'
import {accountLine} from '../features/account.js'
import {topbar} from '../features/space.js'
import {feature} from '../router/feature'
import {nav} from '../router/navigation'
import {go,remember} from '../router/actions.js'
import {modal,toast} from '../utils/dom.js'
import {applyEdits} from './fields.js'
import {unpack} from './learningRecords.js'

const queue='jj.admin.outbox.v1'
const readQueue=()=>JSON.parse(localStorage.getItem(queue)||'{}')
const hasKeys=obj=>Object.keys(obj).length>0
let rev=-1,base={},visible={},guest={},stopped=false,writing=false
let timer,job,refreshLater=false,source='',receipts=[]
const preferences='jj.admin.preferences.v1'
function savePreferences(study,space){
 const {size,list,dark,recite}=study
 const {still,lake,plush,compact,algoView}=space
 const data=JSON.stringify({study:{size,list,dark,recite},space:{still,lake,plush,compact,algoView}})
 if(localStorage.getItem(preferences)!==data)localStorage.setItem(preferences,data)
}
function status(message){
 if(profile.status===message)return
 profile.status=message
 const el=document.getElementById('accountLine')
 if(el)el.outerHTML=accountLine()
}
function schedule(delay=800){
 clearTimeout(timer)
 if(!stopped)timer=setTimeout(()=>sync(),delay)
}
function enqueue(patch){
 const pending=readQueue()
 for(const [key,value] of Object.entries(patch)){
  pending[key]={id:newId(),from:pending[key]?pending[key].from:base[key]??null,value}
 }
 localStorage.setItem(queue,JSON.stringify(pending))
 status('等待同步')
 schedule()
}
function estimate(study=s,space=hub){
 return capacity(study===s&&space===hub?visible:pack(study,space),receipts)
}
function changed(study=s,space=hub,replacement){
 if(stopped)throw Error('session')
 savePreferences(study||replacement||s,space)
 // Scroll tracking changes the question cursor, never the large note bodies.
 const next=study?packStudy(study):pack(replacement||s,space)
 const patch={}
 for(const k of new Set([...Object.keys(visible),...Object.keys(next)])){
  if(study&&k!=='position'&&!/^(grades|stars|seen|place)\//.test(k))continue
  if(!same(visible[k],next[k]))patch[k]=next[k]??null
 }
 if(hasKeys(patch)){
  const result=applyChanges(visible,patch)
  if(!study)ensureCapacity(result,receipts)
  enqueue(patch)
  visible=result
 }
}
function refresh(){
 if(modal.open||document.activeElement?.matches('textarea,input,select,[contenteditable=true]')){
  refreshLater=true
  return
 }
 refreshLater=false
 const y=scrollY
 if(['journal','star','clock','stats','bank','course'].includes(nav.page))go(nav.page)
 else if(nav.page==='algo')feature.algo.algoHome()
 else if(nav.page==='algoTask')feature.algo.syncTask()
 else return
 scrollTo(0,y)
}
function display(records){
 if(Object.keys(records).length===Object.keys(visible).length&&
    Object.keys(records).every(k=>same(visible[k],records[k])))return
 const {study,space}=unpack(records,s,hub)
 const keys=new Set([...Object.keys(hub.edits||{}),...Object.keys(space.edits||{})])
 Object.assign(s,study)
 replaceSpace(space)
 visible=pack(s,hub)
 if(keys.size)applyEdits(space.edits,keys)
 refresh()
}
function acknowledge(sent){
 // Changes made during a request stay in the outbox, including undo.
 const pending=readQueue()
 for(const [k,op] of Object.entries(sent)){
  if(pending[k]?.id===op.id)delete pending[k]
  else if(pending[k])pending[k].from=op.value
 }
 if(hasKeys(pending))localStorage.setItem(queue,JSON.stringify(pending))
 else localStorage.removeItem(queue)
}
async function exchange(ending){
 for(let tries=0;tries<5&&!stopped;tries++){
  if(rev<0||!localStorage.getItem(queue)){
   const result=await readLearning(rev)
   if(stopped)return
   if(!source&&!result.records&&!localStorage.getItem(queue)){
    status('已同步')
    return true
   }
   if(result.records){
    unpack(result.records,s,hub)
    receipts=result.initial||[]
    if(source&&(receipts.includes(source)||receipts.length>=2))finishImport()
    base=result.records
   }
   rev=result.rev
  }
  const pending=readQueue()
  // Flush pending account edits first. Recompute guest additions against
  // the latest cloud state after any conflict, never replay a stale snapshot.
  const importing=!!source&&!hasKeys(pending)
  const patch=importing?importPatch(base):combine(base,pending)
  const merged=applyChanges(base,patch)
  if(!importing)display(merged)
  else unpack(merged,s,hub)
  if(!importing&&!hasKeys(patch)){
   if(hasKeys(pending))acknowledge(pending)
   if(source)continue
   status('已同步')
   return true
  }
  status('同步中…')
  try{
   writing=true
   const body=importing?{rev,patch,source}:{rev,patch}
   // Recheck merged notes after a conflict. Moving the reading cursor alone
   // must not re-encode the entire notebook on every background write.
   if(importing||Object.keys(patch).some(k=>k.startsWith('item/')||k.endsWith('/note')||k.endsWith('/solution'))){
    ensureCapacity(merged,importing?[...receipts,source]:receipts)
   }
   const saved=await writeLearning(body,ending)
   if(stopped)return
   rev=saved.rev
   base=merged
   acknowledge(pending)
   if(importing){
    receipts.push(source)
    finishImport()
    if(!localStorage.getItem(queue))display(merged)
   }
   if(!source&&!localStorage.getItem(queue)){
    status('已同步')
    return true
   }
  }catch(e){
   if(e.status!==409)throw e
   rev=-1
  }finally{writing=false}
 }
 throw Error('retry')
}
function sync(ending=false){
 clearTimeout(timer)
 if(stopped)return Promise.resolve(false)
 if(job)return job
 // Keep an open editor's original base for conflict detection.
 if(!source&&!ending&&rev>=0&&modal.open&&modal.querySelector('form')&&!localStorage.getItem(queue)){
  schedule(5000)
  return Promise.resolve(true)
 }
 job=exchange(ending).catch(e=>{
  if(e.status===401){stop();location.reload();return false}
  if(e.status===413)toast('个人记录过大，请在设置中导出备份并精简笔记')
  status(e.status===413?'记录过大，未同步，请导出备份':'同步暂停，稍后自动重试')
  if(e.status!==413)schedule(12000)
  return false
 }).finally(()=>{job=null})
 return job
}
function finishImport(){
 source=''
 profile.merge=null
 if(location.hash.startsWith('#join-'))history.replaceState(history.state,'',location.pathname+location.search)
}
async function initialLink(){
 if(!location.hash.startsWith('#join-')||stopped)return
 const {invited}=await import('./initialMerge.js')
 if(!await invited()||stopped)return
 if(job)await job
 if(stopped)return
 if(!hasKeys(guest))return finishImport()
 const key='jj.admin.initialSource.v1'
 source=localStorage.getItem(key)||newId()
 localStorage.setItem(key,source)
 rev=-1
 await sync()
}
function importPatch(target=visible){
 const entries=Object.fromEntries(Object.entries(guest).map(([k,value])=>[k,{from:null,value}]))
 return combine(target,entries,true)
}
function merge(){
 if(rev<0)return toast('请等云端记录加载完成再合并')
 if(!confirm('确认这些是你自己的记录吗？将本浏览器的访客足迹、收藏、进度、计划和笔记合入 admin。云端已有进度优先，访客原件仍留在本机。'))return
 const patch=importPatch()
 const merged=applyChanges(visible,patch)
 try{
  ensureCapacity(merged,receipts)
  unpack(merged,s,hub)
  if(hasKeys(patch))enqueue(patch)
  profile.merge=null
  status('正在同步…')
  display(merged)
  sync()
 }catch(e){toast(e.status===413?e.message:'合并未完成，请先导出备份并检查空间')}
}
function stop(){
 stopped=true
 clearTimeout(timer)
 nav.ready=false
 clearTimeout(nav.scrollT)
}
export function connect(){
 if(profile.save)return
 guest=pack(s,hub)
 const guestView=hub.algoView
 try{
  const prefs=JSON.parse(localStorage.getItem(preferences))
  if(prefs?.study&&prefs?.space){
   keepScene(prefs.space)
   for(const k of ['size','list','dark','recite'])if(prefs.study[k]!==undefined)s[k]=prefs.study[k]
   for(const k of ['still','lake','plush','compact','algoView'])if(prefs.space[k]!==undefined)hub[k]=prefs.space[k]
   theme();topbar()
  }
 }catch{/* Device preferences are optional. */}
 // Do not let a shared computer's guest history become the owner's history.
 visible=guest
 profile.save=changed
 profile.estimate=estimate
 profile.restore=(study,space)=>{
  if(rev<0)throw Error('请先连接云端，再恢复备份。')
  changed(null,space,study)
  replaceSpace(space)
  Object.assign(s,study)
 }
 profile.retry=()=>{status('正在同步…');sync()}
 profile.stop=stop
 profile.merge=hasKeys(guest)?merge:null
 profile.flush=async()=>{
  remember()
  if(job)await job
  return !localStorage.getItem(queue)||await sync()
 }
 display({})
 if(hub.algoView!==guestView)feature.algo?.restoreAlgoView()
 if(['entry','module','drill'].includes(nav.page)&&!modal.open)go('home')
 status('正在同步…')
 sync()
 const startImport=()=>initialLink().catch(()=>toast('未完成合并，请重新打开链接'))
 startImport()
 window.addEventListener('hashchange',startImport)
 modal.addEventListener('close',()=>{if(refreshLater&&!modal.open)refresh()})
 document.addEventListener('focusout',()=>setTimeout(()=>{if(refreshLater&&!modal.open)refresh()},0))
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.addEventListener('online',()=>schedule(100))
 window.addEventListener('focus',()=>schedule(300))
 window.addEventListener('storage',e=>{
  if(e.key===queue)schedule(500)
 })
 function leaving(){
  if(stopped)return
  remember()
  if(!writing&&localStorage.getItem(queue))sync(true)
 }
 window.addEventListener('pagehide',leaving)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)leaving()
  else schedule(100)
 })
 setInterval(()=>{if(!document.hidden&&!stopped&&!job)sync()},30000)
}
