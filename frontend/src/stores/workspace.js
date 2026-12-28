import {profile} from './profile.js'
import {shallowRef} from 'vue'
import {sourceById,customId} from './study.js'
import {$, colors, toast, isURL} from '../utils/dom.js'
import {docs,retiredIds} from './content'
import {validateAlgo,algoLog} from './algorithm.js'
import {checkCourse,courseLog} from './course.js'
import {cleanRich} from '../services/richText.js'
import {verifyEdits} from '../services/fields.js'

const HUB='zhizhan.space.v1',modIcons=['book','code','spark','chat','pen','coffee','music','map','bolt','flag','chip','layers'];
const kinds={note:['笔记','pen'],card:['问答卡','cards'],link:['链接','link']};
const newId=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,k=>(+k^(crypto.getRandomValues(new Uint8Array(1))[0]&15>>+k/4)).toString(16));
import {two,dayKey} from './day'
/** @type {import('../stores/content').Workspace} */
let hub={title:'卷卷空间',mods:[],log:[],plans:[],compact:false};
const workspace=shallowRef(hub)

const findItem=id=>hub.mods.flatMap(m=>m.items).find(x=>x.id===id);
const parentOf=id=>hub.mods.find(m=>m.items.some(x=>x.id===id));
const isId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
// Before the window scene, only an explicit choice stored lake=false.
export function keepScene(data){
 if(data.lake===false&&data.plush===undefined)data.plush=true
}
function checkSpace(data,ingest=false){
 const ids=new Set();
 function check(test){if(!test)throw Error('invalid')}
 function unique(id){check(isId(id)&&!ids.has(id));ids.add(id)}
 function text(v,n=100){check(typeof v==='string'&&v.trim()&&v.length<=n)}
 text(data.title,18);verifyEdits(data.edits,ingest);
 if(data.cc)checkCourse(data.cc,check);
 validateAlgo(data,check,ingest);
 if(data.plush!=null)check(typeof data.plush==='boolean');
 if(data.lake!=null)check(typeof data.lake==='boolean');
 keepScene(data)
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
 for(const l of data.log)check(typeof l.id==='string'&&(courseLog(l.id)||algoLog(l.id)||isId(l.id)||/^d\d+$/.test(l.id)&&docs[+l.id.slice(1)]||/^q\d+-\d+$/.test(l.id)&&(sourceById[l.id.slice(1)]||retiredIds.has(l.id.slice(1))||customId(l.id.slice(1))))&&Number.isFinite(l.time));
 check([data.mods,data.plans,data.log].every(Array.isArray));return data
}
let storeReady=true,rawHub='';
function initHub(){try{rawHub=localStorage.getItem(HUB)||'';if(rawHub)workspace.value=hub=checkSpace(JSON.parse(rawHub),true)}catch{storeReady=false}}
// Let idle guest tabs pick up newly visited topics and plans. Keep the
// optimistic write guard in commit for an edit already in progress.
window.addEventListener('storage',event=>{
 if(profile.save||event.key!==HUB||!event.newValue||document.querySelector('dialog[open] form'))return
 try{
  const next=localStorage.getItem(HUB)
  if(!next||next===rawHub)return
  const value=checkSpace(JSON.parse(next),true)
  if(JSON.stringify(hub.mods)!==JSON.stringify(value.mods)||JSON.stringify(hub.edits)!==JSON.stringify(value.edits))return
  rawHub=next
  replaceSpace(value)
 }catch{/* Keep the last validated space. */}
})
function problem(msg){
 const p=$('#feedback');if(p){p.textContent=msg;p.hidden=false}else toast(msg)
}
export function replaceSpace(value){workspace.value=hub=value}
function commit(fn){
 try{
  if(profile.save){
   const draft=structuredClone(hub)
   fn(draft)
   checkSpace(draft)
   profile.save(null,draft)
   replaceSpace(draft)
   return true
  }
  if(!storeReady)throw Error();
  if((localStorage.getItem(HUB)||'')!==rawHub){problem('另一个页面更新了数据，请刷新后再试。');return false}
  const draft=structuredClone(hub);fn(draft);const v=JSON.stringify(checkSpace(draft));
  localStorage.setItem(HUB,v);rawHub=v;workspace.value=hub=draft;return true
 }catch(e){problem(e.status===413?e.message:'未保存。请检查浏览器的本地存储权限或可用空间。');return false}
}
function record(id){
 if(hub.log[0]?.id===id&&Date.now()-hub.log[0].time<30000&&dayKey(new Date(hub.log[0].time))===dayKey())return;
 commit(h=>{h.log=h.log.filter(l=>l.id!==id||dayKey(new Date(l.time))!==dayKey());h.log.unshift({id,time:Date.now()})})
}

export {workspace,checkSpace,commit,dayKey,findItem,hub,initHub,isURL,kinds,modIcons,newId,parentOf,problem,record,storeReady,two}
