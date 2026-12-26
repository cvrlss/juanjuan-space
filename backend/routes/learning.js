import {reply,parse,fail} from '../middleware/http.js'

import {learningLimit as limit,validPlace} from '../services/learningSchema.js'

// Only the single site owner has a private workspace. No caller-provided account ID.
const allowed=/^(?:position|place\/\d{1,4}|title|(?:grades|stars|seen)\/\d+-\d+|log\/[\w:-]+\/\d{4}-\d\d-\d\d|(?:plan|module)\/[a-f0-9-]{36}|item\/[a-f0-9-]{36}\/[a-f0-9-]{36}|algo\/\d+\/(?:grade|star|note|solution)|course\/\d+\/(?:position|star|done|\d+\/(?:star|note)))$/
function validRecord(key,v){
 if(v===null)return true
 const [kind,id,field]=key.split('/')
 const text=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n
 if(kind==='place')return validPlace(v)
 if(kind==='position')return Array.isArray(v)&&v.length===2&&/^\d+-\d+$/.test(v[0])&&Number.isFinite(v[1])
 if(kind==='title')return text(v,18)
 if(kind==='log')return Number.isSafeInteger(v)&&v>=0
 if(kind==='grades'||field==='grade')return [1,2,3].includes(v)
 if(kind==='seen'||kind==='stars'||key.endsWith('/star')||field==='done')return v===true
 if(key.endsWith('/note'))return text(v,kind==='algo'?100000:25000)
 if(typeof v!=='object'||Array.isArray(v))return false
 if(kind==='course')return Object.values(v).every(Number.isFinite)
 if(kind==='algo')return text(v.body,260000)
 if(kind==='module')return v.id===id&&text(v.name,30)
 if(kind==='plan')return v.id===id&&text(v.title,100)&&typeof v.done==='boolean'&&/^\d{4}-\d\d-\d\d$/.test(v.day)
 return kind==='item'&&v.id===field&&text(v.title,300)&&text(v.body,4000000)&&['note','card','link'].includes(v.kind)
}

export async function learning({auth,req,params,personal,now}){
 await auth.requireOwner()
 if(req.method==='GET'){
  const since=Number(params.get('since')??-1)
  if(!Number.isSafeInteger(since))fail(400,'format')
  const row=await personal.read(since)
  const records=row?.records?JSON.parse(row.records):row?undefined:{}
  const initial=records?.initial
  if(records)delete records.initial
  return reply({rev:row?.rev??0,records,initial})
 }
 const {rev,patch,source}=await parse(req,limit+50000)
 if(!Number.isSafeInteger(rev)||rev<0||!patch||typeof patch!=='object'||Array.isArray(patch)||(!source&&!Object.keys(patch).length))fail(400,'format')
 const row=await personal.read(-1)
 if((row?.rev??0)!==rev)fail(409,'conflict')
 const records=row?JSON.parse(row.records):{}
 // Save the initial import and its receipt in one conditional D1 write.
 if(source!==undefined){
  if(typeof source!=='string'||!/^[a-f0-9-]{36}$/.test(source))fail(400,'format')
  const initial=records.initial??=[]
  if(initial.includes(source)||initial.length>=2)fail(409,'conflict')
  initial.push(source)
 }
 for(const [key,value] of Object.entries(patch)){
  if(key.length>120||!allowed.test(key)||!validRecord(key,value))fail(400,'format')
  if(value===null)delete records[key]
  else records[key]=value
 }
 const data=JSON.stringify(records)
 if(new TextEncoder().encode(data).length>limit)fail(413,'size')
 const saved=await personal.save(rev,data,auth.digest,now)
 if(!saved)fail(409,'conflict')
 return reply({rev:saved.rev})
}
