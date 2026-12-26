import {byId,s} from './study.js'
import {docs,cc,type Question,type StudyTask} from './content'
import {algoBy,algoLabel,algoLog} from './algorithm.js'
import {courseLog} from './course.js'
import {findItem,parentOf,workspace} from './workspace.js'
import {two} from './day'

export type Activity={id:string;title:string;category:string;kind:'bank'|'course'|'algo'|'personal';number?:number}
export const questionTitle=(q:Question)=>q.t.replace(/^\d+[.、]\s*/,'')
export function questionFor(read?:string):Question|undefined{
 if(!read||!/^q\d+-\d+$/.test(read))return
 return byId[read.slice(1)]
}
export function activity(id:string):Activity|undefined{
 if(algoLog(id)){
  const i=+id.slice(4)
  return {id,title:algoLabel(i),category:'算法 · '+algoBy[i].topic,kind:'algo'}
 }
 if(courseLog(id))return {id,title:cc.units[+id.slice(3)].title,category:'Claude Code 源码解析',kind:'course'}
 if(/^d\d+$/.test(id)){
  const i=+id.slice(1),topic=docs[i]
  if(!topic)return
  const q:Question|undefined=byId[s.positions[i]?.id]
  if(q?.i===i)return {id,title:questionTitle(q),category:topic.name,kind:'bank',number:q.j+1}
  return {id,title:topic.name,category:'八股题库',kind:'bank'}
 }
 const q=questionFor(id)
 if(q)return {id,title:questionTitle(q),category:docs[q.i].name,kind:'bank',number:q.j+1}
 const item=findItem(id)
 if(item)return {id,title:item.title,category:parentOf(id)!.name,kind:'personal'}
}
export function recentActivities(){
 const result:Array<Activity&{time:number}>=[]
 for(const log of workspace.value.log){
  if(result.some(r=>r.id===log.id))continue
  const entry=activity(log.id)
  if(entry)result.push({...entry,time:log.time})
  if(result.length===3)break
 }
 return result
}
export function planTitle(p:StudyTask){
 if(p.read&&algoLog(p.read))return '练习 '+algoLabel(+p.read.slice(4))
 if(p.read&&courseLog(p.read)){
  const i=+p.read.slice(3)
  return '精读 '+two(i+1)+' · '+cc.units[i].title
 }
 const q=questionFor(p.read)
 return q?docs[q.i].name+' · '+questionTitle(q):p.title
}
