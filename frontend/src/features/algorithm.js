import {reading} from '../services/reading'
import {prepareReadingTables} from '../services/readingTables'
import {$, I, all, btn, esc, icon, modal, toast} from '../utils/dom.js'
import { nav } from "../router/navigation";
import {refreshDay} from '../stores/day'
import {commit, dayKey, hub, newId} from '../stores/workspace.js'
import { go, popup } from "../router/actions.js";
import { algoBy, algoLabel, algoLog, algoRecord, algoSolution, hotDone, hotRows, revisedSolution } from "../stores/algorithm.js";
import { collection } from "./modules.js";
import { alg } from "../stores/content";
import {shallowReactive,reactive,nextTick} from 'vue'
import AlgorithmTask from '../views/AlgorithmTask.vue'
import { waitForPart } from "../services/loader";
import { mountView } from "../router/mount";
let algoTopics;
const tagsOf=rows=>[...new Set(rows.flatMap(p=>p.tags))].sort((a,b)=>a.localeCompare(b,'zh'));
let algoTags,hotTags,topOrder;
function initialize(){algoTopics=[...new Set(hotRows.map(p=>p.topic))];algoTags=tagsOf(alg.rows);hotTags=tagsOf(hotRows);topOrder=new Map(alg.companies[0].order.map((id,i)=>[id,i]))}
function algoPool({source,company}){
 if(source!=='top')return hotRows;
 const freq=alg.companies[company].frequency;
 return alg.rows.filter(p=>freq[p.id])
}
const algoDiff={easy:'简单',medium:'中等',hard:'困难'},algoGrades=['未练习','不会','不熟练','已掌握'];
let algoCurrent=1,algoQueue=[],algoTab='desc',algoPos=0,algoListTop=0,algoFilters,algoClosed=reactive(new Set());
let taskState;
function filtersFrom(v={}){
 const field=(key,valid,def='')=>valid.includes(v[key])?v[key]:def;
 return {source:field('source',['top','hot'],'hot'),company:field('company',Object.keys(alg.companies),'0'),diff:field('diff',Object.keys(algoDiff)),tag:field('tag',v.source==='top'?algoTags:hotTags),state:field('state',['0','1','2','3','todo','star','revised']),query:typeof v.query==='string'?v.query.slice(0,160):'',mode:field('mode',['topic','flat','difficulty'],'topic'),hideTags:v.hideTags===true}
}
function resetAlgoState(){
 algoFilters=filtersFrom(hub.algoView);algoQueue=[];algoListTop=0;algoClosed.clear()
}
// Account preferences can arrive after the initial list or question has mounted.
export function restoreAlgoView(){
 if(!algoFilters||JSON.stringify(algoFilters)===JSON.stringify(filtersFrom(hub.algoView)))return;
 resetAlgoState();
 if(nav.page==='algo')algoHome();
 else if(nav.page==='algoTask'){
  prepareQueue(algoCurrent,'resume');
  renderTask()
 }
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
import Algorithm from '../views/Algorithm.vue'
import '../styles/algo.css'
function algoHome(){
 if(!algoFilters)resetAlgoState();
 const f=algoFilters,top=f.source==='top',last=hub.log.find(l=>algoLog(l.id));
 const result=shallowReactive(listSummary())
 mountView(Algorithm,{result,closed:algoClosed,trackIndex:algoIndexTrack,filters:f,top,last:last&&+last.id.slice(4),tags:top?algoTags:hotTags,
   difficulty:algoDiff,grades:algoGrades,companies:alg.companies,updated:alg.updated,
   onFilter:(key,v)=>{f[key]=v;algoClosed.clear();Object.assign(result,listSummary())}})
}
function listSummary(){
 const items=filteredAlgos()
 return {
  count:items.length,groups:algoGroups(items),done:hotDone(items),
  showIndex:algoFilters.mode!=='flat'&&algoFilters.source!=='top',
  topics:new Set(items.map(p=>p.topic)).size,company:alg.companies[algoFilters.company],
  todo:algoPool(algoFilters).filter(p=>[1,2].includes(algoRecord(p.id).grade)).length
 }
}
function captureQueue(y=scrollY){
 algoQueue=algoGroups(filteredAlgos()).flatMap(([,items])=>items.map(p=>p.id));algoListTop=y
}
function algoIndexTrack(){
 if(nav.page!=='algo'||!$('.aIndex'))return;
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

function prepareQueue(id,origin){
 if(!algoFilters)resetAlgoState();
 if(origin==='list')captureQueue();
 if(origin==='resume')captureQueue(0);
 if(origin==='external'||!algoQueue.includes(id)){
  const source=algoBy[id].onlyTop?'top':algoFilters.source;
  const company=alg.companies[algoFilters.company].frequency[id]?algoFilters.company:'0';
  algoFilters=filtersFrom({source,company});
  algoClosed.clear();captureQueue(0)
 }
 algoPos=algoQueue.indexOf(id)
}
function openAlgo(id,tab='desc',origin='list'){
 if(!algoBy[id]||waitForPart('algo-'+id,algoLabel(id),()=>openAlgo(id,tab,origin)))return;
 prepareQueue(id,origin);
 algoCurrent=id;algoTab=tab;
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
 for(const el of scope.querySelectorAll('img[data-algimg]:not([src])')){
  el.src=alg.images[el.dataset.algimg][2]
 }
}
function algoPreview(id){
 if(waitForPart('algo-'+id,algoLabel(id),()=>algoPreview(id)))return;

 const p=algoBy[id];
 popup(esc(algoLabel(id)),`<div class="row spaced">${algPill(p)}<small>${esc(p.topic)}</small><span class="grow"></span>${btn('ahRead','进入练习'+I('arr','sm'),'primary',id)}</div><div class="prose aProse md-reading">${reading('a'+p.id,p.statement)}${algoPictures(p)}<details><summary>解题思路</summary>${algoSolution(p,reading('z'+p.id,p.explain))}</details></div>`);
 for(const el of modal.querySelectorAll('.aPictures img')){el.removeAttribute('data-pic');el.removeAttribute('tabindex');el.removeAttribute('role')}
 prepareReadingTables(modal)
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
function refreshAlgoEdit(){
 updateAlgoDirectory()
 document.title=algoLabel(algoCurrent)+' · 卷卷空间'
}
export function syncTask(){
 if(!taskState)return
 const r=algoRecord(algoCurrent)
 taskState.star=!!r.star
 taskState.grade=r.grade||0
 updateAlgoDirectory()
}
function renderTask(){
 const problem=algoBy[algoCurrent],top=algoFilters.source==='top'
 const company=alg.companies[algoFilters.company],record=algoRecord(algoCurrent)
 taskState=shallowReactive({
  star:!!record.star,grade:record.grade||0
 })
 mountView(AlgorithmTask,{
  problem,top,company:company.name,frequency:company.frequency[algoCurrent]||0,
  position:algoPos,total:algoQueue.length,state:taskState,grades:algoGrades,
  difficulty:algoDiff[problem.difficulty],initialTab:algoTab,directory:algoDirectory,
  highlight:javaView,pictures:algoPictures,loadPictures:fillAlgoPictures
 })
}
function algoTask(){
 renderTask()
 const last=hub.log[0],id='alg:'+algoCurrent;
 if(last?.id!==id||Date.now()-last.time>=30000||JSON.stringify(hub.algoView)!==JSON.stringify(algoFilters)){
  commit(h=>{h.algoView=structuredClone(algoFilters);h.log=h.log.filter(l=>l.id!==id||dayKey(new Date(l.time))!==dayKey());h.log.unshift({id,time:Date.now()})})
 }
}
function algoAction(a,v,el){
 const n=+v,id=algoCurrent;
 switch(a){
 case 'ahSource':
  algoFilters=filtersFrom({...algoFilters,source:v});
  if(hub.algoView?.source!==algoFilters.source)commit(h=>{h.algoView=structuredClone(algoFilters)});
  algoClosed.clear();algoHome();break;
 case 'ahReset':algoFilters=filtersFrom({source:algoFilters.source});algoClosed.clear();algoHome();break;
 case 'ahQuick':algoFilters.state=algoFilters.state===v?'':v;algoClosed.clear();algoHome();break;
 case 'ahTags':algoFilters.hideTags=!algoFilters.hideTags;algoHome();break;
 case 'ahPreview':algoPreview(n);break;
 case 'ahFold':{
  const shouldClose=!algoClosed.has(v);
  if(shouldClose)algoClosed.add(v);else algoClosed.delete(v);
  break
 }
 case 'ahGroup':{
  const g=$('#ag'+n);if(g.querySelector('.aTable').hidden)g.querySelector('button').click();
  nextTick(()=>g.scrollIntoView({block:'start'}));break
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
  if(nav.page==='algo')captureQueue();
  const pool=algoQueue.filter(x=>nav.page!=='algoTask'||x!==id);
  if(pool.length)openAlgo(pool[Math.floor(Math.random()*pool.length)],'desc','queue');
  break
 }
 case 'ahBack':go('algo');scrollTo(0,algoListTop);break;
 case 'ahCopy':{
  const code=algoBy[id].code;
  (async()=>{
   try{await navigator.clipboard.writeText(code);toast('已复制 Java 代码')}
   catch{
    const area=document.createElement('textarea');area.value=code;area.style.cssText='position:fixed;opacity:0;top:0;';document.body.append(area);area.select();
    let copied=false;try{copied=document.execCommand('copy')}finally{area.remove()}
    if(copied)toast('已复制 Java 代码')
    else if(modal.open)toast('请在代码栏选中文字后复制')
    else{popup('复制 Java 代码','<textarea readonly class="aCopyText"></textarea>');$('.aCopyText').value=code;$('.aCopyText').select()}
   }
  })();break
 }
 case 'ahStar':{
  const value=!algoRecord(n).star;
  if(commit(h=>{h.algo??={};h.algo[n]??={};h.algo[n].star=value})){
   if(nav.page==='star')collection();
   else if(nav.page==='algo')algoHome();
   else{taskState.star=value;updateAlgoDirectory()}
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
   taskState.grade=g;updateAlgoDirectory();toast(g===3?'已掌握 '+hotDone(pool)+' / '+pool.length:g?'已加入待复习':'已取消标记')
  }break
 }
 case 'ahPlan':{
   refreshDay()
  if(hub.plans.some(x=>x.day===dayKey()&&x.read==='alg:'+id)){go('home');$('#plan').scrollIntoView({block:'center'});break}
  if(commit(h=>h.plans.push({id:newId(),day:dayKey(),done:false,read:'alg:'+id,title:'练习 '+id}))){
   toast('已加入今日计划')
  }break
 }
 }
}
export { algoAction, algoCurrent, algoDiff, algoGrades, algoHome, algoTags, algoTask, initialize, openAlgo, refreshAlgoEdit, resetAlgoState };
