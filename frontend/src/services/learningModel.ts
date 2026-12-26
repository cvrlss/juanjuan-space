import type {CourseProgress,FieldMap,Progress,StudyItem,StudyModule,StudyTask,TopicPlace,Workspace} from '../types/content'
import {dayKey,newId} from '../stores/workspace.js'
import {siteRequest} from '../api/client'
import {learningLimit} from '../../../backend/services/learningSchema.js'

type Value=number|string|boolean|[string,number]|StudyTask|StudyItem|Omit<StudyModule,'items'>|TopicPlace|CourseProgress|FieldMap
export type LearningRecords=Record<string,Value>
export type Patch=Record<string,Value|null>
type Change={id?:string;from:Value|null;value:Value|null}
type SyncResponse={rev:number;records?:LearningRecords;initial?:string[]}
type SyncRequest={rev:number;patch:Patch;source?:string}
const isItem=(x:Value|null):x is StudyItem=>!!x&&typeof x==='object'&&'body' in x&&'kind' in x&&'title' in x

export function readLearning(rev:number){
 return siteRequest<SyncResponse>('learning?since='+rev)
}
export function writeLearning(body:SyncRequest,ending:boolean){
 const keepalive=ending&&new Blob([JSON.stringify(body)]).size<60000
 return siteRequest<{rev:number}>('learning',body,'PUT',keepalive)
}

// One record per independently editable value. No article drafts, public
// revisions, credentials, filters or device preferences in the sync payload.
export function packStudy(s:Progress):LearningRecords{
 const out:LearningRecords={}
 if(s.last)out.position=[s.last,s.offset]
 for(const [topic,place] of Object.entries(s.positions))out['place/'+topic]={...place}
 for(const field of ['grades','stars','seen'] as const){
  for(const [id,value] of Object.entries(s[field]))out[field+'/'+id]=value
 }
 return out
}
export function pack(s:Progress,h:Workspace):LearningRecords{
 const out=packStudy(s)
 if(h.title!=='卷卷空间')out.title=h.title
 for(const {id,time} of h.log){
  const key='log/'+id+'/'+dayKey(new Date(time))
  out[key]=Math.max(Number(out[key])||0,time)
 }
 for(const p of h.plans)out['plan/'+p.id]=p
 for(const {items,...m} of h.mods){
  out['module/'+m.id]=m
  for(const item of items)out['item/'+m.id+'/'+item.id]=item
 }
 for(const [id,r] of Object.entries(h.algo||{})){
  for(const k of ['grade','star','note'] as const)if(r[k])out['algo/'+id+'/'+k]=r[k]!
  if(r.privateSolution&&r.note&&h.edits?.['z'+id])out['algo/'+id+'/solution']=h.edits['z'+id]
 }
 for(const [id,c] of Object.entries(h.cc||{})){
  const key='course/'+id+'/'
  for(const k of ['done','star'] as const)if(c[k])out[key+k]=true
  const {pos,progress,section,offset}=c
  if(section!=null||pos!=null||progress!=null)out[key+'position']={pos,progress,section,offset}
  for(const [uid,m] of Object.entries(c.marks||{})){
   if(m.star)out[key+uid+'/star']=true
   if(m.note)out[key+uid+'/note']=m.note
  }
 }
 return JSON.parse(JSON.stringify(out))
}


export const same=(a:unknown,b:unknown)=>a===b||JSON.stringify(a)===JSON.stringify(b)
export function applyChanges(base:LearningRecords,patch:Patch){
 const result={...base}
 for(const [k,v] of Object.entries(patch)){
  if(v===null)delete result[k]
  else result[k]=v
 }
 return result
}

// Guest import fills gaps. A newer cloud grade or position must not be
// overwritten by an old backup. Keep both texts when two edits diverge.
export function combine(base:LearningRecords,changes:Record<string,Change>,importing=false){
 const patch:Patch={}
 for(const [key,{from,value,id:changeId}] of Object.entries(changes)){
  const remote=base[key]??null
  if(same(remote,value))continue
  if(key.startsWith('log/')&&typeof value==='number'&&typeof remote==='number'){
   if(value>remote)patch[key]=value
   continue
  }
  if(!same(from,remote)&&remote!==null){
   if(key.startsWith('item/')&&isItem(value)&&isItem(remote)&&value.body!==remote.body){
    if(importing&&Object.values(base).some(item=>isItem(item)&&item.body===value.body&&item.title===(value.title+'（另一份）').slice(0,300)))continue
    const id=changeId||newId()
    patch[key.slice(0,key.lastIndexOf('/')+1)+id]={...value,id,title:(value.title+'（另一份）').slice(0,300)}
    continue
   }
   if(key.endsWith('/note')&&typeof value==='string'&&typeof remote==='string'){
    if(!remote.includes(value))patch[key]=remote+'\n\n'+value
    continue
   }
   if(importing||value===null)continue
  }
  patch[key]=value
 }
 return patch
}

const encoder=new TextEncoder()
function amount(n:number){
 return n<1000?n+' B':n<1000000?(n/1000).toFixed(1)+' KB':(n/1000000).toFixed(2)+' MB'
}
// Use the same serialized UTF-8 payload as the server, including its import receipts.
export function capacity(records:LearningRecords,receipts:string[]){
 const bytes=encoder.encode(JSON.stringify(receipts.length?{...records,initial:receipts}:records)).byteLength
 const over=bytes>learningLimit
 const label=amount(bytes)+' / '+amount(learningLimit)
 const message=over?'超出同步上限 '+amount(bytes-learningLimit)+'，请精简内容后再保存。':''
 return {bytes,over,label,message}
}
export function ensureCapacity(records:LearningRecords,receipts:string[]){
 const result=capacity(records,receipts)
 if(result.over)throw Object.assign(new Error(result.message),{status:413})
}
