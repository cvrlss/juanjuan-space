import {docs} from './services/model'
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], root=document.documentElement, main=$('#view'), modal=$('#modal');
const ico={
home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
star:'M12 2.5l3 6.1 6.8 1-4.9 4.8 1.2 6.8L12 18l-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z',
clock:'M3 11a9 9 0 1 1 2.2 7M3 5v6h6M12 7v5l3 2',
stats:'M4 20V10M11 20V4M18 20v-7M2 20h20',left:'M14 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',arr:'M5 12h14m-6-6 6 6-6 6',ne:'M6 18L18 6M7 6h11v11',
side:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16',
search:'M17 10.5a6.9 6.9 0 1 1-13.8 0 6.9 6.9 0 1 1 13.8 0M15 15l6 6',
moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
settings:'M9.5 3l.5-1h4l.9 2.6 2 .9 2.6-1 2 3.4-1.9 2.2v3.8l1.9 2.2-2 3.4-2.6-1-2 .9L14 22h-4l-.9-2.6-2-.9-2.6 1-2-3.4 1.9-2.2v-3.8L2.5 7.9l2-3.4 2.6 1 2-.9zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
folder:'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2zM2 9h20',
file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',
book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
shuffle:'M3 6h2q3 0 5 4l3.5 5.5Q15 18 18 18h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m4-6q2-3 5-3h3m-3-3 3 3-3 3',
list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
code:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
chat:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2M7 9h10M7 13h6',
nodes:'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4',
users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 5-4h4q5 0 5 4v2M17 4a4 4 0 0 1 0 8m1 3q4 0 4 5',
spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2v6m-3-3h6',
plug:'M7 4l4 4-4 4-4-4zM17 12l4 4-4 4-4-4zM9 10l6 4M3 4l2 2m14 12 2 2M15 6l4-4M5 22l4-4',
bolt:'M14 2L4 14h7l-1 8 10-13h-7z',db:'M3 6a9 3.5 0 1 0 18 0A9 3.5 0 1 0 3 6M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
terminal:'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',coffee:'M3 8h14v6q0 5-5 5H8q-5 0-5-5zM17 9h2a3 3 0 1 1 0 6h-2M6 2v2m4-2v2m4-2v2',
close:'M5 5l14 14M19 5L5 19',eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
collapse:'M7 3l5 5 5-5M7 21l5-5 5 5',check:'M3 12l6 6L21 5',save:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',upload:'M3 15v5h18v-5M12 15V3m-5 5 5-5 5 5',top:'M5 4h14M12 21V8m-6 6 6-6 6 6'
};
const I=(n,s='')=>`<svg class="i ${s}" aria-hidden="true" viewBox="0 0 24 24"><path d="${ico[n]}"/></svg>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,text,cls='',val='',tip='')=>`<button class="${cls}" data-act="${action}" data-v="${esc(val)}" ${tip?'aria-label="'+esc(tip)+'" title="'+esc(tip)+'"':''}>${text}</button>`;
const icon=(a,i,t,v='',c='')=>btn(a,I(i),'icon '+c,v,t);
const colors=['#3975f9','#895bea','#10ab87','#ef9031','#6366ea','#139ec5','#de6d9e','#3b7cf5','#e59a1b','#22a982'];
const icons='layers code chip chat nodes users spark plug bolt search terminal coffee layers chip nodes code db layers db spark chat nodes layers plug terminal nodes terminal chat bolt'.split(' ');
const tile=d=>`<span class="tile" style="--color:${colors[d.i%10]}">${I(icons[d.i])}</span>`;
const temp=document.createElement('div');
function txt(h){temp.innerHTML=h;return temp.textContent.trim()}
const questions=docs.flatMap((d,i)=>{d.i=i;d.intro??='';d.text=txt(d.intro||"");return d.qs.map((q,j)=>Object.assign(q,{a:'',i,j,body:txt(q.a||'')}))});
const byId=Object.fromEntries(questions.map(q=>[q.id,q]));
const labels=['未学习','未掌握','模糊','已掌握'], tones=['muted','red','orange','green'];
const OLD='zhizhan.v1.28',KEY='zhizhan.study.v2', initial={grades:{},stars:{},seen:{},last:'',dark:true,size:16,list:false,recite:false,offset:0};
let s=structuredClone(initial),ok=true;
function valid(x){
 if(!x||typeof x!=='object'||!x.grades||!x.stars||!x.seen)throw Error();
 const a=structuredClone(initial);
 for(const q of questions){const id=q.id;if([1,2,3].includes(x.grades[id]))a.grades[id]=x.grades[id];for(const key of ['stars','seen'])if(x[key][id]===true)a[key][id]=true}
 if(typeof x.last==='string'&&Object.hasOwn(byId,x.last))a.last=x.last;
 for(const key of ['dark','list','recite'])a[key]=x[key]===true;
 if([15,16,17,18,19,20].includes(x.size))a.size=x.size;
 a.offset=Number.isFinite(x.offset)?Math.max(-5000,Math.min(50000,x.offset)):0;return a
}
try{const x=localStorage.getItem(KEY)||localStorage.getItem(OLD);if(x)s=valid(JSON.parse(x));localStorage.setItem(KEY,JSON.stringify(s))}catch{ok=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));ok=true}catch{ok=false;toast('无法保存到浏览器，请在设置中导出进度')}}
let timer;function toast(t){const el=$('#toast');clearTimeout(timer);el.textContent=t;el.className='show';timer=setTimeout(()=>el.className='',2300)}
const count=(qs,n)=>qs.filter(q=>(s.grades[q.id]||0)===n).length;
const done=d=>count(d.qs,3);
const ratio=(n,l)=>n===l?100:Math.floor(n*100/l);
const track=p=>`<div class="track"><i style="width:${p}%"></i></div>`;
const favs=()=>questions.filter(q=>s.stars[q.id]);
const revisit=()=>questions.filter(q=>[1,2].includes(s.grades[q.id]));
const pages={algo:'算法',algoTask:'算法练习',course:'Claude Code 源码解析',chapter:'Claude Code 源码解析',home:'学习首页',bank:'八股题库',journal:'学习足迹',module:'学习模块',entry:'学习内容',drill:'卡片练习',star:'我的收藏',clock:'待复习',stats:'学习进度',quiz:'随机抽题'};
const bankCategories=['后端','Agent'];
function theme(){root.classList.toggle('dark',s.dark);root.style.setProperty('--read',s.size+'px')}

export {$, all, root, main, modal, ico, I, esc, btn, icon, colors, icons, tile, txt, questions, byId, labels, tones, OLD, KEY, s, ok, valid, save, toast, count, done, ratio, track, favs, revisit, pages, bankCategories, theme}
