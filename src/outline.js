import { $, I, btn, esc, main, s, tag } from "./app.js";
import { feature } from "./services/feature";
import { nav } from "./services/navigation";
import { two } from "./space.js";
import { cc, docs } from "./services/model";
import { ccMark } from "./course.js";
// The outline navigates existing DOM nodes. It never rebuilds an answer or a demo.
let outline=null;
function outlineMark(j){
 if(nav.page==='chapter'){
  const m=ccMark(nav.ccIndex,j);
  return (m.note?'<span title="有笔记">'+I('pen','sm')+'</span>':'')+(m.star?'<span class="fav" title="已收藏">'+I('star','sm')+'</span>':'')
 }
 const q=docs[nav.idx].qs[j];
 return (s.grades[q.id]?tag(q):'')+(s.stars[q.id]?'<span class="fav" title="已收藏">'+I('star','sm')+'</span>':'')
}
function updateOutlineMark(j){
 if(!outline)return;
 const mark=outline.buttons[j].querySelector('.tocMark');
 mark.innerHTML=outlineMark(j)
}
function outlineView(){
 const course=nav.page==='chapter',name=course?'本篇目录':'题目目录';
 const items=course?cc.units[nav.ccIndex].sections:docs[nav.idx].qs;
 const rows=items.map((x,j)=>{
  const ref=course?'lesson'+j:'q'+x.id;
  // The bank contains both non-sequential and repeated printed numbers.
  const match=course?null:x.t.match(/^(\d+)[.、]\s*/);
  const num=match?match[1].padStart(2,'0'):two(j+1);
  const label=course?x.title:x.t.slice(match?.[0].length||0);
  return `<button class="tocLink" data-act="locate" data-v="${ref}" aria-controls="${ref}" title="${esc(label)}">
   <span class="tocNo">${num}</span><span class="tocText">${esc(label)}<span class="tocMark">${outlineMark(j)}</span></span></button>`
 }).join('');
 return `<nav class="readToc" aria-label="${name}">
  <div class="tocHead">${I('list')}<b>${name}</b><span class="grow"></span><span class="tocCount"><strong>1</strong> / ${items.length}</span></div>
  <div class="tocFind">${btn('search',I('search','sm')+'搜索学习内容<kbd>Ctrl K</kbd>','tocSearch','','全局搜索')}</div>
  ${btn(course?'ccOutline':'outline',I('list','sm')+'目录','tocAll','','查看完整'+name)}
  <div class="tocItems">${rows}</div>
 </nav>`
}
function outlineParts(section,j){
 const items=[...section.querySelectorAll('h3')];
 if(!items.length)return '';
 return '<div class="tocParts">'+items.map((h,k)=>btn('ccPart',esc(h.textContent),'tocPart',j+'-'+k)).join('')+'</div>'
}
function mountOutline(){
 outline=null;
 const list=$('.tocItems');
 if(!list)return;
 const buttons=[...list.children];
 const targets=buttons.map(b=>document.getElementById(b.dataset.v));
 // Section indices remain stable for notes, favorites and saved positions.
 if(nav.page==='chapter')buttons.forEach((b,j)=>b.insertAdjacentHTML('afterend',outlineParts(targets[j],j)));
 outline={list,buttons,targets,count:$('.tocCount strong'),active:-1,pin:null,top:0};
 measureOutline()
}
function measureOutline(){
 outline.top=parseFloat(getComputedStyle(outline.targets[0]).scrollMarginTop)
}
// Keep scrolling local to the list. scrollIntoView on a sticky link can move the article.
function revealOutline(){
 const {list,buttons,active}=outline;
 const row=buttons[active].getBoundingClientRect(),box=list.getBoundingClientRect();
 if(row.top<box.top||row.height>box.height)list.scrollTop+=row.top-box.top;
 else if(row.bottom>box.bottom)list.scrollTop+=row.bottom-box.bottom;
 if(row.left<box.left)list.scrollLeft+=row.left-box.left;
 else if(row.right>box.right)list.scrollLeft+=row.right-box.right
}
function syncOutline(){
 const o=outline;
 // Near the end several headings may share the same maximum scroll position.
 if(o.pin&&o.pin.y!==scrollY)o.pin=null;
 let j=o.pin?.index;
 if(j==null){
  if(scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-1)j=o.targets.length-1;
  else j=Math.max(0,o.targets.findLastIndex(el=>el.getBoundingClientRect().top<=o.top+10))
 }
 if(o.active!==j){
  o.targets[o.active]?.classList.remove('focused','ccHighlight');
  o.buttons[o.active]?.removeAttribute('aria-current');
  o.active=j;
  o.buttons[j].setAttribute('aria-current','location');
  o.count.textContent=j+1;
  revealOutline()
 }
 return j
}
function locateOutline(target,offset=0){
 const index=outline.targets.indexOf(target);
 if(index<0)return;
 target.scrollIntoView({block:'start',behavior:'instant'});
 if(offset)scrollBy(0,offset);
 outline.pin={index,y:scrollY};
 if(nav.page==='doc'){
  target.classList.add('focused')
 }else{
  target.classList.add('ccHighlight')
 }
}
function refreshOutline(){
 if(!nav.ready||!outline)return;
 measureOutline();
 if(nav.page==='chapter')feature.course.ccScroll();else syncOutline();
 revealOutline()
}
window.addEventListener('resize',refreshOutline);
main.addEventListener('toggle',refreshOutline,true);

export { locateOutline, mountOutline, outline, outlineParts, outlineView, refreshOutline, revealOutline, syncOutline, updateOutlineMark };
