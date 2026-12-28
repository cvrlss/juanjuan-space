import {nextTick} from 'vue'
import { go, popup, remember } from "../router/actions.js";
import { cc, docs, offline } from "../stores/content";
import { algoLabel, algoRecord, isAlgoEdit, readChapter } from "../stores/algorithm.js";
import { feature, waitForFeature } from "../router/feature";
import {s,plans} from '../stores/study.js'
import {topicOrders} from '../stores/topicOrder'
import {$, I, all, btn, esc, toast} from '../utils/dom.js'
import {hub, two} from '../stores/workspace.js'
import { editPart, waitForPart, writers } from "./loader";
import { mountOutline, outline, refreshOutline } from "../composables/outline.js";
import { nav } from "../router/navigation";

import { allPublished, site, waitForRevision } from "./publish";
import { exportEdition } from "./export";
import {sectionKey} from './catalog.js'
import {activeChanges,bookFields,edition,hasPublicRevision,revisionValues} from './fields.js'

function editButton(key,text='编辑',compact=false){
 const item=bookFields.get(key),changed=!!hub.edits?.[key]&&!hasPublicRevision(key);
 return btn('revise',I('pen','sm')+(compact?'':'<span>'+text+'</span>'),'quiet bookEdit'+(changed?' changed':'')+(compact?' compactEdit':''),key,item.label+(changed?'，已修改':''))
}
// Keep reading, full-text search and the exported edition on the same revision.
function visibleEdits(forExport=false){
 const data={};
 const published=offline?edition:site.published
 for(const key of new Set([...Object.keys(published),...Object.keys(hub.edits||{})])){
  if(!bookFields.has(key))continue
  if(forExport&&key[0]==='z'&&algoRecord(key.slice(1)).privateSolution){
   if(published[key])data[key]=published[key];
   continue
  }
  data[key]={...published[key],...activeChanges(key,hub.edits)}
 }
 return data
}
async function editionFile(){
 if(!offline)try{await allPublished()}catch{toast('未能获取网站修改，请重试');return}
 try{
  const edits=visibleEdits(true)
  if(topicOrders().length)edits._orders={data:JSON.stringify(topicOrders())}
  if(plans.size)edits._layouts={data:JSON.stringify([...plans].map(([i,p])=>[i,p.rev,p.plan]))}
  await exportEdition(edits)
 }catch{toast('导出未完成，请检查网络后重试')}
}

function ensureEditor(key,resume){
 if(!offline&&!site.owner){toast('请先在学习设置中登录站长账号');return true}
 const group=editPart(key)
 const module=group.startsWith('algo-')?'algo':group.startsWith('bank-')?'bank':'course'
 return waitForFeature(module,resume)||waitForPart(group,'打开内容',resume)||waitForRevision(key,resume)||
        waitForPart(key.startsWith('j')?'java':'rich','打开编辑器',resume)
}
function editContent(key){
 if(ensureEditor(key,()=>editContent(key)))return;

 const type=key.startsWith('j')?'java':'rich';
 writers[type].edit(key)
}
function introMarkup(body){
 return body?`<details class="box intro" ${s.recite?'':'open'}><summary>章节导语</summary><div class="prose md-reading">${body}</div></details>`:''
}
function sectionMarkup(section,j,reading){
 const key=sectionKey(nav.ccIndex,j)
 return `<div class="sectionHeading"><h2>${esc(section.title)}</h2>${editButton(key)}</div>${section.blocks.map(b=>b.html!=null?reading(key,b.html,b.key):(b.img?feature.course.ccFigure(b):feature.course.ccDemo(b.demo))).join('')}`
}
function setupBlocks(scope,step=0,levels=[]){
 scope.querySelectorAll('[data-ccimg]').forEach(el=>{el.src=cc.fig[el.dataset.ccimg].url});
 if(scope.querySelector('#ccFlow'))feature.course.ccStep(step);
 const demo=scope.querySelector('#ccBudget');
 if(demo){
  demo.querySelectorAll('input').forEach((el,i)=>{if(levels[i])el.value=levels[i]});
  demo.oninput=feature.course.ccBudget;feature.course.ccBudget()
 }
}
function refreshRevision(key){
 if(isAlgoEdit(key))return feature.algo.refreshAlgoEdit();
 const type=key[0];
 if(type==='d'){
  document.title=docs[nav.idx].name+' · 卷卷空间'
  nextTick(()=>{const intro=$('.intro');if(intro)intro.open=true})
 }else if(type==='u'){
  document.title=cc.units[nav.ccIndex].title+' · 卷卷空间'
 }
 // Vue patches edited headings and questions first. Preserve position and demo state.
 if(outline){
  const current=outline,y=scrollY
  const anchor=current.targets[current.active],edge=anchor?.getBoundingClientRect().top
  nextTick(()=>{
   if(outline!==current)return
   mountOutline()
   if(!outline)return
   if(anchor&&!anchor.isConnected){
    const next=outline.targets[Math.min(current.active,outline.targets.length-1)]
    next?.scrollIntoView({block:'start',behavior:'instant'})
    toast('当前题目已调整，已定位到相邻内容')
   }else if(y>0&&anchor)scrollBy(0,anchor.getBoundingClientRect().top-edge)
   outline.pin=current.pin&&current.targets[current.pin.index]===outline.targets[current.pin.index]?current.pin:null
   refreshOutline()
   remember()
  })
 }else if(type==='d'&&nav.page==='doc'){
  // An empty topic can receive its first question from another device.
  nextTick(()=>{
   if(!outline&&nav.page==='doc'&&key==='d'+nav.idx){mountOutline();refreshOutline()}
  })
 }
}

function localEditKeys(){
 return Object.keys(hub.edits||{}).filter(key=>bookFields.has(key)&&!hasPublicRevision(key))
}
function editCountButton(){
 const n=localEditKeys().length;
 return n?btn('editList','已修改 '+n+' 项'+I('right','sm'),'quiet blue','','查看已修改的内容'):'<h3>内容修改</h3>'
}
function showEdits(){
 const rows=localEditKeys().reverse().map(key=>{
  const entry=bookFields.get(key);
  return btn('reopen',`<div class="grow"><small>${esc(entry.context())}</small><b class="cut">${esc(isAlgoEdit(key)?algoLabel(+key.slice(1)):revisionValues(key,hub.edits).title)}</b></div>${I('pen','sm')}`,'',key)
 });
 popup('已修改的内容',`<p class="fine spaced">点击一项继续编辑。</p><div class="results">${rows.join('')}</div>`)
}
function openReview(id){
 if(waitForFeature('course',()=>openReview(id))||waitForPart('review','复习题',()=>openReview(id)))return;

 feature.course.ccReview('all');
 const search=$('.ccFind');search.value='Q'+two(id);search.oninput();
 const row=$('#ccQs [data-v="r'+id+'"]')?.closest('details');if(row)row.open=true
}
function reopenEdit(key){
 if(ensureEditor(key,()=>reopenEdit(key)))return;

 if(isAlgoEdit(key)){feature.algo.openAlgo(+key.slice(1),key[0]==='z'?'solve':key[0]==='j'?'code':'desc','external');editContent(key);return}
 const [i,j]=key.slice(1).split('-').map(Number);
 if(key[0]==='r')openReview(i);
 else if(key[0]==='s'||key[0]==='u')readChapter(i,j==null?0:cc.units[i].sections.findIndex(s=>s.uid===j));
 else go('doc',i,key[0]==='q'?key.slice(1):'');
 editContent(key)
}


export {visibleEdits,editButton,editContent,editCountButton,editionFile,introMarkup,openReview,refreshRevision,reopenEdit,sectionMarkup,setupBlocks,showEdits}
