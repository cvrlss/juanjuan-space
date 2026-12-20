import { go, popup } from "./actions.js";
import { $, I, KEY, OLD, btn, byId, colors, count, empty, esc, favs, ico, icon, main, questions, ratio, revisit, s, toast, valid, wrapTitle } from "./app.js";
import { cc, docs, offline } from "./services/model";
import { cleanRich, editCountButton, verifyEdits } from "./editor.js";
import { accountLine } from "./account.js";
import { openItem } from "./modules.js";
import { algoBy, algoLabel, algoLog, openAlgorithm, readChapter, validateAlgo } from "./algo.js";
import { checkCourse, courseLog } from "./course.js";
import { motionButton, motionOff, resumeLabel, sectionTitle } from "./decor.js";
import { bindKit, studioHero } from "./studio.js";
import { mountView } from "./ui/mount";
import { nav } from "./services/navigation";
// Workspace data is separate from the original question bank.
Object.assign(ico,{
  plus:'M5 12h14M12 5v14',pen:'M4 16L16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
  trash:'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 5v6m4-6v6',
  cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  task:'M3 3h18v18H3Z M7 12l3 3 7-7', house:'M2 11L12 3l10 8m-17-2v12h5v-7h4v7h5V9',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',music:'M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0V5l12-2v13a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 9l12-2',
  cards:'M5 7h16v14H5zM2 17V3h15M10 12h6m-6 4h3',flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0'
});
const HUB='zhizhan.space.v1',modIcons=['book','code','spark','chat','pen','coffee','music','map','bolt','flag','chip','layers'];
const kinds={note:['笔记','pen'],card:['问答卡','cards'],link:['链接','link']};
const newId=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,k=>(+k^(crypto.getRandomValues(new Uint8Array(1))[0]&15>>+k/4)).toString(16));
const two=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
function firstMonth(){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1)}
let month=firstMonth()
/** @type {import('./services/model').Workspace} */
let hub={title:'卷卷空间',mods:[],log:[],plans:[],compact:false};
const isURL=v=>{try{return ['https:','http:'].includes(new URL(v).protocol)}catch{return false}};
const findItem=id=>hub.mods.flatMap(m=>m.items).find(x=>x.id===id);
const parentOf=id=>hub.mods.find(m=>m.items.some(x=>x.id===id));
const isId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
function checkSpace(data,ingest=false){
 const ids=new Set();
 function check(test){if(!test)throw Error('invalid')}
 function unique(id){check(isId(id)&&!ids.has(id));ids.add(id)}
 function text(v,n=100){check(typeof v==='string'&&v.trim()&&v.length<=n)}
 text(data.title,18);verifyEdits(data.edits,ingest);
 if(data.cc)checkCourse(data.cc,check);
 validateAlgo(data,check,ingest);
 if(data.lake!=null)check(typeof data.lake==='boolean');
 if(['我的学习空间','知栈','知栈 · 个人学习空间'].includes(data.title)&&!data.brandVersion)data.title='卷卷空间';
 data.brandVersion=2;
 for(const m of data.mods){
  unique(m.id);text(m.name,30);check(modIcons.includes(m.icon)&&Number.isInteger(m.color)&&!!colors[m.color]);
  for(const it of m.items){unique(it.id);text(it.title,300);text(it.body,4e6);
   check(Object.hasOwn(kinds,it.kind)&&typeof it.star==='boolean'&&Number.isFinite(it.updated));
   if(it.kind==='link')check(isURL(it.body));
   if(it.richHTML!==undefined){text(it.richHTML,4e6);if(ingest)it.richHTML=cleanRich(it.richHTML,true)}
  }
 }
 for(const p of data.plans){unique(p.id);text(p.title,100);check(typeof p.done==='boolean'&&/^\d{4}-\d\d-\d\d$/.test(p.day))}
 for(const l of data.log)check(typeof l.id==='string'&&(courseLog(l.id)||algoLog(l.id)||isId(l.id)||/^d\d+$/.test(l.id)&&docs[+l.id.slice(1)]||/^q\d+-\d+$/.test(l.id)&&byId[l.id.slice(1)])&&Number.isFinite(l.time));
 check([data.mods,data.plans,data.log].every(Array.isArray));return data
}
let storeReady=true,rawHub='';
function initHub(){try{rawHub=localStorage.getItem(HUB)||'';if(rawHub)hub=checkSpace(JSON.parse(rawHub),true)}catch{storeReady=false}}
function problem(msg){
 const p=$('#feedback');if(p){p.textContent=msg;p.hidden=false}else toast(msg)
}
function commit(fn){
 try{
  if(!storeReady)throw Error();
  if((localStorage.getItem(HUB)||'')!==rawHub){problem('另一个页面更新了数据，请刷新后再试。');return false}
  const draft=structuredClone(hub);fn(draft);const v=JSON.stringify(checkSpace(draft));
  localStorage.setItem(HUB,v);rawHub=v;hub=draft;return true
 }catch{problem('未保存。请检查浏览器的本地存储权限或可用空间。');return false}
}
function record(id){
 if(hub.log[0]?.id===id&&Date.now()-hub.log[0].time<30000)return;
 commit(h=>{h.log=h.log.filter(l=>l.id!==id||dayKey(new Date(l.time))!==dayKey());h.log.unshift({id,time:Date.now()})})
}
import Header from './ui/Header.vue'
import Home from './ui/Home.vue'
function topbar(){mountView(Header,{page:nav.page,dark:s.dark},$('#top'))}
function bankBar(){
 return `<div class="bankbar spread"><div class="row">${btn('home',I('left','sm')+'首页','quiet')}${I('right','sm muted')}${btn('go','八股题库','quiet '+(nav.page==='bank'?'blue':''),'bank')}</div><div class="tools">${btn('go',I('star','sm')+'题目收藏 '+favs().length,'quiet','star')}${btn('go',I('clock','sm')+'待复习 '+revisit().length,'quiet '+(nav.page==='clock'?'blue':''),'clock')}${btn('go',I('stats','sm')+'学习进度','quiet '+(nav.page==='stats'?'blue':''),'stats')}</div></div>`
}
function updateBar(){if($('.bankbar'))$('.bankbar').outerHTML=bankBar()}
function pathBar(name,id){
 return `<div class="bankbar row">${btn('home',I('left','sm')+'首页','quiet')}${I('right','sm muted')}${btn('openMod',esc(name),'quiet',id)}</div>`
}
function home(){
 const now=new Date(),t=now.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'}),progress=ratio(count(questions,3),questions.length);
 const resume=hub.log[0]||s.last;
 const lake=`<section class="welcome${motionOff()?' still':''}"><div class="panorama">${$('#vista').innerHTML}</div>${motionButton()}
 <div class="welcomeText"><div class="row date">${I('cal','sm')} ${t}<span>星期${'日一二三四五六'[now.getDay()]}</span></div>
 <div class="row welcomeTitle${hub.title.length>6?' long':''}"><h1>${esc(hub.title)}</h1>${icon('rename','pen','自定义首页标题')}</div>
 <div class="row resume">${btn('resume',(resume?'继续学习':'开始学习')+I('arr'),'primary')}${resumeLabel()}</div></div></section>`;
 mountView(Home,{hero:hub.lake?lake:studioHero(now,t,resume),progress})
 calendar();planView();bindKit()
}
function changeMonth(v){month=+v?new Date(month.getFullYear(),month.getMonth()+Number(v),1):firstMonth()}
function planTitle(p){
 if(algoLog(p.read))return '练习 '+algoLabel(+p.read.slice(4));
 if(!courseLog(p.read))return p.title;
 const i=+p.read.slice(3);
 return '精读 '+two(i+1)+' · '+cc.units[i].title
}
function planView(){
 const today=hub.plans.filter(x=>x.day===dayKey());
 $('#plan').innerHTML=`<div class="spread">${sectionTitle('今日计划','plan')}<small>已完成 ${today.filter(x=>x.done).length} / ${today.length}</small></div>
 <div class="tasks">${today.map(x=>`<div class="task row">${btn('done',`<span class="tick">${x.done?I('check','sm'):''}</span><span>${esc(planTitle(x))}</span>`,'grow '+(x.done?'done':''),x.id)}${algoLog(x.read)?btn('visit','刷题','quiet blue',x.read):courseLog(x.read)?btn('visit','阅读','quiet blue',x.read):''}${icon('dropTask','close','移除计划',x.id)}</div>`).join('')}</div>
 <form id="taskform" class="row">${I('plus','sm')}<input id="tasktitle" autocomplete="off" placeholder="添加今天想完成的学习计划" aria-label="今日计划" maxlength="100" required><button type="submit" class="blue">添加</button></form>`;
 $('#taskform').onsubmit=e=>{e.preventDefault();const title=$('#tasktitle').value.trim();if(title&&commit(h=>h.plans.push({title,id:newId(),day:dayKey(),done:false}))){planView();$('#tasktitle').focus()}}
}
function calendar(){
 const year=month.getFullYear(),m=month.getMonth(),start=(month.getDay()+6)%7,n=new Date(year,m+1,0).getDate(),today=dayKey();
 const studied=new Set(hub.log.map(x=>dayKey(new Date(x.time))));
 const total=[...studied].filter(d=>d.slice(0,7)===dayKey(month).slice(0,7)).length;
 let days='',streak=0,d=new Date();
 if(!studied.has(today))d.setDate(d.getDate()-1);
 while(studied.has(dayKey(d))){streak++;d.setDate(d.getDate()-1)}
 for(let i=1-start;i<=Math.ceil((start+n)/7)*7-start;i++){
  const date=new Date(year,m,i),key=dayKey(date),has=studied.has(key),todayPlan=hub.plans.some(x=>x.day===key);
  days+=btn('day',`<span>${date.getDate()}</span>`,(i<1||i>n?'outside ':'')+(key===today?'today ':'')+(has?'learned':todayPlan?'planned':''),key,key+(has?' 有学习记录':''))
 }
 $('#calendar').innerHTML=`<div class="spread">${sectionTitle('学习日历','calendar')}${btn('month','今天','todaybtn','0','回到本月')}</div>
 <div class="spread month">${icon('month','left','上个月','-1')}<b>${year} 年 ${m+1} 月</b>${icon('month','right','下个月','1')}</div>
 <div class="calgrid">${[...'一二三四五六日'].map(w=>'<small>'+w+'</small>').join('')}${days}</div>
 <div class="totals"><div>${I('book','sm')}<span>本月学习</span><b>${total}</b> 天</div><span class="divider"></span><div>${I('bolt','sm')}<span>连续学习</span><b>${streak}</b> 天</div></div>`
}
function historyRow(log,date=""){
 const {id,time}=log,at=new Date(time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 let t,c;
 if(algoLog(id)){t=algoLabel(+id.slice(4));c='算法 · '+algoBy[+id.slice(4)].topic}
 else if(courseLog(id)){t=cc.units[+id.slice(3)].title;c='Claude Code 源码解析'}
 else if(id.startsWith('q')&&byId[id.slice(1)]){const q=byId[id.slice(1)];t=q.t;c='八股抽题 · '+docs[q.i].name}
 else if(/^d\d+$/.test(id)){t=docs[+id.slice(1)].name;c='八股题库'}
 else {const item=findItem(id);if(!item)return '';t=item.title;c=parentOf(id).name}
 return btn('visit',`<div class="grow"><small>${esc(c)}</small><b class="cut">${esc(t)}</b></div><small>${date?date+"　":""}${at}</small>${I('right','sm')}`,'',id)
}
function historyBlock(key){
 const events=hub.log.filter(l=>dayKey(new Date(l.time))===key).map(log=>historyRow(log)).join('');
 const plans=hub.plans.filter(p=>p.day===key).map(p=>`<p class="row">${I(p.done?'task':'flag','sm')}${esc(planTitle(p))}</p>`).join('');
 return `<div class="results">${events}${plans?'<div class="historyplans"><small>当日计划</small>'+plans+'</div>':''}${events||plans?'':'<p class="spaced muted">这一天还没有学习记录。</p>'}</div>`
}
function journal(){
 const keys=[...new Set([...hub.log.map(x=>dayKey(new Date(x.time))),...hub.plans.map(x=>x.day)])].sort().reverse();
 main.innerHTML=`<div class="reader journal">${wrapTitle('学习足迹','按日期回顾学习内容和计划')}${keys.length?keys.map(k=>`<section class="box"><h3>${k}</h3>${historyBlock(k)}</section>`).join(''):'<div class="box">'+empty('clock','还没有学习记录','打开学习内容后，这里会自动记录你的足迹。').replace('浏览八股题库','进入八股题库')+'</div>'}</div>`
}
function resumeBank(){
 if(s.last){const q=byId[s.last];go('doc',q.i,q.j===0&&s.offset===0?'':q.id,s.offset)}
 else go('bank')
}
function visit(id){
 if(algoLog(id))return openAlgorithm(+id.slice(4),'desc','resume');
 if(courseLog(id))return readChapter(+id.slice(3));
 if(/^d\d+$/.test(id)){const i=+id.slice(1);if(byId[s.last]?.i===i)resumeBank();else go('doc',i)}
 else if(id?.startsWith('q')){const q=byId[id.slice(1)];go('doc',q.i,q.id)}
 else if(findItem(id))openItem(id);else resumeBank()
}
function settings(){
 popup('学习设置',`${accountLine()}<div class="spread spaced"><span>首页标题</span>${btn('rename',esc(hub.title)+I('pen','sm'),'quiet')}</div><div class="spread spaced">正文字号<div class="row">${btn('size','−','outline','-1')}<b id="size">${s.size}px</b>${btn('size','+','outline','1')}</div></div><div class="spread spaced">外观${btn('theme',I(s.dark?'sun':'moon')+(s.dark?'切换浅色':'切换深色'),'outline')}</div>
 <div class="spread spaced"><span>首页插画</span><div class="switch">${btn('scene','毛绒卷卷',hub.lake?'':'on','cat')}${btn('scene','湖畔书房',hub.lake?'on':'','lake')}</div></div>
 <div class="revShare"><div class="spread">${editCountButton()}${btn('edition',I('save','sm')+'导出修订版网页','outline')}</div><p class="fine">修订版包含题目、题解和代码等修改。自建模块、私人笔记、合并了旧版个人记录的题解修改和学习进度仅保存在个人备份中。</p></div>
 <h3>本地数据</h3><p class="fine spaced">${offline?'内容修改保存在此浏览器。':'站长保存的内容对所有访客可见。'}私人笔记、进度和草稿仅保存在此浏览器，请定期备份。支持导入旧版八股学习进度。</p><div class="row wrap">${btn('backup',I('save')+'导出备份','outline')}${btn('restore',I('upload')+'恢复备份','outline')}</div><p class="fine spaced">Ctrl K 搜索　·　Esc 关闭弹窗　·　抽题时用空格查看答案，方向键切题。</p>`)
}
function download(name,data,mime){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function backup(){download('卷卷空间-个人备份-'+dayKey()+'.json',JSON.stringify({app:KEY,data:s,hub}),'application/json')}
let pending;
$('#load').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  const x=JSON.parse(await f.text());if(![KEY,OLD].includes(x.app))throw Error();
  const old=x.app===OLD;
  pending={data:valid(x.data),hub:old?null:checkSpace(x.hub,true)};
  popup('恢复备份',`<p class="spaced">${old?'旧版备份只替换八股学习进度、题目收藏和阅读设置。现有个人模块和计划会保留。':'这份备份含 '+pending.hub.mods.length+' 个自建模块和 '+Object.keys(pending.hub.edits||{}).length+' 处内容修改，恢复会替换当前的内容修改、模块、笔记、计划、收藏和进度。'}</p><div id="feedback" hidden></div><div class="row wrap">${btn('backup','先备份当前数据','outline')}${btn('close','取消','outline')}${btn('confirm','确认恢复','primary')}</div>`)
 }catch{popup('无法恢复','<p class="spaced">请选择卷卷空间导出的 JSON 备份。</p>')}
};

export { backup, bankBar, calendar, changeMonth, checkSpace, commit, dayKey, download, findItem, historyBlock, historyRow, home, hub, initHub, isURL, journal, kinds, modIcons, newId, parentOf, pathBar, pending, planTitle, planView, problem, record, resumeBank, settings, storeReady, topbar, two, updateBar, visit };
