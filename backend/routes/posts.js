import {fail,parse,reply} from '../middleware/http.js'

const pageSize=20
const validKind=kind=>kind==='essay'||kind==='project'
const integer=value=>Number.isSafeInteger(value)&&value>=0
function number(params,key){
 const raw=params.get(key)??'0'
 if(!/^\d+$/.test(raw)||!integer(Number(raw)))fail(400,'format')
 return Number(raw)
}
export async function readPosts({params,posts,auth},author=false){
 if(author)await auth.requireOwner()
 const kind=params.get('kind')
 if(!validKind(kind))fail(400,'format')
 const id=number(params,'id')
 if(id){
  const row=await posts.read(kind,id,author)
  if(!row)fail(404,'missing')
  return reply({...row,content:JSON.parse(row.content)})
 }
 const {results}=await posts.list(kind,number(params,'offset'),pageSize+1,author)
 return reply({items:results.slice(0,pageSize),more:results.length>pageSize})
}

function fields(value,kind,publish){
 const text=(key,max)=>{
  const raw=value?.[key]??''
  if(typeof raw!=='string'||raw.includes('\0'))fail(400,'format')
  if(raw.length>max)fail(413,'size')
  return key==='body'?raw:raw.trim()
 }
 const title=text('title',120),body=text('body',100000)
 if(!title||publish&&!body.trim())fail(400,'format')
 if(kind==='essay')return {title,body}
 const tech=text('tech',120),cover=text('cover',20)||'laptop',url=text('url',2048)
 if(!['laptop','cat','night','books','terminal','puzzle'].includes(cover))fail(400,'format')
 if(url){
  let target
  try{target=new URL(url)}catch{fail(400,'format')}
  if(!/^https?:\/\//i.test(url)||!['http:','https:'].includes(target.protocol)||target.username||target.password)fail(400,'format')
 }
 return {title,body,tech,cover,url}
}

export async function writePost({req,posts,auth,now}){
 await auth.requireOwner()
 const {id,kind,action,rev,content}=await parse(req,650000)
 if(!validKind(kind)||!integer(id)||!integer(rev)||(!id)!==(!rev))fail(400,'format')
 const isWrite=action==='draft'||action==='publish'
 if(!isWrite&&(!id||!['withdraw','delete'].includes(action)))fail(400,'format')
 const data=isWrite?fields(content,kind,action==='publish'):null
 const saved=await posts.write({id,kind,action,rev,content:data},auth.digest,now)
 if(!saved)fail(409,'conflict')
 return reply(saved)
}
