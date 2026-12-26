import {computed} from 'vue'
import {docs,type Question} from '../stores/content'
import {bookFields,edition} from './fields.js'
import {reviewHTML} from './richText.js'
import {formatDocument} from '../utils/formatDocument'
import '../styles/reading.css'

export const calloutColors:Record<string,string>={info:'violet',color2:'teal',warning:'apricot',extra:'blue'}
const palette=Object.values(calloutColors)
// Old revisions saved the class but had no explicit pick. Default purple was
// also present on untouched boxes, so let those continue rotating.
function legacyPick(key:string,html:string,tone:string){
 const original=bookFields.get(key)?.fields.body.text
 if(html===original&&edition[key]?.body==null)return 0
 return tone==='info'?0:1
}

// Assign the newest explicit picks first. Keep rotation tied to the position
// in the full topic, independent of collapsed answers and mounted DOM nodes.
const accents=docs.map((topic,index)=>computed(()=>{
 const colors:string[]=[],cards:{j:number;rank:number;preferred:string}[]=[]
 let serial=1
 for(const [j,q] of topic.qs.entries()){
  let rank=-1,preferred=''
  for(const part of q.parts||[q]){
   for(const [,tone,pick] of part.a.matchAll(/<aside class="(info|color2|warning|extra)"(?: data-pick="(\d+)")?>/g)){
    const n=pick==null?legacyPick('q'+part.id,part.a,tone):Number(pick)
    if(n>rank){rank=n;preferred=calloutColors[tone]}
   }
  }
  if(rank<0)continue
  serial=Math.max(serial,rank)
  cards.push({j,rank,preferred})
 }
 const assigned:string[]=[]
 const order=cards.map((_,i)=>i).sort((a,b)=>cards[b].rank-cards[a].rank)
 for(const i of order){
  const {j,rank,preferred}=cards[i]
  const free=(color:string)=>color!==assigned[i-1]&&color!==assigned[i+1]
  const choices=palette.map((_,k)=>palette[(index+i+k)%palette.length]).filter(free)
  const color=rank&&free(preferred)?preferred:choices.find(c=>c!==assigned[i-2]&&c!==assigned[i+2])||choices[0]
  assigned[i]=colors[j]=color
 }
 return {colors,serial}
}))
export function cardAccent(q:Question){return accents[q.i].value.colors[q.j]}
export function editorAccent(q:Question,key:string,html:string){
 const {serial}=accents[q.i].value
 return {color:cardAccent(q),serial,legacy:(tone:string)=>legacyPick(key,html,tone)}
}

// The original field stays authoritative for search, export, diffs and drafts.
// Respect the author's layout for published changes and personal overrides.
export function reading(key:string,raw:string,part='body'){
 const field=bookFields.get(key)?.fields[part]
 const html=field?.review?reviewHTML(raw):raw
 if(!field||raw!==field.text||edition[key]?.[part]!=null)return html
 return formatDocument(html,key)
}
