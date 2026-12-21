import {profile} from './profile.js'
import {reactive} from 'vue'
import {docs} from './content'
import {root,txt,toast} from '../utils/dom.js'
// Reading and progress use cards. Publishing and legacy backups use the
// permanent source IDs, including follow-up questions in the same card.
const byId=Object.create(null),sourceById=Object.create(null)
const questions=docs.flatMap((d,i)=>{
 d.i=i;d.intro??='';d.text=txt(d.intro)
 return d.qs.map((q,j)=>{
  Object.assign(q,{i,j})
  for(const part of q.parts||[q]){
   Object.assign(part,{i,j,a:'',body:''})
   byId[part.id]=q
   sourceById[part.id]=part
  }
  return q
 })
})
const labels=['未学习','未掌握','模糊','已掌握'], tones=['muted','red','orange','green'];
const OLD='zhizhan.v1.28',KEY='zhizhan.study.v2', initial={grades:{},stars:{},seen:{},last:'',dark:true,size:16,list:false,recite:false,offset:0};
/** @type {import('../types/content').Progress} */
const s=reactive(structuredClone(initial))
let ok=true;
function valid(x){
 if(!x||typeof x!=='object'||!x.grades||!x.stars||!x.seen)throw Error();
 const a=structuredClone(initial);
 for(const id of Object.keys(sourceById)){if([1,2,3].includes(x.grades[id]))a.grades[id]=x.grades[id];for(const key of ['stars','seen'])if(x[key][id]===true)a[key][id]=true}
 if(typeof x.last==='string'&&Object.hasOwn(byId,x.last))a.last=byId[x.last].id;
 for(const key of ['dark','list','recite'])a[key]=x[key]===true;
 if([15,16,17,18,19,20].includes(x.size))a.size=x.size;
 a.offset=Number.isFinite(x.offset)?Math.max(-5000,Math.min(50000,x.offset)):0;return a
}
try{const x=localStorage.getItem(KEY)||localStorage.getItem(OLD);if(x)Object.assign(s,valid(JSON.parse(x)));localStorage.setItem(KEY,JSON.stringify(s))}catch{ok=false}
function save(){try{
 if(profile.save)profile.save(s)
 else localStorage.setItem(KEY,JSON.stringify(s))
 ok=true
}catch{ok=false;toast('无法保存到浏览器，请在设置中导出进度')}}
// Read every old mark without rewriting the stored records. An explicit
// action on a merged card supersedes the individual marks on its parts.
const starred=q=>q.parts?q.parts.some(p=>s.stars[p.id]):!!s.stars[q.id]
const seen=q=>q.parts?q.parts.some(p=>s.seen[p.id]):!!s.seen[q.id]
function gradeOf(q){
 if(!q.parts)return s.grades[q.id]||0
 const marked=q.parts.map(p=>s.grades[p.id]).filter(Boolean)
 return marked.length?Math.min(...marked):0
}
function setMark(q,field,value){
 for(const part of q.parts||[q])delete s[field][part.id]
 if(value)s[field][q.id]=value
}
const count=(qs,n)=>qs.filter(q=>gradeOf(q)===n).length;
const done=d=>count(d.qs,3);
const ratio=(n,l)=>n===l?100:Math.floor(n*100/l);
const favs=()=>questions.filter(starred);
const revisit=()=>questions.filter(q=>[1,2].includes(gradeOf(q)));
const pages={algo:'算法',algoTask:'算法练习',course:'Claude Code 源码解析',chapter:'Claude Code 源码解析',home:'学习首页',bank:'八股题库',journal:'学习足迹',module:'学习模块',entry:'学习内容',drill:'卡片练习',star:'我的收藏',clock:'待复习',stats:'学习进度',quiz:'随机抽题'};
const bankCategories=['后端','Agent'];
function theme(){root.classList.toggle('dark',s.dark);root.style.setProperty('--read',s.size+'px')}

const tag=q=>`<small style="color:var(--${tones[gradeOf(q)]})">${labels[gradeOf(q)]}</small>`;
export {tag, questions, byId, sourceById, starred, seen, gradeOf, setMark, labels, tones, OLD, KEY, s, ok, valid, save, count, done, ratio, favs, revisit, pages, bankCategories, theme}
