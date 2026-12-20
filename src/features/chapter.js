import { $, I, all, btn, esc, icon, main, modal, toast } from "../app.js";
import { cc } from "../services/model";
import { locateOutline, outline, outlineParts, outlineView, syncOutline, updateOutlineMark } from "../outline.js";
import { nav } from "../services/navigation";
import { ccDone, ccMark, ccMarked, ccPatch, ccPlanBtn, ccPlanned, ccSetMark, ccStar, ccState, ccTopics } from "../course.js";
import { commit, dayKey, newId, record, two } from "../space.js";
import { go, popup, remember } from "../actions.js";
import { collection, dismiss, form } from "../modules.js";
import { editButton, reviewHTML, reviewText, sectionMarkup, setupBlocks } from "../editor.js";
import { waitForPart } from "../services/loader";
import { mountView } from "../ui/mount";
const paths=[[0,7,'源码解析'],[7,10,'实践与延伸'],[10,11,'面试串讲']];
import Course from '../ui/Course.vue'
import '../course.css'
function courseHome(){mountView(Course,{paths})}
function ccSources(indices){
 const items=cc.sources.map((x,i)=>Object.assign({i},x)).filter(x=>!indices||indices.includes(x.i));
 popup(indices?'本篇来源':'原文索引 · 25 篇',`<p class="fine spaced">小林《图解 Claude Code》专栏。点击文章标题访问原文，点击题号回到讲解。</p><div class="ccRefs">${items.map(x=>`<section><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ${I('ne','sm')}</a><p>${esc(x.role)}</p><div class="row wrap">${x.ids.map(id=>btn('ccQuestion','Q'+two(id),'ccRef',id)).join('')}</div></section>`).join('')}</div>`)
}
function ccReview(group='all'){
 if(waitForPart('review','复习题',()=>ccReview(group)))return;

 popup('复习 80 问',`<div class="tabs spaced">${[['all','全部'],['star','重点 27 问'],['this','本篇']].filter(([k])=>k!=='this'||nav.page==='chapter'&&nav.ccIndex<10).map(([k,t])=>btn('ccReview',t,group===k?'on':'',k)).join('')}</div>
 <div class="row findbar">${I('search')}<input class="find ccFind" placeholder="按题名或关键词筛选" aria-label="筛选复习题"></div><div id="ccQs" data-group="${esc(group)}"></div>`);
 const refresh=()=>{
  const text=$('.ccFind').value.trim().toLowerCase();
  $('#ccQs').innerHTML=cc.q.filter(q=>(group==='all'||(group==='this'?q.topic===nav.ccIndex:q.star))&&('q'+two(q.id)+q.title+' '+q.keys+' '+reviewText(q)+' '+q.answer[2]+' '+ccTopics[q.topic]+' '+(q.explanation||'')).toLowerCase().includes(text)).map(q=>`<div class="ccTest"><details><summary><span>Q${two(q.id)}</span><b>${esc(q.title)}</b>${q.star?I('star','sm'):''}${I('down','sm')}</summary><div class="ccAnswer prose">${reviewHTML(reviewText(q))}<b>想一想</b>${reviewHTML(q.answer[2])}
 ${q.explanation?`<details class="ccFollow"><summary>查看追问解答${I('down','sm')}</summary>${reviewHTML(q.explanation)}</details>`:''}
 <div class="spread">${btn('ccQuestion','定位正文'+I('arr','sm'),'outline',q.id)}${editButton('r'+q.id,'编辑问答')}</div></div></details></div>`).join('')||'<p class="spaced muted">没有匹配的问题。</p>'
 };$('.ccFind').oninput=refresh;refresh()
}
function ccNotes(n){
 const items=ccMarked('note').filter(({i})=>n==null||n===i).map(({i,j,sec})=>btn('ccNote',`<div class="grow"><small>${two(i+1)}　${esc(sec.title)}</small><b class="cut">${esc(ccMark(i,j).note)}</b></div>${I('right','sm')}`,'',i+'-'+j)).join('');
 popup(n==null?'我的笔记':'本篇笔记',items?`<div class="results">${items}</div>`:'<p class="spaced muted">阅读时点击「笔记」，可以把想法保存在对应小节下。</p>')
}
function ccNote(i,j){
 form('阅读笔记',`<label>${esc(cc.units[i].sections[j].title)}<textarea rows="10" name="memo" placeholder="记录自己的理解、疑问或待验证的想法…" maxlength="25000" autofocus>${esc(ccMark(i,j).note||'')}</textarea></label>`,'保存笔记',fd=>{
  const note=fd.get('memo').trim();
  if(ccSetMark(i,j,{note})){
   modal.close();if(nav.page==='course')courseHome();if(nav.page==='chapter')ccUpdateFocus(nav.ccFocus);toast(note?'笔记已保存':'笔记已清空')
  }
 });
 const b=document.createElement('button');b.type='button';b.className='quiet blue';b.textContent='前往正文';b.onclick=()=>{dismiss();if(!modal.open)readCourse(i,j)};$('#editor .controls').prepend(b)
}
function ccNoteBtn(n,j){return btn('ccNote',I('pen','sm')+(ccMark(n,j).note?'已记笔记':'笔记'),'quiet',n+'-'+j,'本节笔记')}
function ccUpdateFocus(j){
 nav.ccFocus=j;
 const n=nav.ccIndex;
 updateOutlineMark(j);
 $('#ccNoteBtn').innerHTML=ccNoteBtn(n,j);$('#ccStarBtn').innerHTML=ccStar(n,j)
}
function ccFigure(block){
 const {img,cap}=block,fig=cc.fig[img],q=cc.q[(img===81?66:img)-1];
 return `<figure><img data-pic="cc${img}" data-ccimg="${img}" alt="${esc(cap)}" width="${fig.w}" height="${fig.h}" tabindex="0" role="button" loading="lazy"><figcaption>${esc(cap)} <a target="_blank" rel="noopener noreferrer" href="${esc(q.img[0])}">图源 ${I('ne','sm')}</a></figcaption></figure>`
}
function ccDemo(type){
 if(type==='loop')return `<div class="ccDemo" id="ccFlow"><div class="spread"><b>跟着请求走一遍</b><small id="flowLabel"></small></div><div class="ccSteps">${['搜索','读取','回答'].map((t,j)=>btn('ccStep',two(j+1)+' '+t,'',j)).join('')}</div><div aria-live="polite" id="ccFlowBody"></div></div>`;
 return `<div class="ccDemo" id="ccBudget"><div class="spread"><b>试算压缩触发点</b>${btn('ccReset','恢复示例','quiet')}</div>
 ${[['原始窗口',100,500,200],['摘要预留',5,60,20],['提前量',0,30,13]].map(([name,min,max,val],j)=>`<label>${name}<input id="ccRange${j}" type="range" min="${min}" max="${max}" value="${val}" data-def="${val}"><output></output></label>`).join('')}
 <div id="budgetBar"></div><div id="budgetLabel" aria-live="polite"></div><small>单位为 K token，按文中的示例计算。</small></div>`
}
function ccBudget(){
 const [w,m,p]=all('#ccBudget input').map(e=>{e.nextElementSibling.textContent=e.value+'K';return +e.value});
 const t=w-m-p;
 $('#budgetBar').innerHTML=[t,p,m].map((v,j)=>`<i style="width:${100*v/w}%;background:${['#43b89a','#ffbb60','#ad9ef8'][j]}"></i>`).join('');
 $('#budgetLabel').innerHTML=`<b>${w}K − ${m}K − ${p}K = ${t}K</b><br>占原始窗口 ${(100*t/w).toFixed(1)}%，占有效窗口 ${w-m}K 的 ${(100*t/(w-m)).toFixed(1)}%。`
}
function ccStep(n){
 const steps=[
 ['用户要定位登录校验，模型还没见过项目文件。','提出搜索 UserService 的请求。','工具返回两个路径，一份实现，一份测试。'],
 ['下一轮请求带上了搜索结果。','模型提出读取两份文件的请求。','工具返回关键代码，测试里的方法只返回固定用户。'],
 ['第三轮请求包含文件内容，可以比较两处实现。','模型指出真正的校验在服务实现里。','当前问题有了答案。如果还要找调用方，循环可以继续。']
 ];
 all('.ccSteps button').forEach((b,j)=>b.classList.toggle('hot',j===n));
 $('#flowLabel').textContent='第 '+(n+1)+' 轮 / 3 轮';
 $('#ccFlowBody').innerHTML=steps[n].map((v,i)=>`<div><b>${['已有信息','模型输出','接下来'][i]}</b>${v}</div>`).join('')+btn('ccStep',n<2?'下一轮 →':'从头看','outline',(n+1)%3)
}

function ccProgressBtn(n){
 return btn('ccDone',I('check','sm')+(ccState(n).done?'已读完':'标为读完'),ccState(n).done?'outline ccFinished':'primary',n)
}
function readCourse(i,section=null){
 if(waitForPart('course-'+i,cc.units[i].title,()=>readCourse(i,section)))return;

 if(nav.page==='chapter')ccRemember();else if(nav.page==='doc')remember();
 nav.ready=false;nav.ccIndex=+i;nav.ccTarget=section;go('chapter')
}
function courseView(){
 nav.ccFocus=-1;
 const n=nav.ccIndex,u=cc.units[n],qs=cc.q.filter(x=>x.topic===n);
 main.innerHTML=`
 <div class="ccSticky"><div class="spread"><div class="row">${btn('go',I('left','sm')+'学习路线','quiet','course')}</div><div class="row"><span id="ccNoteBtn"></span><span id="ccStarBtn"></span>${icon('ccSources','link','本篇来源',n)}</div></div><div class="track" id="ccProgress"><i></i></div></div>
 <div class="readingLayout courseLayout">${outlineView()}<div class="ccArticle"><article class="box ccPaper">
 <div class="ccLabel">Claude Code　/　${paths.find(([start,end])=>n>=start&&n<end)[2]}</div>
 <div class="unitHeading"><h1><span>${two(n+1)}</span>${esc(u.title)}</h1>${editButton('u'+n,'编辑篇名',true)}</div>
 <div class="ccMeta">${u.sections.length} 个小节${qs.length?'　 ·　 '+qs.length+' 个问题':''}${ccPlanBtn(n)}</div>
 <div class="prose ccProse">${u.sections.map((section,j)=>`<section id="lesson${j}" data-sec="${j}">${sectionMarkup(section,j)}</section>`).join('')}</div>
 <div class="ccEnd"><div class="row wrap">${ccProgressBtn(n)}
 ${qs.length?btn('ccReview',I('list','sm')+'复习本篇 '+qs.length+' 问','outline','this'):btn('ccReview','复习重点 27 问','outline','star')}
 ${btn('ccSources','参考原文'+I('ne','sm'),'quiet',n)}</div>
 <small>对照小林《图解 Claude Code》整理，2026 年 12 月核对。源码分析对应原文版本，产品用法可查文内官方链接。推演案例中的数值仅供练习。</small></div></article>
 <div class="spread">${n?btn('ccRead',I('left')+'上一篇','outline',n-1):btn('go','学习路线','outline','course')}${n<10?btn('ccRead','下一篇'+I('arr'),'primary',n+1):btn('go','返回学习路线','primary','course')}</div></div></div>${icon('up','top','回到顶部','','sidebtn')}`;
 setupBlocks(main);
 record('cc:'+n)
}
function ccScroll(){
 const el=$('#ccProgress i');if(!el)return 0;
 const percent=Math.max(0,Math.min(100,Math.round(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))));
 const j=syncOutline();

 if(nav.ccFocus!==j)ccUpdateFocus(j);
 el.style.width=percent+'%';return percent
}
function ccRemember(){
 if(nav.page!=='chapter'||!nav.ready)return;

 const progress=ccScroll(),state=ccState(nav.ccIndex);
 const j=outline.targets[0].getBoundingClientRect().top>outline.top+12?-1:nav.ccFocus;
 const section=j===-1?-1:cc.units[nav.ccIndex].sections[j].uid;
 const sec=outline.targets[j];
 const offset=sec?Math.round((outline.top-sec.getBoundingClientRect().top)/sec.offsetHeight*10000):Math.round(scrollY);
 if(section===state.section&&offset===state.offset&&progress===state.progress)return;
 ccPatch(nav.ccIndex,{section,offset,progress})
}
function ccJump(){
 const st=ccState(nav.ccIndex),n=nav.ccTarget??(st.done||st.section==null?null:cc.units[nav.ccIndex].sections.findIndex(sec=>sec.uid===st.section));
 const target=$('#lesson'+n);
 if(nav.ccTarget!=null&&target){
  locateOutline(target)
 }else if(target&&st.offset!=null)scrollBy(0,target.getBoundingClientRect().top-outline.top+target.offsetHeight*st.offset/10000);
 else if(n===-1)scrollTo(0,st.offset||0);
 nav.ccTarget=null;ccScroll()
}
function courseAction(a,v,el){
 const n=+v;
 switch(a){
 case 'ccRead':readCourse(n);break;
 case 'ccLoc':{const [u,j]=v.split('-').map(Number);readCourse(u,j);break}
 case 'ccQuestion':{const q=cc.q[n-1];readCourse(q.topic,q.sec);break}
 case 'ccPlan':{
  if(ccPlanned(n)){go('home');$('#plan').scrollIntoView({block:'center'});break}
  if(commit(h=>h.plans.push({id:newId(),day:dayKey(),done:false,read:'cc:'+n,title:'精读 '+two(n+1)+' · '+cc.units[n].title}))){
   all('.ccPlan').filter(b=>b.dataset.v===v).forEach(b=>b.outerHTML=ccPlanBtn(n));toast('已加入今日计划')
  }break
 }
 case 'ccNote':ccNote(...v.split('-').map(Number));break;
 case 'ccNotes':ccNotes(v===''?null:n);break;
 case 'ccStar':{
  const [i,j]=v.split('-').map(Number);
  if(ccSetMark(i,j,{star:!ccMark(i,j).star})){
   if(nav.page==='star')collection();else el.outerHTML=ccStar(i,j);if(nav.page==='chapter')updateOutlineMark(j);toast(ccMark(i,j).star?'已收藏本节':'已取消收藏')
  }break
 }
 case 'ccDone':{
  const done=!ccState(n).done;
  const saved=commit(h=>{
   h.cc??={};h.cc[n]={...h.cc[n],done};
   for(const p of h.plans)if(p.day===dayKey()&&p.read==='cc:'+n)p.done=done
  });
  if(saved){el.outerHTML=ccProgressBtn(n);toast(done?'已读完 '+ccDone()+' / 11 篇':'已取消读完标记')}break
 }
 case 'ccPart':{
  const [j,k]=v.split('-').map(Number),h=outline.targets[j]?.querySelectorAll('h3')[k];
  if(h){
   if(modal.open)modal.close();
   h.scrollIntoView({block:'start',behavior:'instant'});
   outline.pin={index:j,y:scrollY};ccRemember()
  }break
 }
 case 'ccOutline':popup(esc(cc.units[nav.ccIndex].title),`<div class="results">${cc.units[nav.ccIndex].sections.map((x,i)=>btn('locate','<span class="blue">'+two(i+1)+'</span><span class="grow">'+esc(x.title)+'</span>'+(ccMark(nav.ccIndex,i).note?I('pen','sm'):'')+(ccMark(nav.ccIndex,i).star?I('star','sm'):''),nav.ccFocus===i?'hot':'','lesson'+i)+outlineParts(outline.targets[i],i)).join('')}</div>`);break;
 case 'ccReview':ccReview(v);break;
 case 'ccSources':ccSources(v===''?null:n===10?[13,14,15,16,17,18,19]:cc.q.filter(q=>q.topic===n).flatMap(q=>q.sources.map(r=>r[0]-1)));break;
 case 'ccReset':all('#ccBudget input').forEach(e=>e.value=e.dataset.def);ccBudget();break;
 case 'ccStep':ccStep(n);break
 }
}


export { ccBudget, ccDemo, ccFigure, ccJump, ccNoteBtn, ccProgressBtn, ccRemember, ccReview, ccScroll, ccSources, ccStep, ccUpdateFocus, courseAction, courseHome, courseView, paths, readCourse };
