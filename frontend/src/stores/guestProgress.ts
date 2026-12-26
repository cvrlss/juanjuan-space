import type {Progress,TopicPlace} from '../types/content'

const preferences='jj.guest.preferences.v1'
const prefNames=['dark','size','list','recite'] as const
type Preferences=Pick<Progress,typeof prefNames[number]>
const device=({dark,size,list,recite}:Progress):Preferences=>({dark,size,list,recite})
type Validate=(input:unknown)=>Progress
const snapshot=(data:Progress):Progress=>JSON.parse(JSON.stringify(data))
const equal=(a:unknown,b:unknown)=>a===b||JSON.stringify(a)===JSON.stringify(b)

// A background reader can be several edits behind the active tab. Only
// fields changed in THIS tab are allowed to overwrite the latest snapshot.
function applyDelta<T extends number|boolean|TopicPlace>(latest:Record<string,T>,before:Record<string,T>,after:Record<string,T>){
 for(const id of new Set([...Object.keys(before),...Object.keys(after)])){
  if(equal(before[id],after[id]))continue
  if(Object.hasOwn(after,id))latest[id]=after[id]
  else delete latest[id]
 }
}

export function guestProgress(data:Progress,key:string,old:string,valid:Validate){
 let previous=snapshot(data)
 function load(){
  const raw=localStorage.getItem(key)||localStorage.getItem(old)
  const prefs=localStorage.getItem(preferences)
  const progress=valid(raw?JSON.parse(raw):{grades:{},stars:{},seen:{}})
  if(prefs)Object.assign(progress,device(valid({...progress,...JSON.parse(prefs)})))
  return progress
 }
 function accept(next:Progress){
  // Preserve object references on scroll when only the cursor moved.
  for(const k of ['stars','seen','grades','positions'] as const){
   if(equal(data[k],next[k]))Object.assign(next,{[k]:data[k]})
  }
  Object.assign(data,next)
  previous=snapshot(next)
 }
 function init(){
  const next=load()
  accept(next)
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(next))
 }
 function persist(replace=false){
  const prefs=device(data)
  if(replace||!equal(prefs,device(previous)))localStorage.setItem(preferences,JSON.stringify(prefs))
  const positionChanged=previous.last!==data.last||previous.offset!==data.offset
  if(!replace&&!positionChanged&&(['grades','stars','seen','positions'] as const).every(k=>equal(previous[k],data[k]))){
   Object.assign(previous,prefs)
   return
  }
  const next=replace?snapshot(data):load()
  if(!replace){
   applyDelta(next.stars,previous.stars,data.stars)
   applyDelta(next.grades,previous.grades,data.grades)
   applyDelta(next.seen,previous.seen,data.seen)
   applyDelta(next.positions,previous.positions,data.positions)
   if(positionChanged)Object.assign(next,{last:data.last,offset:data.offset})
  }
  // Existing offline editions still know how to read this key. Appearance
  // changes alone no longer rewrite study marks or the reading cursor.
  localStorage.setItem(key,JSON.stringify(next))
  accept(next)
 }
 function receive(event:StorageEvent){
  if(event.storageArea!==localStorage||!(event.key===key||event.key===preferences))return false
  const next=load()
  const changed=next.dark!==data.dark||next.size!==data.size
  accept(next)
  return changed
 }
 return {init,persist,receive}
}
