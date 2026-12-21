import {computed} from 'vue'
import {docs,type Question} from '../stores/content'
import {bookFields,edition,reviewHTML} from './editor.js'
import {formatDocument} from '../utils/formatDocument'
import '../styles/reading.css'

// Rotate once per card with callouts. Collapsing an answer doesn't affect
// other cards, and the editor retains each block's original semantic class.
const palette=['violet','teal','apricot','blue']
const accents=docs.map((topic,index)=>computed(()=>{
 let next=index
 return topic.qs.map(q=>(q.parts||[q]).some(p=>/<aside\b/i.test(p.a))
  ?palette[next++%palette.length]:undefined)
}))
export function cardAccent(q:Question){return accents[q.i].value[q.j]}

// The original field stays authoritative for search, export, diffs and drafts.
// Respect the author's layout for published changes and personal overrides.
export function reading(key:string,raw:string,part='body'){
 const field=bookFields.get(key)?.fields[part]
 const html=field?.review?reviewHTML(raw):raw
 if(!field||raw!==field.text||edition[key]?.[part]!=null)return html
 return formatDocument(html,key)
}
