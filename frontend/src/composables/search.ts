import {I, btn, esc, icon, modal, txt} from '../utils/dom.js'
import {docs,cc,alg,offline,pathsJSON,topicNote,type Edits} from '../stores/content'
import {nav} from '../router/navigation'
import {ccTitle,ccTopics,ccMark} from '../stores/course.js'
import {hub, two} from '../stores/workspace.js'
import {algoLabel,algoRecord} from '../stores/algorithm.js'
import {jsonPart} from '../services/loader'
import {allPublished} from '../services/publish'
import {match,type Row,type Hit} from '../utils/match'
import {visibleEdits} from '../services/editor.js'
let turn=0,timer=0,worker:Worker|undefined
let index:Edits|undefined
function entries(full:boolean){
 const rows:Row[]=[['go','bank','学习模块','八股题库','Agent 后端'],['go','course','学习模块',ccTitle,'Claude Code 学习手册 源码 精读'],['go','algo','学习模块','算法','LeetCode Hot 100 Hot100 CodeTop 力扣 算法']]
 if(full&&!offline)rows.push(['go','essays','个人空间','随笔','文章'],['go','projects','个人空间','我的项目','作品'],['go','home','个人空间','学习空间','学习首页'])
 for(const m of hub.mods){
  rows.push(['openMod',m.id,'学习模块',m.name,''])
  if(full)for(const it of m.items)rows.push(['openItem',it.id,m.name,it.title,it.body])
 }
 if(!full)return rows
 for(const d of docs){
  rows.push(['intro',d.i,'八股题库 · '+d.cat,d.name,topicNote(d),'d'+d.i])
  for(const q of d.qs){
   const extra=q.parts?.map(p=>p.t).join(' ')||q.toc||''
   rows.push(['jump',q.id,d.name,q.t,extra,...(q.parts||[q]).map(p=>'q'+p.id)])
  }
 }
 cc.units.forEach((u,n)=>{
  rows.push(['ccRead',n,ccTitle,u.title,ccTopics[n]])
  u.sections.forEach((sec,j)=>{
   const note=ccMark(n,j).note
   if(note)rows.push(['ccNote',n+'-'+j,ccTitle+' · 笔记',sec.title,note])
   rows.push(['ccLoc',n+'-'+j,'Claude Code · '+ccTopics[n],sec.title,'','s'+n+'-'+sec.uid])
  })
 })
 for(const q of cc.q)rows.push(['openReview',q.id,'Claude Code · Q'+two(q.id),q.title,'Q'+two(q.id),'r'+q.id])
 for(const p of alg.rows){
  rows.push(['ahExternal',p.id,'算法 · '+p.topic,algoLabel(p.id),p.topic,'a'+p.id])
  rows.push(['ahExplain',p.id,'算法 · 题解与代码',algoLabel(p.id),txt(algoRecord(p.id).note||''),'z'+p.id,'j'+p.id])
 }
 return rows
}
function edits(){
 const result:Edits={}
 for(const [key,fields] of Object.entries(visibleEdits() as Edits)){
  const parts=result[key]??={}
  for(const [field,text] of Object.entries(fields)){
   if(field!=='title')parts[field]=field==='code'?text:txt(text)
  }
 }
 return result
}
function result(id:number,query:string,items:Hit[],partial=false){
 if(id!==turn||!modal.open||!modal.querySelector('.find:not(.ccFind)'))return
 const mark=(text:string)=>{
  const at=text.toLowerCase().indexOf(query)
  return !query||at<0?esc(text):esc(text.slice(0,at))+'<mark>'+esc(text.slice(at,at+query.length))+'</mark>'+esc(text.slice(at+query.length))
 }
 const info=document.querySelector<HTMLElement>('#info')!
 info.textContent=query?'找到 '+items.length+' 条结果':'学习模块'
 if(partial){
  info.append(' · 正文未加载 ')
  const retry=document.createElement('button')
  retry.className='quiet blue';retry.textContent='重试';retry.onclick=hits
  info.append(retry)
 }
 const list=document.querySelector<HTMLElement>('.hits')!
 list.innerHTML=items.map(([a,key,name,title,summary])=>btn(a,`<div class="grow"><small>${esc(name)}</small><b>${mark(title)}</b>${summary?'<small class="cut">'+mark(summary)+'</small>':''}</div>${I('right','sm')}`,'',String(key))).join('')||'<div class="empty">没有找到匹配项，换个关键词试试。</div>'
 nav.findIndex=0;list.scrollTop=0;list.querySelector('button')?.classList.add('hot')
}
function hits(){
 clearTimeout(timer)
 const box=document.querySelector<HTMLInputElement>('#modal .find')!
 const id=++turn,query=box.value.trim().toLowerCase()
 result(id,query,match(entries(!!query),query,{},{}))
 if(!query)return
 document.querySelector('#info')?.append(' · 正在搜索全文…')
 timer=window.setTimeout(async()=>{
  if(id!==turn||!box.isConnected)return
  let partial=false
  try{await allPublished()}catch{partial=true}
  if(id!==turn||!box.isConnected)return
  const rows=entries(true),changes=edits()
  const fallback=async()=>{
   try{index??=await jsonPart<Edits>('search');result(id,query,match(rows,query,index,changes),partial)}
   catch{result(id,query,match(rows,query,{},changes),true)}
  }
  if(offline||!window.Worker)return fallback()
  try{
   worker??=new Worker(new URL('./search.worker.ts',import.meta.url),{type:'module'})
   worker.onmessage=({data})=>{
    if(data.id!==id)return
    if(data.error)fallback()
    else result(id,query,data.hits,partial)
   }
   worker.onerror=()=>{worker?.terminate();worker=undefined;fallback()}
   worker.postMessage({id,query,rows,changes,url:new URL(pathsJSON.search,location.href).href})
  }catch{fallback()}
 },200)
}
export function search(){
 modal.className=''
 modal.innerHTML=`<div class="findbar row">${I('search')}<input autocomplete="off" placeholder="搜索专题、笔记、题目或 LC 题号" class="find" aria-label="搜索">${icon('close','close','关闭')}</div><div class="fine spaced" id="info"></div><div class="hits results"></div>`
 modal.showModal()
 const box=document.querySelector<HTMLInputElement>('#modal .find')!
 box.oninput=hits;box.focus();hits()
}
