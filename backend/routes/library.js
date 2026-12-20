import {reply,parse,fail} from '../middleware/http.js'
import {partKeys,checkKey,validateEdit} from '../services/catalog.js'

const edits=rows=>rows.results.map(({id,rev,fields})=>[id,rev,JSON.parse(fields)])

export async function library({auth,params,revisions}){
 if(params.get('view')==='index'){
  const [owner,rows]=await Promise.all([auth.valid(),revisions.index()])
  return reply({owner,items:rows.results.map(({id,rev,title})=>[id,rev,title])})
 }
 if(params.has('part')){
  const rows=await revisions.byKeys(partKeys(params.get('part')))
  return reply({items:edits(rows)})
 }
 // Retain the full snapshot for search, export and already-open clients.
 const [owner,rows]=await Promise.all([auth.valid(),revisions.snapshot()])
 return reply({owner,items:edits(rows)})
}

export async function history({auth,params,revisions}){
 await auth.requireOwner()
 const key=params.get('key')
 checkKey(key)
 if(params.has('rev')){
  const rev=Number(params.get('rev'))
  if(!Number.isSafeInteger(rev)||rev<1)fail(400,'format')
  const row=await revisions.revision(key,rev)
  if(!row)fail(404,'missing')
  return reply({rev,fields:JSON.parse(row.fields)})
 }
 const before=Number(params.get('before')??Number.MAX_SAFE_INTEGER)
 if(!Number.isSafeInteger(before)||before<1)fail(400,'format')
 const rows=await revisions.history(key,before)
 return reply({items:rows.results.slice(0,20),more:rows.results.length>20})
}

export async function edit({req,auth,revisions,now}){
 await auth.requireOwner()
 const data=await parse(req,1500000)
 validateEdit(data)
 const result=await revisions.save(data.key,data.version,data.fields,auth.digest,now)
 if(!result)fail(409,'conflict')
 return reply({rev:result.rev})
}
