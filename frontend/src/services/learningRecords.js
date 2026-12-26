import {valid} from '../stores/study.js'
import {checkSpace} from '../stores/workspace.js'

/**
 * Reassemble the validated, flat server records and run the same validators
 * as a local backup before replacing either half of the user's workspace.
 * @param {import('./learningModel').LearningRecords} records
 * @param {import('../types/content').Progress} current
 * @param {import('../types/content').Workspace} local
 */
export function unpack(records,current,local){
 const data={...current,positions:{},grades:{},stars:{},seen:{},last:'',offset:0}
 const h={...local,title:'卷卷空间',mods:[],plans:[],log:[],cc:{},algo:{},edits:{...local.edits}}
 for(const [id,r] of Object.entries(local.algo||{}))if(r.privateSolution)delete h.edits['z'+id]
 const groups=new Map()
 for(const [key,value] of Object.entries(records)){
  const [kind,id,part,field]=key.split('/')
  switch(kind){
   case 'position':[data.last,data.offset]=value;break
   case 'place':data.positions[id]=value;break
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
