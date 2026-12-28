import {shallowReactive} from 'vue'
import type {FieldMap, Shell} from '../types/content'
import retired from '../../../content/interview/retired.json'
export type * from '../types/content'

// Historical IDs are valid in backups but are no longer editable questions.
export const mergedIds:Record<string,string[]>=retired.merged
export const retiredIds=new Set([...retired.removed,...Object.values(mergedIds).flat()])

const sheet:Shell=JSON.parse(document.getElementById('catalog')!.textContent!)
export const {docs,pics,cc,alg,art,originals,paths:pathsJSON,integrity}=sheet
// A few source titles include a parenthetical note beyond the catalog name.
export function topicNote({title,name}:{title:string;name:string}){
 const start=title.indexOf(name)
 return start<0?'':title.slice(start+name.length)
}
export const offline=import.meta.env.MODE==='portable'
export const portable:Record<string,unknown>=offline?JSON.parse(document.getElementById('parts')!.textContent!):{}
// Only mutable headings and visible bodies participate in Vue updates.
for(const [i,topic] of docs.entries()){
 topic.qs=topic.qs.map(q=>{
  if(q.parts)q.parts=q.parts.map(part=>shallowReactive(part))
  return shallowReactive(q)
 })
 docs[i]=shallowReactive(topic)
}
for(const [i,unit] of cc.units.entries()){
 unit.sections=unit.sections.map(s=>{
  s.blocks=s.blocks.map(b=>shallowReactive(b))
  return shallowReactive(s)
 })
 cc.units[i]=shallowReactive(unit)
}
for(const q of cc.q){q.answer=['','',''];q.explanation=''}
for(const [i,p] of alg.rows.entries()){
 p.code=p.statement=p.explain=''
 alg.rows[i]=shallowReactive(p)
}
export const fileURL=(path:string):string=>embedded[path]||path
const embedded:FieldMap=offline?JSON.parse(document.getElementById('media')!.textContent!):{}
if(offline){
 document.documentElement.classList.add('canEdit')
 art.lake=fileURL(art.lake)
 art.portraits=art.portraits.map(fileURL)
 for(const key in art.desk)art.desk[key]=fileURL(art.desk[key])
 art.cat=art.cat.map(fileURL)
 art.cover=art.cover.map(fileURL)
 for(const k in pics)pics[k]=fileURL(pics[k])
 const course=portable['course-meta'] as {fig:Record<string,{url:string}>}
 for(const fig of Object.values(course.fig))fig.url=fileURL(fig.url)
 const algo=portable['algo-meta'] as {images:Record<string,[number,number,string]>}
 for(const img of Object.values(algo.images))img[2]=fileURL(img[2])
}
// CSS variables resolve relative URLs at the stylesheet. Resolve against
// the document so the optional panorama is loaded from media/, not assets/media/.
const lake=offline?art.lake:new URL(art.lake,document.baseURI).href
document.documentElement.style.setProperty('--lake','url("'+lake+'")')
