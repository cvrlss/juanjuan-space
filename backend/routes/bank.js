import {reply,parse,fail} from '../middleware/http.js'
import base from '../cards.json'
import {arrange} from '../services/structure.js'

// A topic's additions and its plan are committed together with a revision check.
// Existing built-in answers remain in their individual revision slots.
export async function changeBank({req,auth,revisions,now}){
 await auth.requireOwner()
 const {topic,version,op,target=null,part,title,body}=await parse(req,1000000)
 if(!Number.isInteger(topic)||!base[topic]||!Number.isSafeInteger(version)||version<0)fail(400,'format')
 const key='b'+topic
 const row=await revisions.one(key)
 if((row?.rev??0)!==version)fail(409,'conflict')
 const data=row?JSON.parse(row.fields):{plan:[],titles:{},bodies:{}}
 const {titles,bodies,plan}=data
 const cards=arrange(base[topic],plan)
 const card=cards.find(c=>c.id===target)
 const remove=id=>{delete titles[id];delete bodies[id]}
 let id=target
 if(op==='insert'||op==='part'||op==='update'){
  if(typeof title!=='string'||!title.trim()||title.length>500||/[\r\n]/.test(title)||
     typeof body!=='string'||!body.trim()||body.length>150000)fail(400,'format')
  if(op==='update'){
   if(typeof target!=='string'||!Object.hasOwn(titles,target))fail(400,'format')
  }else{
   if(!card&&!(op==='insert'&&target===null))fail(400,'format')
   // The revision never decreases, so a deleted ID cannot be reused.
   id=topic+'-'+(1000000+version)
   plan.push([op,target,id])
  }
  titles[id]=title.trim()
  bodies[id]=body
 }else if(op==='drop'&&card){
  remove(target)
  card.parts.forEach(remove)
  plan.push([op,target])
 }else if(op==='hide'&&card?.parts.includes(part)&&(card.standalone||card.parts.length>1)){
  remove(part)
  plan.push([op,target,part])
 }else fail(400,'format')
 if(new TextEncoder().encode(JSON.stringify(data)).length>1750000)fail(413,'size')
 const saved=await revisions.save(key,version,data,auth.digest,now)
 if(!saved)fail(409,'conflict')
 return reply({id,rev:saved.rev,...data})
}
