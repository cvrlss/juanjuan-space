
// 算法 · Two views, one problem, one set of personal records.
Object.assign(pages,{algo:'算法',algoTask:'算法练习'});
Object.assign(ico,{
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 copy:'M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H10a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1Zm6-3V3H3v12h2',
 expand:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M4 4l6 6m10 10-6-6',
 shrink:'M4 9h5V4m11 11h-5v5M9 9 3 3m12 12 6 6',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 sort:'M6 3v18m-3-3 3 3 3-3M12 6h9m-9 6h6m-6 6h3',
 bars:'M4 20v-6h3v6zm7 0V9h3v11zm7 0V4h3v16z'
});
const algoBy=Object.fromEntries(alg.rows.map(p=>[p.id,p]));
const hotRows=alg.rows.filter(p=>!p.onlyTop);
const algoTopics=[...new Set(hotRows.map(p=>p.topic))];
const tagsOf=rows=>[...new Set(rows.flatMap(p=>p.tags))].sort((a,b)=>a.localeCompare(b,'zh'));
const algoTags=tagsOf(alg.rows),hotTags=tagsOf(hotRows);
// Preserve the published order of tied entries in the overall Top 50.
const topOrder=new Map(alg.companies[0].order.map((id,i)=>[id,i]));
function algoPool({source,company}){
 if(source!=='top')return hotRows;
 const freq=alg.companies[company].frequency;
 return alg.rows.filter(p=>freq[p.id])
}
const algoDiff={easy:'简单',medium:'中等',hard:'困难'},algoGrades=['未练习','不会','不熟练','已掌握'];
const algoLog=id=>typeof id==='string'&&/^alg:\d+$/.test(id)&&Object.hasOwn(algoBy,id.slice(4));
const algoRecord=id=>hub.algo?.[id]||{},algoLabel=id=>id+'. '+algoBy[id].title;
const isAlgoEdit=key=>/^[azj]\d+$/.test(key)&&Object.hasOwn(algoBy,key.slice(1));
let algoCurrent=1,algoQueue=[],algoTab='desc',algoPos=0,algoListTop=0,algoFilters,algoClosed=new Set(),algoSideHidden=false;
let algoScroll={},algoWidth=44;
const hotDone=arr=>arr.filter(p=>algoRecord(p.id).grade===3).length;
function validateAlgo(space,check,ingest){
 if(space.algo!=null){
  check(typeof space.algo==='object'&&!Array.isArray(space.algo));
  for(const [id,r] of Object.entries(space.algo)){
   check(Object.hasOwn(algoBy,id)&&r&&typeof r==='object'&&!Array.isArray(r));
   if(r.grade!=null)check([0,1,2,3].includes(r.grade));
   if(r.star!=null)check(typeof r.star==='boolean');
   if(r.privateSolution!=null)check(typeof r.privateSolution==='boolean');
   if(r.note!=null){check(typeof r.note==='string'&&r.note.length<=100000);if(ingest)r.note=cleanRich(r.note)}
  }
 }
 if(space.algoView!=null)check(typeof space.algoView==='object'&&!Array.isArray(space.algoView))
}
// Older backups stored a private note separately. Show it once, in the same
// editable text. Keep its original for reset and never export a merged revision.
function algoSolution(p){
 const r=algoRecord(p.id);
 return r.note&&!r.privateSolution?p.explain+'<div>'+r.note+'</div>':p.explain
}
const revisedSolution=id=>!!(hub.edits?.['z'+id]||algoRecord(id).note);
function registerAlgoFields(){
 for(const p of alg.rows){
  const name=p.id+' · '+p.topic;
  const rich=(label,text)=>({label,text,rich:true});
  const add=(prefix,label,fields,write)=>bookFields.set(prefix+p.id,{label,fields,write,context:()=>name+' · '+label.slice(2)});
  add('a','编辑题目',{title:{label:'题目',text:p.title,limit:150},body:rich('题目描述与示例',p.statement)},v=>{p.title=v.title;p.statement=v.body});
  add('z','编辑题解',{body:{...rich('解题思路',p.explain),limit:260000}},v=>p.explain=v.body);
  add('j','编辑代码',{code:{label:'Java',text:p.code,limit:150000,code:true,long:true}},v=>p.code=v.code)
 }
}
function algoSearch(add,input){
 add('go','algo','学习模块','算法','LeetCode Hot 100 Hot100 CodeTop 力扣 算法');
 if(!input)return;
 for(const p of alg.rows){
  const solution=txt(algoSolution(p));
  add('ahExternal',p.id,'算法 · '+p.topic,algoLabel(p.id),p.slug+' '+p.tags.join(' ')+' '+txt(p.statement));
  if(solution.toLowerCase().includes(input)||p.code.toLowerCase().includes(input))add('ahExplain',p.id,'算法 · 题解与代码',algoLabel(p.id),solution+' '+p.code)
 }
}
function algoCard(){
 const done=hotDone(alg.rows);
 return btn('go',`${printArt('algo')}<span class="pill">刷题练习</span><h3>算法</h3><small>Hot 100 · CodeTop 高频</small><div class="meter row">${track(Math.round(100*done/alg.rows.length))}<span>已掌握 ${done}/${alg.rows.length}</span></div>`,'modulecard builtin algCard','algo')
}
function algoStar(id){
 const on=algoRecord(id).star;
 return icon('ahStar','star',on?'取消收藏':'收藏题目',id,'algoStar '+(on?'fav':''))
}
function algoFavorites(items){
 return items.length?`<section class="box"><h3>算法</h3>${items.map(p=>`<div class="entryrow row">${btn('ahExternal','<div class="grow"><small>'+esc(p.topic)+'</small><b>'+esc(algoLabel(p.id))+'</b></div>','grow',p.id)}${algoStar(p.id)}</div>`).join('')}</section>`:''
}
function filtersFrom(v={}){
 const field=(key,valid,def='')=>valid.includes(v[key])?v[key]:def;
 return {source:field('source',['top','hot'],'hot'),company:field('company',Object.keys(alg.companies),'0'),diff:field('diff',Object.keys(algoDiff)),tag:field('tag',v.source==='top'?algoTags:hotTags),state:field('state',['0','1','2','3','todo','star','revised']),query:typeof v.query==='string'?v.query.slice(0,160):'',mode:field('mode',['topic','flat','difficulty'],'topic'),hideTags:v.hideTags===true}
}
function resetAlgoState(){
 algoFilters=filtersFrom(hub.algoView);algoQueue=[];algoListTop=0;algoClosed.clear()
}
function filteredAlgos(){
 const {source,query,diff,tag,state,company}=algoFilters,top=source==='top',freq=alg.companies[company].frequency;
 let q=query.trim().toLowerCase().replace(/^#/,'');
 q=q.match(/leetcode\.(?:cn|com)\/problems\/([a-z0-9-]+)/)?.[1]||q;
 const rows=algoPool(algoFilters).filter(p=>{
  if(diff&&diff!==p.difficulty||tag&&!p.tags.includes(tag))return false;
  const r=algoRecord(p.id);
  if(state&&!(state==='star'?r.star:state==='revised'?revisedSolution(p.id):state==='todo'?[1,2].includes(r.grade):(r.grade||0)===+state))return false;
  return !q||(p.id+' '+p.title+' '+p.slug+' '+p.topic+' '+p.tags.join(' ')).toLowerCase().includes(q)
 });
 const tie=id=>company==='0'?(topOrder.get(id)??Infinity):0;
 return top?rows.sort((a,b)=>freq[b.id]-freq[a.id]||tie(a.id)-tie(b.id)||a.id-b.id):rows
}
function algoGroups(rows){
 const f=algoFilters;
 if(f.source==='top'||f.mode==='flat')return [[f.source==='top'?alg.companies[f.company].name:'全部题目',rows]];
 if(f.mode==='difficulty')return Object.entries(algoDiff).map(([k,label])=>[label,rows.filter(p=>p.difficulty===k)]).filter(x=>x[1].length);
 return algoTopics.map(t=>[t,rows.filter(p=>p.topic===t)]).filter(x=>x[1].length)
}
const algPill=p=>`<span class="aDiff ${p.difficulty}">${algoDiff[p.difficulty]}</span>`;
function algoDot(p){
 const g=algoRecord(p.id).grade||0;
 return `<span class="aDot g${g}" title="${algoGrades[g]}" aria-label="${algoGrades[g]}">${g===3?I('check','sm'):''}</span>`
}
function algoSelect(key,options,label){
 const names=Array.isArray(options)?options:Object.entries(options);
 return `<select aria-label="${label}" data-aselect="${key}" class="af-${key}">${names.map(([val,t])=>`<option value="${esc(val)}" ${val===algoFilters[key]?'selected':''}>${esc(t)}</option>`).join('')}</select>`
}
function algoHome(){
 if(!algoFilters)resetAlgoState();
 const f=algoFilters,top=f.source==='top',last=hub.log.find(l=>algoLog(l.id));
 main.innerHTML=`<div class="algobase">
 <div class="spread aBread">${btn('home',I('left','sm')+'学习首页','quiet')}<div class="row">${btn('ahQuick',I('clock','sm')+'待复习 '+algoPool(f).filter(p=>[1,2].includes(algoRecord(p.id).grade)).length,'quiet','todo')}${btn('ahQuick',I('star','sm')+'收藏','quiet','star')}</div></div>
 <header class="aHeading"><div class="aTitle"><small>${I('cube','sm')} 算法</small><h1>LeetCode <em>${top?'CodeTop':'Hot 100'}</em></h1></div>
 <div class="aSources">${btn('ahSource','Hot 100',top?'':'on','hot')}${btn('ahSource','CodeTop 高频',top?'on':'','top')}</div>
 <div class="aHeaderRight"><div id="aSummary"></div>${last?btn('ahResume','继续练习','outline',last.id.slice(4),'继续练习 '+algoLabel(+last.id.slice(4))):''}${btn('ahRandom',I('shuffle','sm')+'随机一题','primary')}</div></header>
 <div class="aFilters">
 <label class="aSearch">${I('search','sm')}<input id="aSearch" aria-label="搜索算法题" placeholder="题号、题名或力扣链接" maxlength="160" autocomplete="off" value="${esc(f.query)}"></label>
 ${top?algoSelect('company',Object.fromEntries(Object.entries(alg.companies).map(([n,v])=>[n,v.name])),'公司'):''}
 ${algoSelect('diff',{'':'全部难度',...algoDiff},'难度')}${algoSelect('tag',{'':'全部标签',...Object.fromEntries((top?algoTags:hotTags).map(t=>[t,t]))},'标签')}
 ${algoSelect('state',[['','全部状态'],['todo','待复习'],['star','已收藏'],['revised','已改题解'],...algoGrades.map((g,i)=>[String(i),g])],'状态')}
 ${top?'':algoSelect('mode',{topic:'专题顺序',difficulty:'按难度分组',flat:'平铺列表'},'排列方式')}
 ${btn('ahReset',I('reset','sm')+'重置','quiet')}
 </div>
 <div class="spread aInfo"><div id="aResult" aria-live="polite"></div>${btn('ahTags',I('eye','sm')+(f.hideTags?'显示标签':'隐藏标签'),'quiet')}</div>
 <div id="aLists"></div><div class="aSourceInfo">Hot 100 题面与标签参考 <a href="https://github.com/lysheon/LC100-ACM" target="_blank" rel="noopener noreferrer">LC100-ACM ↗</a>　·　<a href="https://codetop.cc/home/" target="_blank" rel="noopener noreferrer">CodeTop 频度快照 ${alg.updated} ↗</a></div></div>${icon('up','top','回到顶部','','sidebtn')}`;
 $('#aSearch').oninput=e=>{f.query=e.target.value;algoClosed.clear();renderAlgoRows()};
 all('[data-aselect]').forEach(el=>el.onchange=()=>{f[el.dataset.aselect]=el.value;algoClosed.clear();renderAlgoRows()});
 renderAlgoRows()
}
function renderAlgoRows(){
 const f=algoFilters,top=f.source==='top',company=alg.companies[f.company];
 const list=filteredAlgos(),groups=algoGroups(list),done=hotDone(list);
 $('#aSummary').innerHTML=`<small>已掌握 <b>${done}</b> / ${list.length}</small>${track(list.length?Math.round(100*done/list.length):0)}`;
 $('#aResult').innerHTML=top?`${esc(company.name)}　·　${list.length} 题　·　频度降序　<a href="https://codetop.cc/home/" rel="noopener noreferrer" target="_blank">${alg.updated} 快照 ↗</a>`:`${list.length} 道题　·　${new Set(list.map(p=>p.topic)).size} 个专题`;
 $('[data-act=ahRandom]').disabled=!list.length;
 function row(p,i){
  return `<div class="aRow" data-aid="${p.id}">
  <button class="aRowMain" data-act="ahRead" data-v="${p.id}">${top?`<span class="aRank">${String(i+1).padStart(2,'0')}</span>`:''}${algoDot(p)}<span class="aPTitle">${esc(algoLabel(p.id))}${revisedSolution(p.id)?'<span title="已改题解">'+I('pen','sm')+'</span>':''}</span>
  ${f.hideTags?'':`<span class="aTags">${p.tags.slice(0,3).map(t=>'<span>'+esc(t)+'</span>').join('')}</span>`}
  ${top?`<span class="aFreq" title="面试频度">${I('bars','sm')} ${company.frequency[p.id]}</span>`:''}${algPill(p)}</button>
  ${btn('ahPreview','速览','quiet peek',p.id)}${algoStar(p.id)}</div>`
 }
 const showIndex=!top&&f.mode!=='flat'&&groups.length>1;
 $('#aLists').className=showIndex?'withIndex':'';
 $('#aLists').innerHTML=!list.length?`<div class="empty box">${I('search')}<h3>没有符合条件的题目</h3>${btn('ahReset','清除筛选','outline')}</div>`:
 `<div class="aGroups">${groups.map(([t,items],i)=>`<section class="aGroup" id="ag${i}">${top?'':btn('ahFold',I(algoClosed.has(t)?'right':'down','sm')+'<b>'+esc(t)+'</b><small>'+hotDone(items)+' / '+items.length+'</small>','aGroupTop',t)}<div class="aTable" ${algoClosed.has(t)?'hidden':''}>${items.map(row).join('')}</div></section>`).join('')}</div>
 ${showIndex?`<aside class="aIndex"><h3>${I('list','sm')} 快速跳转</h3>${groups.map(([t,items],i)=>btn('ahGroup',esc(t)+'<small>'+items.length+'</small>',i?'':'active',i)).join('')}</aside>`:''}`
}
function captureQueue(){
 algoQueue=algoGroups(filteredAlgos()).flatMap(([,items])=>items.map(p=>p.id));algoListTop=scrollY
}
function algoIndexTrack(){
 if(page!=='algo'||!$('.aIndex'))return;
 const groups=all('.aGroup'),n=scrollY+innerHeight>=document.documentElement.scrollHeight-2?groups.length-1:Math.max(0,groups.findLastIndex(el=>el.getBoundingClientRect().top<=115));
 const index=$('.aIndex'),item=index.querySelectorAll('button')[n];
 if(!item||item.classList.contains('active'))return;
 index.querySelector('.active')?.classList.remove('active');item.classList.add('active');
 if(index.scrollWidth>index.clientWidth){
  if(item.offsetLeft<index.scrollLeft)index.scrollLeft=item.offsetLeft-5;
  else if(item.offsetLeft+item.offsetWidth>index.scrollLeft+index.clientWidth)index.scrollLeft=item.offsetLeft+item.offsetWidth-index.clientWidth+5;
  return
 }
 if(item.offsetTop<index.scrollTop+42)index.scrollTop=item.offsetTop-42;
 else if(item.offsetTop+item.offsetHeight>index.scrollTop+index.clientHeight)index.scrollTop=item.offsetTop+item.offsetHeight-index.clientHeight
}
window.addEventListener('scroll',algoIndexTrack,{passive:true});

function openAlgo(id,tab='desc',origin='list'){
 if(!algoBy[id])return;
 if(!algoFilters)resetAlgoState();
 if(origin==='list')captureQueue();
 if(origin==='external'||!algoQueue.includes(id)){
  algoFilters=filtersFrom({source:algoBy[id].onlyTop?'top':'hot'});
  algoClosed.clear();captureQueue();algoListTop=0
 }
 algoCurrent=id;algoTab=tab;algoPos=algoQueue.indexOf(id);algoScroll={};
 go('algoTask')
}
function algoDirectory(q='',expanded=null){
 const top=algoFilters.source==='top',needle=q.toLowerCase().trim(),p=algoBy[algoCurrent];
 const list=algoQueue.map(id=>algoBy[id]).filter(x=>!needle||[algoLabel(x.id),x.topic,x.slug,...x.tags].join(' ').toLowerCase().includes(needle));
 function link(t){
  const rec=algoRecord(t.id);
  return btn('ahJump',algoDot(t)+'<span>'+esc(algoLabel(t.id))+'</span>'+(revisedSolution(t.id)?I('pen','sm'):'')+(rec.star?I('star','sm fav'):'')+(top?'<small>'+alg.companies[algoFilters.company].frequency[t.id]+'</small>':''),'aDirLink'+(t===p?' active':''),t.id,algoLabel(t.id))
 }
 const area=$('.aDirList');
 area.innerHTML=!list.length?'<p class="fine spaced">没有匹配的题目</p>':algoGroups(list).map(([t,rows])=>
 `<details ${needle||top||(expanded?expanded.has(t):rows.includes(p))?'open':''} data-section="${esc(t)}"><summary>${I('right','sm')}<b>${esc(t)}</b><small>${hotDone(rows)}/${rows.length}</small></summary>${rows.map(link).join('')}</details>`).join('');
 const selected=area.querySelector('.active');
 if(selected&&selected.offsetTop>area.clientHeight-54)area.scrollTop=selected.offsetTop-area.clientHeight*.35
}
function updateAlgoDirectory(){
 const el=$('.aDirList');if(!el)return;
 const y=el.scrollTop,opened=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.section));
 algoDirectory($('#dirFind').value,opened);el.scrollTop=y
}
function algoPictures(p,answer=false){
 const list=answer?p.diagrams:p.images;
 return list.length?`<details class="aPictures" ${answer?'open':''}><summary>${I('right','sm')} ${answer?'图解':'原题配图'} · ${list.length}</summary>${list.map(key=>`<img data-pic="alg" data-algimg="${key}" loading="lazy" alt="${esc(p.title)} · ${answer?'图解':'原题配图'}" tabindex="0" role="button" width="${alg.images[key][0]}" height="${alg.images[key][1]}">`).join('')}</details>`:''
}
function fillAlgoPictures(scope){
 for(const el of scope.querySelectorAll('img[data-algimg]')){
  el.src='data:image/png;base64,'+document.getElementById('algo-img-'+el.dataset.algimg).textContent
 }
}
function algoPreview(id){
 const p=algoBy[id];
 popup(esc(algoLabel(id)),`<div class="row spaced">${algPill(p)}<small>${esc(p.topic)}</small><span class="grow"></span>${btn('ahRead','进入练习'+I('arr','sm'),'primary',id)}</div><div class="prose aProse">${p.statement}${algoPictures(p)}<details><summary>解题思路</summary>${algoSolution(p)}</details></div>`);
 for(const el of modal.querySelectorAll('.aPictures img')){el.removeAttribute('data-pic');el.removeAttribute('tabindex');el.removeAttribute('role')}
 fillAlgoPictures(modal)
}
const javaPattern=/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|@[a-zA-Z_]+\b|\b(?:abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|native|new|null|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|var|record)\b|\b[A-Z]\w*|\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?[fLd]?)\b|\b[a-z_]\w*(?=\s*\()/g;
function javaView(code){
 let end=0,out='';
 for(const m of code.matchAll(javaPattern)){
  const w=m[0],cls=w[0]==='/'?'comment':/^['"]/.test(w)?'string':/^[A-Z@]/.test(w)?'type':/^\d/.test(w)?'number':/^\s*\(/.test(code.slice(m.index+w.length,m.index+w.length+9))&&!['for','if','switch','while','catch','return'].includes(w)?'call':'key';
  out+=esc(code.slice(end,m.index))+w.split('\n').map(t=>'<span class="j-'+cls+'">'+esc(t)+'</span>').join('\n');end=m.index+w.length
 }
 return (out+esc(code.slice(end))).split('\n').map((s,i)=>'<div data-row="'+(i+1)+'">'+(s||' ')+'</div>').join('')
}
function algoCode(p){
 return `<header><strong>${I('code')}${p.onlyTop?'参考代码':'我的代码'}</strong><small>Java</small><span class="grow"></span>
 ${btn('ahCopy',I('copy','sm')+'<span>复制</span>','quiet','','复制 Java 代码')}${editButton('j'+p.id)}${icon('ahExpand','expand','放大代码','','aMax')}</header>
 <div class="javaScroll" tabindex="0" aria-label="Java 代码"><pre>${javaView(p.code)}</pre></div>`
}
function algoTabs(){
 return [['desc','题目描述','book'],['solve','题解','bolt'],['code','代码','code']].map(([n,t,ic])=>btn('ahTab',I(ic,'sm')+t,'aTab '+(algoTab===n?'active ':'')+(n==='code'?'aSmallCode':''),n)).join('')
}
function algoGradeBar(){
 const g=algoRecord(algoCurrent).grade;
 return `<small>掌握程度</small><div class="row">${[1,2,3].map(i=>btn('ahGrade','<i></i>'+algoGrades[i],'gradeBtn g'+i+(g===i?' on':''),i)).join('')}</div>`
}
function algoPlan(){
 const on=hub.plans.some(p=>p.day===dayKey()&&p.read==='alg:'+algoCurrent);
 return btn('ahPlan',I(on?'check':'plus','sm')+'<span>'+(on?'今日计划':'加入计划')+'</span>','quiet '+(on?'blue':''),'',on?'已加入今日计划':'加入今日计划')
}
window.addEventListener('resize',()=>{
 if(page!=='algoTask')return;
 if(innerWidth>1120)$('.aTask').classList.remove('showSide');
 if(innerWidth>760&&algoTab==='code')showAlgoText();
 if(innerWidth<=760&&$('.aTask.maxCode')){
  $('.aTask').classList.remove('maxCode');
  $('.aMax').outerHTML=icon('ahExpand','expand','放大代码','','aMax');
  algoScroll[algoTab]=$('#aBody').scrollTop;algoTab='code';showAlgoText()
 }
});
function showAlgoText(){
 if(algoTab==='code'&&!matchMedia('(max-width:760px)').matches)algoTab='desc';
 const p=algoBy[algoCurrent],area=$('#aBody'),desc=algoTab==='desc';
 $('.aTask').classList.toggle('codeOnly',algoTab==='code');
 $('.aTabs').innerHTML=algoTabs();
 if(algoTab==='code')return;
 area.innerHTML=`<div class="aTaskTitle"><h1>${esc(algoLabel(p.id))}</h1>${desc?editButton('a'+p.id,'编辑',true):editButton('z'+p.id,'编辑题解')}</div>
 <div class="row aChips">${algPill(p)}<span>${esc(p.topic)}</span>${algoFilters.source==='top'?`<span>${esc(alg.companies[algoFilters.company].name)} · 频度 ${alg.companies[algoFilters.company].frequency[p.id]}</span>`:''}</div>`+
 `<div class="prose aProse">${desc?p.statement:'<h3>解题思路</h3>'+algoSolution(p)+(p.official?`<p><a href="${esc(p.official)}" target="_blank" rel="noopener noreferrer">力扣官方题解 ↗</a></p>`:'')}${algoPictures(p,!desc)}</div>`;
 fillAlgoPictures(area);
 area.scrollTop=algoScroll[algoTab]||0
}
function refreshAlgoEdit(key){
 const p=algoBy[algoCurrent];
 if(key[0]==='j'){
  const el=$('.aCode'),y=el.querySelector('.javaScroll').scrollTop;
  el.innerHTML=algoCode(p);el.querySelector('.javaScroll').scrollTop=y;
  if($('.aTask').classList.contains('maxCode'))el.querySelector('.aMax').outerHTML=icon('ahExpand','shrink','还原代码','','aMax')
 }else{
  algoScroll[algoTab]=$('#aBody').scrollTop;showAlgoText();updateAlgoDirectory();
  document.title=algoLabel(p.id)+' · 卷卷空间'
 }
}
function algoTask(){
 const p=algoBy[algoCurrent],top=algoFilters.source==='top';
 main.innerHTML=`<div class="aTask ${algoSideHidden?'noSide':''}" style="--split:${algoWidth}%">
 <div class="aTaskBar">
 <div class="row">${icon('ahSide','side','展开或收起题目目录')}${btn('ahBack',I('left','sm')+(top?'CodeTop':'Hot 100'),'quiet aBack')}<small class="aCrumb">/　${esc(top?alg.companies[algoFilters.company].name:p.topic)}</small></div>
 <div class="row aPaging">${btn('ahStep',I('left','sm')+'<span>上一题</span>','quiet',-1,'上一题')}<b>${algoPos+1} <span>/ ${algoQueue.length}</span></b>${btn('ahStep','<span>下一题</span>'+I('right','sm'),'quiet',1,'下一题')}${icon('ahRandom','shuffle','按当前筛选随机一题')}</div>
 <div class="row aMini">${algoPlan()}${algoStar(p.id)}<a href="https://leetcode.cn/problems/${p.slug}/" rel="noopener noreferrer" target="_blank" title="打开力扣原题" aria-label="打开力扣原题"><span>力扣原题</span>${I('ne','sm')}</a></div>
 </div>
 <div class="aWorkspace">
 <button aria-label="关闭目录" class="aShade" data-act="ahSide"></button>
 <aside class="aDir"><header><strong>题目目录</strong>${icon('ahSide','side','收起目录')}</header><label class="aSearch">${I('search','sm')}<input type="search" id="dirFind" placeholder="搜索题号或题目" aria-label="在当前题单内搜索"></label><div class="aDirList"></div></aside>
 <div class="aPanels">
 <article class="aReading"><div class="aTabs"></div><div id="aBody"></div><div id="aGrades">${algoGradeBar()}</div></article>
 <div class="aResize" role="separator" aria-orientation="vertical" aria-label="调整题目与代码的宽度" tabindex="0" title="拖动调整宽度，双击还原"></div>
 <section class="aCode">${algoCode(p)}</section></div></div></div>`;
 $('.aPaging [data-v="-1"]').disabled=algoPos===0;$('.aPaging [data-v="1"]').disabled=algoPos===algoQueue.length-1;
 $('.aPaging [data-act=ahRandom]').disabled=algoQueue.length===1;
 $('#dirFind').oninput=e=>algoDirectory(e.target.value);
 algoDirectory();showAlgoText();bindAlgoResize();
 const last=hub.log[0],id='alg:'+p.id;
 if(last?.id!==id||Date.now()-last.time>=30000||JSON.stringify(hub.algoView)!==JSON.stringify(algoFilters)){
  commit(h=>{h.algoView=structuredClone(algoFilters);h.log=h.log.filter(l=>l.id!==id||dayKey(new Date(l.time))!==dayKey());h.log.unshift({id,time:Date.now()})})
 }
}
function bindAlgoResize(){
 const bar=$('.aResize'),wrapper=$('.aPanels');
 const set=x=>{algoWidth=Math.max(33,Math.min(65,x));$('.aTask').style.setProperty('--split',algoWidth+'%');bar.setAttribute('aria-valuenow',Math.round(algoWidth))};
 bar.onpointerdown=e=>{if(e.button===0){bar.setPointerCapture(e.pointerId);e.preventDefault()}};
 bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId)){const r=wrapper.getBoundingClientRect();set((e.clientX-r.x)*100/r.width)}};
 bar.ondblclick=()=>set(44);
 bar.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();set(algoWidth+(e.key==='ArrowRight'?2:-2))}};
 set(algoWidth)
}

function algoAction(a,v,el){
 const n=+v,id=algoCurrent;
 switch(a){
 case 'ahSource':algoFilters=filtersFrom({...algoFilters,source:v});algoClosed.clear();algoHome();break;
 case 'ahReset':algoFilters=filtersFrom({source:algoFilters.source});algoClosed.clear();algoHome();break;
 case 'ahQuick':algoFilters.state=algoFilters.state===v?'':v;algoClosed.clear();algoHome();break;
 case 'ahTags':algoFilters.hideTags=!algoFilters.hideTags;algoHome();break;
 case 'ahPreview':algoPreview(n);break;
 case 'ahFold':{
  const shouldClose=!algoClosed.has(v);
  if(shouldClose)algoClosed.add(v);else algoClosed.delete(v);
  el.nextElementSibling.hidden=shouldClose;el.querySelector('svg').outerHTML=I(shouldClose?'right':'down','sm');break
 }
 case 'ahGroup':{
  const g=$('#ag'+n);if(g.querySelector('.aTable').hidden)g.querySelector('button').click();
  g.scrollIntoView({block:'start'});break
 }
 case 'ahRead':openAlgo(n);break;
 case 'ahJump':openAlgo(n,'desc','queue');break;
 case 'ahExternal':case 'ahExplain':openAlgo(n,a==='ahExplain'?'solve':'desc','external');break;
 case 'ahResume':{
  if(!filteredAlgos().some(p=>p.id===n)){algoFilters=filtersFrom(hub.algoView);algoClosed.clear()}
  openAlgo(n);break
 }
 case 'ahStep':if(algoQueue[algoPos+n])openAlgo(algoQueue[algoPos+n],'desc','queue');break;
 case 'ahRandom':{
  if(page==='algo')captureQueue();
  const pool=algoQueue.filter(x=>page!=='algoTask'||x!==id);
  if(pool.length)openAlgo(pool[Math.floor(Math.random()*pool.length)],'desc','queue');
  break
 }
 case 'ahBack':go('algo');scrollTo(0,algoListTop);break;
 case 'ahTab':algoScroll[algoTab]=$('#aBody').scrollTop;algoTab=v;showAlgoText();break;
 case 'ahSide':{
  const task=$('.aTask');
  if(matchMedia('(max-width:1120px)').matches)task.classList.toggle('showSide');
  else algoSideHidden=task.classList.toggle('noSide');
  if($('.aDirList').clientHeight)algoDirectory($('#dirFind').value);break
 }
 case 'ahExpand':{
  const max=$('.aTask').classList.toggle('maxCode');
  el.outerHTML=icon('ahExpand',max?'shrink':'expand',max?'还原代码':'放大代码','','aMax');break
 }
 case 'ahCopy':{
  const code=algoBy[id].code;
  (async()=>{
   try{await navigator.clipboard.writeText(code);toast('已复制 Java 代码')}
   catch{
    const area=document.createElement('textarea');area.value=code;area.style.cssText='position:fixed;opacity:0;top:0;';document.body.append(area);area.select();
    let copied=false;try{copied=document.execCommand('copy')}finally{area.remove()}
    if(copied)toast('已复制 Java 代码');else{popup('复制 Java 代码','<textarea readonly class="aCopyText"></textarea>');$('.aCopyText').value=code;$('.aCopyText').select()}
   }
  })();break
 }
 case 'ahStar':{
  const value=!algoRecord(n).star;
  if(commit(h=>{h.algo??={};h.algo[n]??={};h.algo[n].star=value})){
   if(page==='star')collection();
   else if(page==='algo')algoHome();
   else{el.outerHTML=algoStar(n);updateAlgoDirectory()}
   toast(value?'已加入收藏':'已取消收藏')
  }break
 }
 case 'ahGrade':{
  const g=algoRecord(id).grade===n?0:n;
  if(commit(h=>{
   h.algo??={};h.algo[id]??={};h.algo[id].grade=g;
   for(const item of h.plans)if(item.day===dayKey()&&item.read==='alg:'+id)item.done=g===3
  })){
   const pool=algoPool(algoFilters);
   $('#aGrades').innerHTML=algoGradeBar();updateAlgoDirectory();toast(g===3?'已掌握 '+hotDone(pool)+' / '+pool.length:g?'已加入待复习':'已取消标记')
  }break
 }
 case 'ahPlan':{
  if(hub.plans.some(x=>x.day===dayKey()&&x.read==='alg:'+id)){go('home');$('#plan').scrollIntoView({block:'center'});break}
  if(commit(h=>h.plans.push({id:newId(),day:dayKey(),done:false,read:'alg:'+id,title:'练习 '+id}))){
   el.outerHTML=algoPlan();toast('已加入今日计划')
  }break
 }
 }
}
window.addEventListener('keydown',e=>{
 if(page!=='algoTask'||modal.open||e.isComposing)return;
 if(e.key==='Escape'){
  if($('.aTask.maxCode'))$('.aMax').click();else $('.aTask')?.classList.remove('showSide')
 }
 if(e.altKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.target.closest('input,textarea,[contenteditable]')){
  e.preventDefault();$('.aPaging [data-v="'+(e.key==='ArrowLeft'?'-1':'1')+'"]').click()
 }
});
