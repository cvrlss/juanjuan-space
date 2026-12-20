import { I, btn, esc, icon } from "./app.js";
import { commit, dayKey, hub } from "./space.js";
import { cc } from "./services/model";
// Claude Code long-form course. States are part of the workspace backup.
const ccTitle='Claude Code 源码解析', ccTopics=['整体架构','Query 主循环','上下文管理与压缩','代码检索','Memory 记忆系统','多 Agent 协作','Skill 实现原理','工程实践','提示词工程','行业观察','面试总结'];
function checkCourse(data,check){
 check(typeof data==='object'&&!Array.isArray(data));
 for(const [id,x] of Object.entries(data)){
  check(/^(?:[0-9]|10)$/.test(id)&&x&&typeof x==='object');
  if(x.marks!=null){
   check(typeof x.marks==='object'&&!Array.isArray(x.marks));
   for(const [j,m] of Object.entries(x.marks)){
    check(/^\d+$/.test(j)&&cc.units[id].sections.some(s=>s.uid===+j)&&m&&typeof m==='object'&&!Array.isArray(m));
    if(m.note!==undefined)check(typeof m.note==='string'&&m.note.length<=25000);
    if(m.star!==undefined)check(typeof m.star==='boolean')
   }
  }
  for(const k of ['pos','section','progress','offset'])if(x[k]!=null)check(Number.isFinite(x[k]));
  for(const k of ['done','star'])if(x[k]!=null)check(typeof x[k]==='boolean')
 }
}
function courseLog(id){return typeof id==='string'&&/^cc:(?:[0-9]|10)$/.test(id)}
function ccState(n){return hub.cc?.[n]||{}}
function ccPatch(n,values){
 return commit(h=>{h.cc??={};h.cc[n]={...h.cc[n],...values}})
}
function ccDone(){return cc.units.filter((u,i)=>ccState(i).done).length}
function ccNext(){
 const l=hub.log.find(x=>courseLog(x.id)),last=l?+l.id.slice(3):0;
 if(!ccState(last).done)return last;
 const next=cc.units.findIndex((u,i)=>i>last&&!ccState(i).done);
 return next>=0?next:Math.max(0,cc.units.findIndex((u,i)=>!ccState(i).done))
}
function ccMark(n,j){return ccState(n).marks?.[cc.units[n].sections[j].uid]||{}}
function ccSetMark(n,j,values){
 return ccPatch(n,{marks:{...ccState(n).marks,[cc.units[n].sections[j].uid]:{...ccMark(n,j),...values}}})
}
function ccMarked(key){
 return cc.units.flatMap((u,i)=>u.sections.flatMap((sec,j)=>ccMark(i,j)[key]?[{i,j,sec}]:[]))
}
function ccStar(n,j){return icon('ccStar','star',ccMark(n,j).star?'取消收藏':'收藏本节',n+'-'+j,ccMark(n,j).star?'fav':'')}
function courseFavorites(f){
 return f.length?`<section class="box"><h3>${ccTitle}</h3>${f.map(({i,j,sec})=>`<div class="entryrow row">${btn('ccLoc','<div class="grow"><small>'+esc(cc.units[i].title)+'</small><b>'+esc(sec.title)+'</b></div>','grow',i+'-'+j)}${ccStar(i,j)}</div>`).join('')}</section>`:''
}
function ccPlanned(n){return hub.plans.find(p=>p.day===dayKey()&&p.read==='cc:'+n)}
function ccPlanBtn(n){
 const p=ccPlanned(n);
 return btn('ccPlan',I(p?'check':'plus','sm')+'<span>'+(p?'今日计划':'加入计划')+'</span>','quiet ccPlan '+(p?'blue':''),n,p?'查看今日计划':'加入今日计划')
}

export { ccDone, ccMark, ccMarked, ccNext, ccPatch, ccPlanBtn, ccPlanned, ccSetMark, ccStar, ccState, ccTitle, ccTopics, checkCourse, courseFavorites, courseLog };
