import {reply,parse,fail} from '../middleware/http.js'
import {partKeys,validateEdit} from '../services/catalog.js'

function edits(rows){
 const items=[]
 for(const {id,rev,fields} of rows.results){
  const data=JSON.parse(fields)
  if(!id.startsWith('b'))items.push([id,rev,data])
  else for(const [key,title] of Object.entries(data.titles))items.push(['q'+key,rev,{title,body:data.bodies[key]}])
 }
 return items
}

export async function library({auth,params,revisions}){
 if(params.get('view')==='index'){
  const [owner,rows]=await Promise.all([auth.valid(),revisions.index()])
  const items=[],layouts=[]
  for(const {id,rev,title,layout} of rows.results){
   if(!layout){items.push([id,rev,title]);continue}
   const {plan,titles}=JSON.parse(layout)
   layouts.push([Number(id.slice(1)),rev,plan])
   for(const [key,name] of Object.entries(titles))items.push(['q'+key,rev,name])
  }
  return reply({owner,items,layouts:layouts.length?layouts:undefined})
 }
 if(params.has('part')){
  const part=params.get('part'),keys=[...partKeys(part)]
  if(part.startsWith('bank-'))keys.push('b'+part.slice(5))
  const rows=await revisions.byKeys(keys)
  return reply({items:edits(rows)})
 }
 // Retain the full snapshot for search, export and already-open clients.
 const [owner,rows]=await Promise.all([auth.valid(),revisions.snapshot()])
 return reply({owner,items:edits(rows)})
}

export async function edit({req,auth,revisions,now}){
 await auth.requireOwner()
 const data=await parse(req,1500000)
 validateEdit(data)
 const result=await revisions.save(data.key,data.version,data.fields,auth.digest,now)
 if(!result)fail(409,'conflict')
 return reply({rev:result.rev})
}
