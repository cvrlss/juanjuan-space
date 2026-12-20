import {reactive} from 'vue'
import {docs} from './content'
import {root,txt,toast} from '../utils/dom.js'
const questions=docs.flatMap((d,i)=>{d.i=i;d.intro??='';d.text=txt(d.intro||"");return d.qs.map((q,j)=>Object.assign(q,{a:'',i,j,body:txt(q.a||'')}))});
const byId=Object.fromEntries(questions.map(q=>[q.id,q]));
const labels=['未学习','未掌握','模糊','已掌握'], tones=['muted','red','orange','green'];
const OLD='zhizhan.v1.28',KEY='zhizhan.study.v2', initial={grades:{},stars:{},seen:{},last:'',dark:true,size:16,list:false,recite:false,offset:0};
/** @type {import('../types/content').Progress} */
const s=reactive(structuredClone(initial))
let ok=true;
function valid(x){
 if(!x||typeof x!=='object'||!x.grades||!x.stars||!x.seen)throw Error();
 const a=structuredClone(initial);
 for(const q of questions){const id=q.id;if([1,2,3].includes(x.grades[id]))a.grades[id]=x.grades[id];for(const key of ['stars','seen'])if(x[key][id]===true)a[key][id]=true}
 if(typeof x.last==='string'&&Object.hasOwn(byId,x.last))a.last=x.last;
 for(const key of ['dark','list','recite'])a[key]=x[key]===true;
 if([15,16,17,18,19,20].includes(x.size))a.size=x.size;
 a.offset=Number.isFinite(x.offset)?Math.max(-5000,Math.min(50000,x.offset)):0;return a
}
try{const x=localStorage.getItem(KEY)||localStorage.getItem(OLD);if(x)Object.assign(s,valid(JSON.parse(x)));localStorage.setItem(KEY,JSON.stringify(s))}catch{ok=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));ok=true}catch{ok=false;toast('无法保存到浏览器，请在设置中导出进度')}}
const count=(qs,n)=>qs.filter(q=>(s.grades[q.id]||0)===n).length;
const done=d=>count(d.qs,3);
const ratio=(n,l)=>n===l?100:Math.floor(n*100/l);
const favs=()=>questions.filter(q=>s.stars[q.id]);
const revisit=()=>questions.filter(q=>[1,2].includes(s.grades[q.id]));
const pages={algo:'算法',algoTask:'算法练习',course:'Claude Code 源码解析',chapter:'Claude Code 源码解析',home:'学习首页',bank:'八股题库',journal:'学习足迹',module:'学习模块',entry:'学习内容',drill:'卡片练习',star:'我的收藏',clock:'待复习',stats:'学习进度',quiz:'随机抽题'};
const bankCategories=['后端','Agent'];
function theme(){root.classList.toggle('dark',s.dark);root.style.setProperty('--read',s.size+'px')}

const tag=q=>`<small style="color:var(--${tones[s.grades[q.id]||0]})">${labels[s.grades[q.id]||0]}</small>`;
export {tag, questions, byId, labels, tones, OLD, KEY, s, ok, valid, save, count, done, ratio, favs, revisit, pages, bankCategories, theme}
