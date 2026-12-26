import {gradeOf, starred, tag} from '../stores/study.js'
import {$, I, btn, esc, main} from '../utils/dom.js'
import { feature } from "../router/feature";
import { nav } from "../router/navigation";
import { docs } from "../stores/content";
import { ccMark } from "../stores/course.js";
// The outline navigates existing DOM nodes. It never rebuilds an answer or a demo.
let outline=null;
export function outlineTop(){return outline?.top||70}
function outlineMark(j){
 if(nav.page==='chapter'){
  const m=ccMark(nav.ccIndex,j);
  return (m.note?'<span title="有笔记">'+I('pen','sm')+'</span>':'')+(m.star?'<span class="fav" title="已收藏">'+I('star','sm')+'</span>':'')
 }
 const q=docs[nav.idx].qs[j];
 return (gradeOf(q)?tag(q):'')+(starred(q)?'<span class="fav" title="已收藏">'+I('star','sm')+'</span>':'')
}
function updateOutlineMark(j){
 if(!outline?.buttons[j])return;
 const mark=outline.buttons[j].querySelector('.tocMark');
 mark.innerHTML=outlineMark(j)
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
 list.querySelectorAll('.tocParts').forEach(row=>row.remove());
 const buttons=[...list.querySelectorAll('.tocLink')];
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
  if(nav.page==='doc'&&scrollY<=0)j=0;
  else if(scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-1)j=o.targets.length-1;
  else{
   // Questions switch at mid-screen. Chapter tools still follow the top section.
   const line=nav.page==='doc'?innerHeight/2:o.top+10;
   j=Math.max(0,o.targets.findLastIndex(el=>el.getBoundingClientRect().top<=line))
  }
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
 // A mid-screen bookmark can have a negative offset. Apply it before the
 // browser clamps the scroll position at the end of a short question list.
 if(offset)scrollBy({top:target.getBoundingClientRect().top-outline.top+offset,behavior:'instant'});
 else target.scrollIntoView({block:'start',behavior:'instant'});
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

export { locateOutline, mountOutline, outline, outlineParts, outlineMark, refreshOutline, revealOutline, syncOutline, updateOutlineMark };
