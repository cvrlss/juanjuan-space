// Prove the display transformation preserves every text character, including
// whitespace, after serialization and reparsing by a real browser.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
async function checkFormat(browser){
 const dir='backend/public/data',rows={}
 for(const file of fs.readdirSync(dir)){
  if(/^(?:bank-\d+|course-\d+|algo-\d+|review)\..+\.json$/.test(file))
   Object.assign(rows,JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')))
 }
 const p=await browser.newPage()
 try{
  const script=require('esbuild').buildSync({
   entryPoints:['frontend/src/utils/formatDocument.ts'],bundle:true,format:'iife',
   globalName:'layout',write:false
  }).outputFiles[0].text
  await p.addScriptTag({content:script})
  const stats=await p.evaluate(data=>{
   const counts={},repeat=[],errors=[]
   const parse=html=>{
    const t=document.createElement('template')
    t.innerHTML=html
    return t.content
   }
   const protectedNodes=root=>JSON.stringify(
    [...root.querySelectorAll('img,pre,a,table,h1,h2,h3,h4,hr')].map(n=>
     [n.tagName,n.textContent,n.matches('img,pre,a')?n.outerHTML:'']))
   const codeNodes=root=>[...root.querySelectorAll('code')].map(n=>n.outerHTML)
   const para=document.createElement('p')
   for(const [key,row] of Object.entries(data)){
    const type=key[0]
    counts[type]=(counts[type]||0)+1
    for(const [part,value] of Object.entries(row)){
     if(part==='heading'||typeof value!=='string'||!value)continue
     if(type==='j'){
      if(layout.formatDocument(value,key)!==value)errors.push(key+' Java')
      continue
     }
     const html=type==='r'?value.split('\n').map(t=>{para.textContent=t;return para.outerHTML}).join(''):value
     const formatted=layout.formatDocument(html,key)
     const original=parse(html),result=parse(formatted)
     if(original.textContent!==result.textContent)errors.push(key+' '+part+' text')
     if(protectedNodes(original)!==protectedNodes(result))errors.push(key+' protected')
     const codes=codeNodes(result)
     for(const c of codeNodes(original)){
      const index=codes.indexOf(c)
      if(index===-1){errors.push(key+' code');break}
      codes.splice(0,index+1)
     }
     if(result.querySelector('strong strong,code code,ul>p,ol>p'))errors.push(key+' nested')
     if(layout.formatDocument(formatted,key)!==formatted)repeat.push(key+'/'+part)
    }
   }
   const sample=parse(layout.formatDocument('<aside><ul><li>查询：<ul><li>执行计划：用 EXPLAIN 查看。</li></ul></li></ul></aside>','q16-99'))
   if(sample.querySelector('aside>p>strong')?.textContent!=='查询：'||
      sample.querySelector('li>strong')?.textContent!=='执行计划'||
      sample.querySelector('li>code')?.textContent!=='EXPLAIN')errors.push('template')
   return {counts,repeat:repeat.slice(0,12),errors:errors.slice(0,12)}
  },rows)
  for(const type of 'qdsrazj')assert(stats.counts[type]>0,'Missing document group '+type)
  assert.deepEqual(stats.errors,[])
  assert.deepEqual(stats.repeat,[])
  console.log('Passed: document text, code, links, media, layout stability',stats.counts)
 }finally{await p.close()}
}
module.exports=checkFormat
if(require.main===module){
 const {chromium}=require('./browse.cjs')
 ;(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true})
  try{await checkFormat(b)}finally{await b.close()}
 })().catch(e=>{console.error(e);process.exitCode=1})
}
