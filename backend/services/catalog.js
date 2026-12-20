import groups from '../groups.json'
import catalog from '../catalog.json'
import {fail} from '../middleware/http.js'

const parts=new Map()
for(const [key,part] of Object.entries(groups)){
 if(!parts.has(part))parts.set(part,[])
 parts.get(part).push(key)
}

export function partKeys(part){
 const keys=parts.get(part)
 if(!keys)fail(404,'route')
 return keys
}
export function checkKey(key){
 if(typeof key!=='string'||!Object.hasOwn(catalog,key))fail(400,'format')
}
export function validateEdit({key,version,fields}){
 checkKey(key)
 if(!Number.isSafeInteger(version)||version<0||!fields||typeof fields!=='object'||Array.isArray(fields))fail(400,'format')
 for(const [part,text] of Object.entries(fields)){
  if(!Object.hasOwn(catalog[key],part)||typeof text!=='string'||text.length>catalog[key][part]||
    (part==='title'&&(!text.trim()||/[\r\n]/.test(text)))||(!text.trim()&&!/^[ds]/.test(key)))fail(400,'format');
 }
}
