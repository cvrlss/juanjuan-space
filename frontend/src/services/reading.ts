import {computed} from 'vue'
import {docs} from '../stores/content'
import {byId} from '../stores/study'
import {bookFields,edition,reviewHTML} from './editor.js'
import {formatDocument} from '../utils/formatDocument'
import '../styles/reading.css'

// Count callouts, not questions. Opening or hiding an answer must not change
// the colors of the remaining cards. Only the active topic is evaluated.
const starts=docs.map((topic,index)=>computed(()=>{
 let next=index
 return topic.qs.map(q=>{
  const start=next
  next+=q.a.match(/<aside\b/gi)?.length??0
  return start
 })
}))

// The original field stays authoritative for search, export, diffs and drafts.
// Respect the author's layout for published changes and personal overrides.
export function reading(key:string,raw:string,part='body'){
 const field=bookFields.get(key)?.fields[part]
 const html=field?.review?reviewHTML(raw):raw
 if(!field||raw!==field.text||edition[key]?.[part]!=null)return html
 const q=key[0]==='q'?byId[key.slice(1)]:null
 return formatDocument(html,key,q?starts[q.i].value[q.j]:undefined)
}
