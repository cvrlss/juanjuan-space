import {offline,pathsJSON,type Edits} from '../stores/content'
import {dayKey} from '../stores/workspace.js'
const encode=(x:unknown)=>JSON.stringify(x).replaceAll('<','\\u003c')
async function embedMedia(paths:string[]){
 const images:Record<string,string>={}
 async function next(){
  while(paths.length){
   const path=paths.pop()!
   const response=await fetch(path,{mode:'same-origin',cache:'force-cache'})
   if(!response.ok)throw Error()
   const blob=await response.blob()
   if(!blob.type.startsWith('image/'))throw Error()
   images[path]=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result as string)
    reader.onerror=reject
    reader.readAsDataURL(blob)
   })
  }
 }
 await Promise.all(Array.from({length:6},next))
 return images
}
export async function exportEdition(data:Edits){
 const parts:string[]=[]
 if(offline){
  // Reuse only the immutable template and bundled data. Never serialize live page content.
  const template=JSON.parse(document.getElementById('source-shell')!.textContent!)
  for(const part of template){
   if(typeof part==='string')parts.push(part)
   else parts.push(part.id==='edition'?encode(data):document.getElementById(part.id)!.textContent!)
  }
 }else{
  const response=await fetch(pathsJSON.portable,{mode:'same-origin'})
  if(!response.ok)throw Error()
  const {template,fields,paths}=await response.json()
  fields.edition=encode(data)
  fields.media=encode(await embedMedia(paths))
  for(const part of template)parts.push(typeof part==='string'?part:fields[part.id])
 }
 const url=URL.createObjectURL(new Blob(parts,{type:'text/html;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url;a.download='卷卷空间-修订版-'+dayKey()+'.html';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}