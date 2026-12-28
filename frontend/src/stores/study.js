import {profile} from './profile.js'
import {guestProgress} from './guestProgress'
import {validPlace} from '../../../backend/services/learningSchema.js'
import {arrange} from '../../../backend/services/structure.js'
import {reactive,shallowReactive} from 'vue'
import {docs,mergedIds,retiredIds} from './content'
import {root,txt,toast} from '../utils/dom.js'
// Reading and progress use cards. Publishing and legacy backups use the
// permanent source IDs, including follow-up questions in the same card.
const byId=Object.create(null),sourceById=Object.create(null)
function indexMerged(card){
 for(const id of mergedIds[card.id]||[])byId[id]=card
}
// The card keeps its bookmark ID. The remaining source owns both editable fields.
function promote({id,i,j,section,parts},title){
 const prefix=(j+1)+'. '
 return {id,i,j,section,parts,primary:true,groupTitle:title.replace(/^\d+[.、]\s*/,''),
  get t(){return parts[0].t.startsWith(prefix)?parts[0].t:prefix+parts[0].t}}
}
const questions=shallowReactive(docs.flatMap((d,i)=>{
 d.i=i;d.intro??='';d.text=txt(d.intro)
 return d.qs.map((q,j)=>{
  Object.assign(q,{i,j})
  if(q.parts?.length===1)q=d.qs[j]=promote(q,q.parts[0].t)
  for(const part of q.parts||[q]){
   Object.assign(part,{i,j,a:'',body:''})
   byId[part.id]=q
   sourceById[part.id]=part
  }
  indexMerged(q)
  return q
 })
}))
const builtIn=docs.map(d=>d.qs)
export const plans=new Map()
export const customId=id=>/^\d+-[1-9]\d{6,}$/.test(id)
// Project each topic from stable sources. Numbering belongs to the view only.
export function installPlan(i,rev,plan){
 const original=builtIn[i],topic=docs[i],sections=new Map(),roots=new Map()
 let section
 const base=original.map(q=>{
  if(q.section)section=q.section
  sections.set(q.id,section)
  roots.set(q.id,q)
  return [q.id,q.parts?.map(p=>p.id)||[]]
 })
 const layout=arrange(base,plan)
 for(const [id,card] of Object.entries(byId))if(card.i===i)delete byId[id]
 const added=[]
 function source(id,j){
  if(!sourceById[id]){
   if(!customId(id)||!id.startsWith(i+'-'))throw Error('Invalid question')
   sourceById[id]=shallowReactive({id,i,t:'',a:'',body:'',custom:true})
   added.push(sourceById[id])
  }
  sourceById[id].j=j
  return sourceById[id]
 }
 section=undefined
 topic.qs=layout.map(({id,parts,standalone,promoted,section:anchor},j)=>{
  const root=standalone?source(id,j):roots.get(id)
  const followups=parts.map(pid=>source(pid,j))
  const numbered=t=>(j+1)+'. '+(root.custom?t:t.replace(/^\d+[.、]\s*/,''))
  let card={id,i,j,primary:standalone,
   get t(){return numbered(root.t)},
   get h(){return root.h?.replace(/^(<span[^>]*>)?\d+(?=[.、])/,(_,tag)=>(tag||'')+(j+1))},
   get toc(){return root.toc?numbered(root.toc):undefined},
   get a(){return root.a},
   get body(){return root.body}
  }
  const label=sections.get(anchor)
  if(label!==section)card.section=label
  section=label
  if(followups.length)card.parts=standalone?[root,...followups]:followups
  if(promoted)card=promote(card,root.groupTitle||root.t)
  byId[id]=card
  for(const p of followups)byId[p.id]=card
  indexMerged(card)
  return card
 })
 questions.splice(0,questions.length,...docs.flatMap(d=>d.qs))
 plans.set(i,{rev,plan})
 if(s.last&&!byId[s.last]&&(sourceById[s.last]?.i===i||customId(s.last)&&s.last.startsWith(i+'-'))){
  s.last=topic.qs[0]?.id||'';s.offset=0
 }
 return added
}
const labels=['未学习','未掌握','模糊','已掌握'], tones=['muted','red','orange','green'];
const OLD='zhizhan.v1.28',KEY='zhizhan.study.v2', initial={positions:{},grades:{},stars:{},seen:{},last:'',dark:false,size:16,list:false,recite:false,offset:0};
/** @type {import('../types/content').Progress} */
const s=reactive(structuredClone(initial))
let ok=true;
function valid(x){
 if(!x||typeof x!=='object'||!x.grades||!x.stars||!x.seen)throw Error();
 const a=structuredClone(initial);
 const ids=new Set([...Object.keys(sourceById),...retiredIds,...['grades','stars','seen'].flatMap(k=>Object.keys(x[k]).filter(customId))])
 for(const id of ids){if([1,2,3].includes(x.grades[id]))a.grades[id]=x.grades[id];for(const key of ['stars','seen'])if(x[key][id]===true)a[key][id]=true}
 if(typeof x.last==='string'&&Object.hasOwn(byId,x.last))a.last=byId[x.last].id;
 else if(typeof x.last==='string'&&customId(x.last)&&!plans.has(Number(x.last.split('-')[0])))a.last=x.last
 for(const key of ['dark','list','recite'])a[key]=x[key]===true;
 if([15,16,17,18,19,20].includes(x.size))a.size=x.size;
 a.offset=Number.isFinite(x.offset)?Math.max(-5000,Math.min(50000,x.offset)):0
 for(const [i,place] of Object.entries(x.positions||{})){
  if(!/^\d+$/.test(i)||!docs[i]||!validPlace(place))continue
  const mapped=byId[place.id]
  if(mapped&&mapped.i!==Number(i))continue
  if(!mapped&&!sourceById[place.id]&&!(customId(place.id)&&place.id.startsWith(i+'-')))continue
  a.positions[i]={...place,id:mapped?.id||place.id}
 }
 // Old backups carry just the last global bookmark. Never infer positions
 // for other topics from a list of articles the reader merely opened.
 const i=byId[a.last]?.i??(a.last?Number(a.last.split('-')[0]):-1)
 if(a.last&&docs[i]&&a.positions[i]?.id!==a.last)a.positions[i]={id:a.last,offset:a.offset}
 return a
}
const guest=guestProgress(s,KEY,OLD,valid)
try{guest.init()}catch{ok=false}
window.addEventListener('storage',event=>{
 if(profile.save)return
 try{if(guest.receive(event))theme()}catch{ok=false}
})
function save(replace=false){try{
 if(profile.save)profile.save(s)
 else guest.persist(replace)
 ok=true
}catch{ok=false;toast('无法保存到浏览器，请在设置中导出进度')}}
// Read every old mark without rewriting the stored records. An explicit
// action on a merged card supersedes the individual marks on its parts.
const otherIds=q=>[...(mergedIds[q.id]||[]),...(q.parts?.map(p=>p.id)||[])]
const starred=q=>!!s.stars[q.id]||otherIds(q).some(id=>s.stars[id])
const seen=q=>!!s.seen[q.id]||otherIds(q).some(id=>s.seen[id])
function gradeOf(q){
 if(!q.parts&&!mergedIds[q.id])return s.grades[q.id]||0
 const marked=[s.grades[q.id],...otherIds(q).map(id=>s.grades[id])].filter(Boolean)
 return marked.length?Math.min(...marked):0
}
function setMark(q,field,value){
 delete s[field][q.id]
 for(const id of otherIds(q))delete s[field][id]
 if(value)s[field][q.id]=value
}
const count=(qs,n)=>qs.filter(q=>gradeOf(q)===n).length;
const done=d=>count(d.qs,3);
const ratio=(n,l)=>!l?0:n===l?100:Math.floor(n*100/l);
const favs=()=>questions.filter(starred);
const revisit=()=>questions.filter(q=>[1,2].includes(gradeOf(q)));
const pages={portal:'个人空间',essays:'随笔',projects:'我的项目',notes:'私人笔记',algo:'算法',algoTask:'算法练习',course:'Claude Code 源码解析',chapter:'Claude Code 源码解析',home:'学习首页',bank:'八股题库',journal:'学习足迹',module:'学习模块',entry:'学习内容',drill:'卡片练习',star:'我的收藏',clock:'待复习',stats:'学习进度',quiz:'随机抽题'};
const bankCategories=['后端','Agent'];
function theme(){root.classList.toggle('dark',s.dark);root.style.setProperty('--read',s.size+'px')}

const tag=q=>`<small style="color:var(--${tones[gradeOf(q)]})">${labels[gradeOf(q)]}</small>`;
export {tag, questions, byId, sourceById, starred, seen, gradeOf, setMark, labels, tones, OLD, KEY, s, ok, valid, save, count, done, ratio, favs, revisit, pages, bankCategories, theme}
