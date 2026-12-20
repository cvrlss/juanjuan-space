export type FieldMap = Record<string,string>
export type Edits = Record<string,FieldMap>
export interface Workspace {
 title:string; compact:boolean; lake?:boolean; still?:boolean
 mods:Array<{id:string;name:string;items:Array<{id:string;title:string;body:string}>}>
 log:Array<{id:string;time:number}>
 plans:Array<{id:string;title:string;day:string;done:boolean;read?:string}>
 edits?:Edits
}
export type Section = {uid:number; title:string; blocks:Array<{key:string;html?:string;cap?:string;img?:number}>}
export type Question = {id:string; t:string; h?:string; heading?:string; a:string; i:number; j:number; body:string}
export type Topic = {title:string; name:string; i:number; cat:string; intro:string; qs:Question[]}
export type Algorithm = {id:number;title:string;topic:string;onlyTop?:boolean;tags:string[];slug:string;statement:string;code:string;explain:string}
interface Shell {
  docs:Topic[];pics:FieldMap; originals:FieldMap;art:{cover:string[];cat:string[];lake:string}
  cc:{units:Array<{title:string;sections:Section[]}>; q:Array<{id:number; title:string; keys?:string;answer:string[];topic:number;explanation:string}>}
  alg:{rows:Algorithm[]}
  paths:FieldMap;integrity:FieldMap
}
const sheet:Shell=JSON.parse(document.getElementById('catalog')!.textContent!)
export const {docs,pics,cc,alg,art,originals,paths:pathsJSON,integrity}=sheet
export const offline=import.meta.env.MODE==='portable'
export const portable:Record<string,unknown>=offline?JSON.parse(document.getElementById('parts')!.textContent!):{}
for(const q of cc.q){q.answer=['','',''];q.explanation=''}
for(const p of alg.rows){p.code=p.statement=p.explain=''}
export const fileURL=(path:string):string=>embedded[path]||path
const embedded:FieldMap=offline?JSON.parse(document.getElementById('media')!.textContent!):{}
if(offline){
 document.documentElement.classList.add('canEdit')
 art.lake=fileURL(art.lake)
 art.cat=art.cat.map(fileURL)
 art.cover=art.cover.map(fileURL)
 for(const k in pics)pics[k]=fileURL(pics[k])
 const course=portable['course-meta'] as {fig:Record<string,{url:string}>}
 for(const fig of Object.values(course.fig))fig.url=fileURL(fig.url)
 const algo=portable['algo-meta'] as {images:Record<string,[number,number,string]>}
 for(const img of Object.values(algo.images))img[2]=fileURL(img[2])
}
document.documentElement.style.setProperty('--lake','url("'+art.lake+'")')
