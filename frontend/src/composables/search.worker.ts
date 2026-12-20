import {match} from '../utils/match'
import type {Edits} from '../stores/content'
let index:Promise<Edits>|undefined
self.onmessage=async({data})=>{
 const {id,rows,query,url,changes}=data
 try{
  index??=fetch(url,{cache:'force-cache',mode:'same-origin'}).then(r=>{if(!r.ok)throw Error();return r.json()})
  self.postMessage({id,hits:match(rows,query,await index,changes)})
 }catch{index=undefined;self.postMessage({id,error:true})}
}