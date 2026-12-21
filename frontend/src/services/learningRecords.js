import {valid} from '../stores/study.js'
import {checkSpace,dayKey,newId} from '../stores/workspace.js'

// One record per independently editable value. No article drafts, public
// revisions, credentials, filters or device preferences in the sync payload.
export function packStudy(s){
 const out={}
 if(s.last)out.position=[s.last,s.offset]
 for(const field of ['grades','stars','seen']){
  for(const [id,value] of Object.entries(s[field]))out[field+'/'+id]=value
 }
 return out
}
export function pack(s,h){
 const out=packStudy(s)
 if(h.title!=='卷卷空间')out.title=h.title
 for(const {id,time} of h.log){
  const key='log/'+id+'/'+dayKey(new Date(time))
  out[key]=Math.max(out[key]||0,time)
 }
 for(const p of h.plans)out['plan/'+p.id]=p
 for(const {items,...m} of h.mods){
  out['module/'+m.id]=m
  for(const item of items)out['item/'+m.id+'/'+item.id]=item
 }
 for(const [id,r] of Object.entries(h.algo||{})){
  for(const k of ['grade','star','note'])if(r[k])out['algo/'+id+'/'+k]=r[k]
  if(r.privateSolution&&r.note&&h.edits?.['z'+id])out['algo/'+id+'/solution']=h.edits['z'+id]
 }
 for(const [id,c] of Object.entries(h.cc||{})){
  const key='course/'+id+'/'
  for(const k of ['done','star'])if(c[k])out[key+k]=true
  const {pos,progress,section,offset}=c
  if(section!=null||pos!=null||progress!=null)out[key+'position']={pos,progress,section,offset}
  for(const [uid,m] of Object.entries(c.marks||{})){
   if(m.star)out[key+uid+'/star']=true
   if(m.note)out[key+uid+'/note']=m.note
  }
 }
 return JSON.parse(JSON.stringify(out))
}

export function unpack(records,current,local){
 const data={...current,grades:{},stars:{},seen:{},last:'',offset:0}
 const h={...local,title:'卷卷空间',mods:[],plans:[],log:[],cc:{},algo:{},edits:{...local.edits}}
 for(const [id,r] of Object.entries(local.algo||{}))if(r.privateSolution)delete h.edits['z'+id]
 const groups=new Map()
 for(const [key,value] of Object.entries(records)){
  const [kind,id,part,field]=key.split('/')
  switch(kind){
   case 'position':[data.last,data.offset]=value;break
   case 'grades':case 'stars':case 'seen':data[kind][id]=value;break
   case 'title':h.title=value;break
   case 'log':h.log.push({id,time:value});break
   case 'module':groups.set(id,{...value,items:[]});break
   case 'plan':h.plans.push(value);break
   case 'algo':{
    const r=h.algo[id]??={}
    if(part==='solution'){r.privateSolution=true;h.edits['z'+id]=value}
    else r[part]=value
    break
   }
   case 'course':{
    const c=h.cc[id]??={}
    if(field){
     c.marks??={}
     const m=c.marks[part]??={}
     m[field]=value
    }else if(part==='position'){
     const {pos,progress,section,offset}=value
     Object.assign(c,{pos,progress,section,offset})
    }else c[part]=value
   }
  }
 }
 for(const [key,item] of Object.entries(records)){
  if(key.startsWith('item/'))groups.get(key.split('/')[1])?.items.push({...item})
 }
 h.mods=[...groups.values()]
 for(const m of h.mods)m.items.sort((a,b)=>b.updated-a.updated)
 h.log.sort((a,b)=>b.time-a.time)
 return {study:valid(data),space:checkSpace(h,true)}
}

export const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)
export function applyChanges(base,patch){
 const result={...base}
 for(const [k,v] of Object.entries(patch)){
  if(v===null)delete result[k]
  else result[k]=v
 }
 return result
}

// Guest import fills gaps. A newer cloud grade or position must not be
// overwritten by an old backup. Keep both texts when two edits diverge.
export function combine(base,changes,importing=false){
 const patch={}
 for(const [key,{from,value,id:changeId}] of Object.entries(changes)){
  const remote=base[key]??null
  if(same(remote,value))continue
  if(key.startsWith('log/')&&value&&remote){
   if(value>remote)patch[key]=value
   continue
  }
  if(!same(from,remote)&&remote!==null){
   if(key.startsWith('item/')&&value&&value.body!==remote.body){
    if(importing&&Object.values(base).some(item=>item?.body===value.body&&item.title===(value.title+'（另一份）').slice(0,300)))continue
    const id=changeId||newId()
    patch[key.slice(0,key.lastIndexOf('/')+1)+id]={...value,id,title:(value.title+'（另一份）').slice(0,300)}
    continue
   }
   if(key.endsWith('/note')&&value){
    if(!remote.includes(value))patch[key]=remote+'\n\n'+value
    continue
   }
   if(importing||value===null)continue
  }
  patch[key]=value
 }
 return patch
}
