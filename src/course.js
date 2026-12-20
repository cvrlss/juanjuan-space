// Claude Code long-form course. States are part of the workspace backup.
const ccTitle='Claude Code 源码解析', ccTopics=['整体架构','Query 主循环','上下文管理与压缩','代码检索','Memory 记忆系统','多 Agent 协作','Skill 实现原理','工程实践','提示词工程','行业观察','面试总结'];
Object.assign(pages,{course:ccTitle,chapter:ccTitle});
let ccIndex=0,ccTarget=null,ccFocus=0;
function checkCourse(data,check){
 check(typeof data==='object'&&!Array.isArray(data));
 for(const [id,x] of Object.entries(data)){
  check(/^(?:[0-9]|10)$/.test(id)&&x&&typeof x==='object');
  if(x.marks!=null){
   check(typeof x.marks==='object'&&!Array.isArray(x.marks));
   for(const [j,m] of Object.entries(x.marks)){
    check(/^\d+$/.test(j)&&cc.units[id].sections[j]&&m&&typeof m==='object'&&!Array.isArray(m));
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
function ccMark(n,j){return ccState(n).marks?.[j]||{}}
function ccSetMark(n,j,values){
 return ccPatch(n,{marks:{...ccState(n).marks,[j]:{...ccMark(n,j),...values}}})
}
function ccMarked(key){
 return cc.units.flatMap((u,i)=>u.sections.flatMap((sec,j)=>ccMark(i,j)[key]?[{i,j,sec}]:[]))
}
function courseSearch(add,input){
 add('go','course','学习模块',ccTitle,'Claude Code 学习手册 源码 精读');
 if(!input)return;
 cc.units.forEach((unit,n)=>{
  add('ccRead',n,ccTitle,unit.title,ccTopics[n]===unit.title?'':ccTopics[n]);
  unit.sections.forEach((sec,j)=>{
   if(ccMark(n,j).note)add('ccNote',n+'-'+j,ccTitle+' · 笔记',sec.title,ccMark(n,j).note);
   if(sec.body==null)sec.body=sec.blocks.map(b=>b.html?txt(b.html):b.cap||'').join(' ');
   add('ccLoc',n+'-'+j,'Claude Code · '+ccTopics[n],sec.title,sec.body)
  })
 });
 for(const q of cc.q)add('openReview',q.id,'Claude Code · Q'+two(q.id),q.title,'Q'+two(q.id)+' '+q.keys+' '+reviewText(q)+' '+q.answer[2]+' '+q.explanation)
}
function courseCard(){
 const count=ccDone();
 return btn('go',`${printArt('course')}<span class="pill">源码精读</span><h3>Claude Code</h3><small>10 篇长文 · 80 道复习题</small><div class="meter row">${track(ratio(count,cc.units.length))}<span>已读 ${count} / ${cc.units.length}</span></div>`,'modulecard builtin cccard','course')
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
const paths=[[0,7,'源码解析'],[7,10,'实践与延伸'],[10,11,'面试串讲']];
function ccLine(u,i){
 const data=ccState(i),noted=Object.values(data.marks||{}).some(x=>x.note);
 return `<div class="ccLine">
 ${btn('ccRead',`<span class="ccNum ${data.done?'ccOk':''}">${data.done?I('check','sm'):two(i+1)}</span><span class="grow">${esc(u.title)}</span>`,'ccName grow',i)}
 <div class="row cctools">${noted?icon('ccNotes','pen','查看本篇笔记',i):''}${data.done?'<small class="ccFinished">已读</small>':data.progress?'<small>'+data.progress+'%</small>':''}${ccPlanBtn(i)}${icon('ccRead','right','进入'+u.title,i)}</div></div>`
}
function courseHome(){
 const n=ccNext(),last=hub.log.some(x=>courseLog(x.id)),done=ccDone();
 main.innerHTML=`<div class="ccMain">
 <div class="ccbar spread">${btn('home',I('left','sm')+'学习首页','quiet')}<div class="row">${btn('ccNotes',I('pen','sm')+'我的笔记','quiet')}${btn('ccSources',I('link','sm')+'原文索引','quiet')}</div></div>
 <section class="ccHero hero">${printArt('course',true)}
 <h1>${ccTitle}</h1><p>10 篇长文<span>·</span>55 个小节<span>·</span>1 篇面试总结</p>
 <div class="row">${btn('ccRead',(done===11?'重新阅读':last?'继续阅读':'开始阅读')+I('arr'),'primary',n)}${btn('ccReview',I('list','sm')+'复习 80 问','outline','all')}</div></section>
 <div class="ccOverview"><div class="ccPath"><h2>学习路线</h2>
 ${paths.map(([start,end,t])=>`<section class="ccGroup"><h3>${t}</h3><div class="episodes">${cc.units.slice(start,end).map((u,j)=>ccLine(u,j+start)).join('')}</div></section>`).join('')}</div>
 <aside class="ccSidebar"><section class="ccRail">
 <div class="spread"><h3>阅读进度</h3><span class="readCount"><b>${done}</b> / 11 篇</span></div>
 <div class="ticks" aria-hidden="true">${cc.units.map((u,j)=>`<i class="${ccState(j).done?'finished':''}"></i>`).join('')}</div>
 <small>${done===11?'重新阅读':ccState(n).progress?'上次读到':'下一篇'}</small>
 ${btn('ccRead',`<span class="grow">${esc(cc.units[n].title)}</span>${I('arr')}`,'nextRead',n)}
 <div class="reviewLinks"><h3>重点回顾</h3>${btn('ccReview',I('star','sm')+'27 个重点问题<span class="grow"></span>'+I('right','sm'),'','star')}${btn('ccRead',I('chat','sm')+'面试串讲<span class="grow"></span>'+I('right','sm'),'',10)}</div></section>
 <p class="ccCredit">对照小林《图解 Claude Code》25 篇文章整理。源码细节以文中版本为准，案例可用于练习和自测。</p></aside></div></div>`
}
function ccSources(indices){
 const items=cc.sources.map((x,i)=>Object.assign({i},x)).filter(x=>!indices||indices.includes(x.i));
 popup(indices?'本篇来源':'原文索引 · 25 篇',`<p class="fine spaced">小林《图解 Claude Code》专栏。点击文章标题访问原文，点击题号回到讲解。</p><div class="ccRefs">${items.map(x=>`<section><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ${I('ne','sm')}</a><p>${esc(x.role)}</p><div class="row wrap">${x.ids.map(id=>btn('ccQuestion','Q'+two(id),'ccRef',id)).join('')}</div></section>`).join('')}</div>`)
}
function ccReview(group='all'){
 popup('复习 80 问',`<div class="tabs spaced">${[['all','全部'],['star','重点 27 问'],['this','本篇']].filter(([k])=>k!=='this'||page==='chapter'&&ccIndex<10).map(([k,t])=>btn('ccReview',t,group===k?'on':'',k)).join('')}</div>
 <div class="row findbar">${I('search')}<input class="find ccFind" placeholder="按题名或关键词筛选" aria-label="筛选复习题"></div><div id="ccQs" data-group="${esc(group)}"></div>`);
 const refresh=()=>{
  const text=$('.ccFind').value.trim().toLowerCase();
  $('#ccQs').innerHTML=cc.q.filter(q=>(group==='all'||(group==='this'?q.topic===ccIndex:q.star))&&('q'+two(q.id)+q.title+' '+q.keys+' '+reviewText(q)+' '+q.answer[2]+' '+ccTopics[q.topic]+' '+(q.explanation||'')).toLowerCase().includes(text)).map(q=>`<div class="ccTest"><details><summary><span>Q${two(q.id)}</span><b>${esc(q.title)}</b>${q.star?I('star','sm'):''}${I('down','sm')}</summary><div class="ccAnswer prose">${reviewHTML(reviewText(q))}<b>想一想</b>${reviewHTML(q.answer[2])}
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
   modal.close();if(page==='course')courseHome();if(page==='chapter')ccUpdateFocus(ccFocus);toast(note?'笔记已保存':'笔记已清空')
  }
 });
 const b=document.createElement('button');b.type='button';b.className='quiet blue';b.textContent='前往正文';b.onclick=()=>{dismiss();if(!modal.open)readCourse(i,j)};$('#editor .controls').prepend(b)
}
function ccNoteBtn(n,j){return btn('ccNote',I('pen','sm')+(ccMark(n,j).note?'已记笔记':'笔记'),'quiet',n+'-'+j,'本节笔记')}
function ccUpdateFocus(j){
 ccFocus=j;
 const n=ccIndex;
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

