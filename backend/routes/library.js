import {reply,parse,fail} from '../middleware/http.js'
import {partKeys,validateEdit} from '../services/catalog.js'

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

export async function edit({req,auth,revisions,now}){
 await auth.requireOwner()
 const data=await parse(req,1500000)
 validateEdit(data)
 const result=await revisions.save(data.key,data.version,data.fields,auth.digest,now)
 if(!result)fail(409,'conflict')
 return reply({rev:result.rev})
}
