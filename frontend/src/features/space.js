import { go, popup } from "../router/actions.js";
import {KEY, OLD, byId, count, questions, ratio, s, valid} from '../stores/study.js'
import {$, I, btn, colors, esc, ico, icon, main, toast} from '../utils/dom.js'
import { cc, docs, offline } from "../stores/content";
import { editCountButton } from "../services/editor.js";
import { site } from '../services/publish'
import { accountLine } from "./account.js";
import { openItem } from "./modules.js";
import { algoBy, algoLabel, algoLog, openAlgorithm, readChapter } from "../stores/algorithm.js";
import { courseLog } from "../stores/course.js";
import { motionButton, motionOff, resumeLabel } from "../utils/decor.js";
import { bindKit, studioHero } from "../utils/studio.js";
import { mountView } from "../router/mount";
import { nav } from "../router/navigation";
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
import {checkSpace,dayKey,findItem,hub,parentOf,two} from '../stores/workspace.js'
import Header from '../components/Header.vue'
import Home from '../views/Home.vue'
function topbar(){mountView(Header,{page:nav.page,dark:s.dark},$('#top'))}
function home(){
 const now=new Date(),t=now.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'}),progress=ratio(count(questions,3),questions.length);
 const resume=hub.log[0]||s.last;
 const lake=`<section class="welcome${motionOff()?' still':''}"><div class="panorama">${$('#vista').innerHTML}</div>${motionButton()}
 <div class="welcomeText"><div class="row date">${I('cal','sm')} ${t}<span>星期${'日一二三四五六'[now.getDay()]}</span></div>
 <div class="row welcomeTitle${hub.title.length>6?' long':''}"><h1>${esc(hub.title)}</h1>${icon('rename','pen','自定义首页标题')}</div>
 <div class="row resume">${btn('resume',(resume?'继续学习':'开始学习')+I('arr'),'primary')}${resumeLabel()}</div></div></section>`;
 mountView(Home,{hero:hub.lake?lake:studioHero(now,t,resume),progress})
 bindKit()
}
function planTitle(p){
 if(algoLog(p.read))return '练习 '+algoLabel(+p.read.slice(4));
 if(!courseLog(p.read))return p.title;
 const i=+p.read.slice(3);
 return '精读 '+two(i+1)+' · '+cc.units[i].title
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
function resumeBank(){
 if(byId[s.last]){const q=byId[s.last];go('doc',q.i,q.j===0&&s.offset===0?'':q.id,s.offset)}
 else go('bank')
}
function visit(id){
 if(algoLog(id))return openAlgorithm(+id.slice(4),'desc','resume');
 if(courseLog(id))return readChapter(+id.slice(3));
 if(/^d\d+$/.test(id)){const i=+id.slice(1);if(byId[s.last]?.i===i)resumeBank();else go('doc',i)}
 else if(id?.startsWith('q')&&byId[id.slice(1)]){const q=byId[id.slice(1)];go('doc',q.i,q.id)}
 else if(findItem(id))openItem(id);else resumeBank()
}
function settings(){
 popup('学习设置',`${accountLine()}<div class="spread spaced"><span>首页标题</span>${btn('rename',esc(hub.title)+I('pen','sm'),'quiet')}</div><div class="spread spaced">正文字号<div class="row">${btn('size','−','outline','-1')}<b id="size">${s.size}px</b>${btn('size','+','outline','1')}</div></div><div class="spread spaced">外观${btn('theme',I(s.dark?'sun':'moon')+(s.dark?'切换浅色':'切换深色'),'outline')}</div>
 <div class="spread spaced"><span>首页插画</span><div class="switch">${btn('scene','毛绒卷卷',hub.lake?'':'on','cat')}${btn('scene','湖畔书房',hub.lake?'on':'','lake')}</div></div>
 <div class="revShare"><div class="spread">${editCountButton()}${btn('edition',I('save','sm')+'导出修订版网页','outline')}</div><p class="fine">修订版包含题目、题解和代码等修改。自建模块、私人笔记、合并了旧版个人记录的题解修改和学习进度不会写入公开网页。</p></div>
 <h3>个人备份</h3><p class="fine spaced">${offline?'内容修改和个人记录保存在此浏览器。':'站长发布后，刷新即可看到最新内容。网站不保留编辑历史。未登录时个人记录仅保存在此浏览器。'}未保存的草稿不会同步，请定期备份。支持导入旧版八股学习进度。</p><div class="row wrap">${btn('backup',I('save')+'导出备份','outline')}${btn('restore',I('upload')+'恢复备份','outline')}</div><p class="fine spaced">Ctrl K 搜索　·　Esc 关闭弹窗　·　抽题时用空格查看答案，方向键切题。</p>`)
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
  popup('恢复备份',`<p class="spaced">${old?'旧版备份只替换八股学习进度、题目收藏和阅读设置。现有个人模块和计划会保留。':'这份备份含 '+pending.hub.mods.length+' 个自建模块和 '+Object.keys(pending.hub.edits||{}).length+' 处内容修改，恢复会替换当前的内容修改、模块、笔记、计划、收藏和进度。'}${site.owner?'恢复后将同步到其他登录设备。':''}</p><div id="feedback" hidden></div><div class="row wrap">${btn('backup','先备份当前数据','outline')}${btn('close','取消','outline')}${btn('confirm','确认恢复','primary')}</div>`)
 }catch{popup('无法恢复','<p class="spaced">请选择卷卷空间导出的 JSON 备份。</p>')}
};

export {backup,download,historyBlock,historyRow,home,pending,planTitle,resumeBank,settings,topbar,visit}
