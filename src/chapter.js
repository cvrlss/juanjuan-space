function ccProgressBtn(n){
 return btn('ccDone',I('check','sm')+(ccState(n).done?'已读完':'标为读完'),ccState(n).done?'outline ccFinished':'primary',n)
}
function readCourse(i,section=null){
 if(page==='chapter')ccRemember();else if(page==='doc')remember();
 ready=false;ccIndex=+i;ccTarget=section;go('chapter')
}
function courseView(){
 ccFocus=-1;
 const n=ccIndex,u=cc.units[n],qs=cc.q.filter(x=>x.topic===n);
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

 if(ccFocus!==j)ccUpdateFocus(j);
 el.style.width=percent+'%';return percent
}
function ccRemember(){
 if(page!=='chapter'||!ready)return;

 const progress=ccScroll(),state=ccState(ccIndex);
 const section=outline.targets[0].getBoundingClientRect().top>outline.top+12?-1:ccFocus;
 const sec=outline.targets[section];
 const offset=sec?Math.round((outline.top-sec.getBoundingClientRect().top)/sec.offsetHeight*10000):Math.round(scrollY);
 if(section===state.section&&offset===state.offset&&progress===state.progress)return;
 ccPatch(ccIndex,{section,offset,progress})
}
function ccJump(){
 const st=ccState(ccIndex),n=ccTarget??(st.done?null:st.section);
 const target=$('#lesson'+n);
 if(ccTarget!=null&&target){
  locateOutline(target)
 }else if(target&&st.offset!=null)scrollBy(0,target.getBoundingClientRect().top-outline.top+target.offsetHeight*st.offset/10000);
 else if(n===-1)scrollTo(0,st.offset||0);
 ccTarget=null;ccScroll()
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
   if(page==='star')collection();else el.outerHTML=ccStar(i,j);if(page==='chapter')updateOutlineMark(j);toast(ccMark(i,j).star?'已收藏本节':'已取消收藏')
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
 case 'ccOutline':popup(esc(cc.units[ccIndex].title),`<div class="results">${cc.units[ccIndex].sections.map((x,i)=>btn('locate','<span class="blue">'+two(i+1)+'</span><span class="grow">'+esc(x.title)+'</span>'+(ccMark(ccIndex,i).note?I('pen','sm'):'')+(ccMark(ccIndex,i).star?I('star','sm'):''),ccFocus===i?'hot':'','lesson'+i)+outlineParts(outline.targets[i],i)).join('')}</div>`);break;
 case 'ccReview':ccReview(v);break;
 case 'ccSources':ccSources(v===''?null:n===10?[13,14,15,16,17,18,19]:cc.q.filter(q=>q.topic===n).flatMap(q=>q.sources.map(r=>r[0]-1)));break;
 case 'ccReset':all('#ccBudget input').forEach(e=>e.value=e.dataset.def);ccBudget();break;
 case 'ccStep':ccStep(n);break
 }
}

