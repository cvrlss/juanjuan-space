import { go, popup } from "../router/actions.js";
import {readBackup} from '../services/backup'
import {profile} from '../stores/profile.js'
import {KEY, byId, s} from '../stores/study.js'
import {$, I, btn, colors, esc, ico, icon, main, toast} from '../utils/dom.js'
import { offline } from "../stores/content";
import { editCountButton } from "../services/editor.js";
import { site } from '../services/publish'
import { accountLine } from "./account.js";
import { openItem } from "./modules.js";
import { algoLog, openAlgorithm, readChapter } from "../stores/algorithm.js";
import { courseLog } from "../stores/course.js";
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
import {dayKey,findItem,hub} from '../stores/workspace.js'
import {activity,planTitle} from '../stores/activities'
import {topicPlace} from '../router/places'
import {render} from 'vue'
import Header from '../components/Header.vue'
import Home from '../views/Home.vue'
function topbar(){
 if(document.body.classList.contains('inSpace'))return render(null,$('#top'))
 mountView(Header,{page:nav.page,dark:s.dark},$('#top'))
}
function home(){mountView(Home)}
function historyRow(log){
 const item=activity(log.id)
 if(!item)return ''
 const at=new Date(log.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 const label=item.category+(item.number?' · 第 '+item.number+' 题':'')
 return btn('visit',`<div class="grow"><small>${esc(label)}</small><b>${esc(item.title)}</b></div><small>${at}</small>${I('right','sm')}`,'',item.id)
}
function historyBlock(key){
 const events=hub.log.filter(l=>dayKey(new Date(l.time))===key).map(log=>historyRow(log)).join('');
 const plans=hub.plans.filter(p=>p.day===key).map(p=>`<p class="row">${I(p.done?'task':'flag','sm')}${esc(planTitle(p))}</p>`).join('');
 return `<div class="results">${events}${plans?'<div class="historyplans"><small>当日计划</small>'+plans+'</div>':''}${events||plans?'':'<p class="spaced muted">这一天还没有学习记录。</p>'}</div>`
}
function resumeBank(i=byId[s.last]?.i){
 if(i==null)return go('bank')
 const target=topicPlace(i)
 go('doc',i,target?.id||'',target?.place||0)
}
function visit(id){
 if(algoLog(id))return openAlgorithm(+id.slice(4),'desc','resume');
 if(courseLog(id))return readChapter(+id.slice(3));
 if(/^d\d+$/.test(id))return resumeBank(+id.slice(1))
 else if(id?.startsWith('q')&&byId[id.slice(1)]){const q=byId[id.slice(1)];go('doc',q.i,q.id)}
 else if(findItem(id))openItem(id);else resumeBank()
}
function settings(){
 popup('学习设置',`
 <div class="studyPrefs">
  <section>
   <h3>${I('users','sm')} ${offline?'个人空间':'账号与同步'}</h3>
   ${accountLine()}
   ${!offline&&!site.owner?'<p class="fine">未登录时，个人记录仅在这个浏览器里保存。</p>':''}
   <div class="spread prefRow">私人笔记${btn('go',I('book','sm')+'我的模块','quiet','notes')}</div>
   <div class="spread prefRow">我的首页标题${btn('rename',esc(hub.title)+I('pen','sm'),'quiet')}</div>
  </section>
  <section>
   <h3>${I('eye','sm')} 阅读外观<small>仅此设备</small></h3>
   <div class="spread prefRow">正文字号<div class="row">${btn('size','−','outline','-1','缩小字号')}<b id="size">${s.size}px</b>${btn('size','+','outline','1','放大字号')}</div></div>
   <div class="spread prefRow">外观${btn('theme',I(s.dark?'sun':'moon','sm')+(s.dark?'切换浅色':'切换深色'),'quiet')}</div>
   <div class="spread prefRow sceneChoice"><span>学习页配图</span><div class="switch">${btn('scene','窗边小猫',!hub.lake&&!hub.plush?'on':'','cat')}${btn('scene','毛绒卷卷',hub.plush?'on':'','plush')}${btn('scene','湖畔书房',hub.lake?'on':'','lake')}</div></div>
  </section>
  <details class="dataPrefs">
   <summary>${I('save','sm')} 数据与备份${I('down','sm')}</summary>
   <h4>个人学习记录</h4>
   <p class="fine">包含学习进度、笔记和计划，不含随笔、项目和本机暂存。支持导入旧版八股学习进度。</p>
   <div class="row wrap">${btn('backup',I('save','sm')+'导出备份','outline')}${btn('restore',I('upload','sm')+'恢复备份','outline')}</div>
   <div class="revShare">
    <div class="spread">${editCountButton()}${btn('edition',I('save','sm')+'导出离线网页','outline')}</div>
    <p class="fine">仅导出题目、题解和代码等学习内容，不含个人记录。题库草稿只保存在本机。${offline?'离线修改保存在当前浏览器。':'网站只保留最新公开版。'}</p>
   </div>
  </details>
  <details class="shortcuts">
   <summary>${I('code','sm')} 键盘快捷键${I('down','sm')}</summary>
   <p class="fine">Ctrl / ⌘ + K 搜索　·　Esc 关闭弹窗　·　抽题时用空格查看答案，方向键切题。</p>
  </details>
 </div>`)
}
function download(name,data,mime){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function backup(){download('卷卷空间-个人备份-'+dayKey()+'.json',JSON.stringify({app:KEY,data:s,hub}),'application/json')}
let pending;
$('#load').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  pending=readBackup(await f.text())
  const old=!pending.hub
  const usage=profile.estimate?.(pending.data,pending.hub||hub)
  const summary=usage?'<p class="fine capacity">恢复后预计使用 '+usage.label+'。'+usage.message+'</p>':''
  const confirm=usage?.over?'':btn('confirm','确认恢复','primary')
  popup('恢复备份',`<p class="spaced">${old?'旧版备份只替换八股学习进度、题目收藏和阅读设置。现有个人模块和计划会保留。':'这份备份含 '+pending.hub.mods.length+' 个自建模块和 '+Object.keys(pending.hub.edits||{}).length+' 处内容修改，恢复会替换当前的内容修改、模块、笔记、计划、收藏和进度。'}${site.owner?'恢复后将同步到其他登录设备。':''}</p>${summary}<div id="feedback" hidden></div><div class="row wrap">${btn('backup','先备份当前数据','outline')}${btn('close','取消','outline')}${confirm}</div>`)
 }catch{popup('无法恢复','<p class="spaced">请选择卷卷空间导出的 JSON 备份。</p>')}
};

export {backup,download,historyBlock,historyRow,home,pending,planTitle,resumeBank,settings,topbar,visit}
