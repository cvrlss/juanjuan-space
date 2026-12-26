import {editorAccent,reading} from '../services/reading'
import {byId} from '../stores/study.js'
import {$, I, esc, modal, toast, txt} from '../utils/dom.js'
import {commit, hub, problem} from '../stores/workspace.js'
import {applyEdits,bookFields,revisionValues} from '../services/fields.js'
import {refreshRevision} from '../services/editor.js'
import {cleanRich,reviewHTML} from '../services/richText.js'
import { feature } from "../router/feature";
import { algoBy, algoLabel, algoRecord, algoSolution } from "../stores/algorithm.js";
import { cc } from '../stores/content'
import { site } from '../services/publish'
import css from './ui.css?inline'
function attachStyles(){
 if(document.getElementById('jj-editor-css'))return
 const style=document.createElement('style')
 style.id='jj-editor-css';style.textContent=css;document.head.append(style)
}
export function edit(key,engine){
 const item=bookFields.get(key)
 if(!item)return
 const search=$('.ccFind')
 const back=search&&{filter:search.value,group:$('#ccQs').dataset.group,offset:modal.scrollTop}
 const values=revisionValues(key,hub.edits),legacy=key[0]==='z'&&!!algoRecord(key.slice(1)).note
 const publicSite=site
 const publish=publicSite?.owner
 const baseVersion=publicSite.versions[key]||0
 if(legacy)values.body=publish?revisionValues(key,{}).body:algoSolution(algoBy[key.slice(1)])
 const local=publish&&!baseVersion&&!legacy&&hub.edits?.[key]
 if(local&&!confirm('这条内容有旧的本机修改。编辑器将显示本机版本，点击「保存到网站」会公开这一项，请先检查是否含私人内容。'))return
 openEditor({key,label:item.label,context:item.context(),fields:item.fields,values,
  submit:publish?'保存到网站':'保存修改',
  notice:publish?(legacy?'仅编辑公开题解，私人记录已排除':'保存后所有人可见'):legacy?'含旧版私人记录，此题解仅保存在当前浏览器。':'仅保存在此浏览器',
  async save(data,touched){
   const diff={}
   for(const [part,value] of Object.entries(data))if(value!==item.fields[part].text)diff[part]=value
   if(publish)return publicSite.publish(key,diff,baseVersion)
   if(legacy){
    if(!touched.has('body')||diff.body===values.body)return true
    diff.body??=item.fields.body.text
   }
   if(JSON.stringify(diff)===JSON.stringify(hub.edits?.[key]||{}))return true
   if(!commit(h=>{
    if(legacy)h.algo[key.slice(1)].privateSolution=true
    h.edits??={};if(Object.keys(diff).length)h.edits[key]=diff;else delete h.edits[key]
   }))return false
   applyEdits(hub.edits,[key]);return true
  },
  finish(saved){
   if(!back){
    modal.close()
    if(saved){refreshRevision(key);toast(publish?'已保存到网站':'修改已保存')}
    return
   }
   feature.course.ccReview(back.group)
   const input=$('.ccFind');input.value=back.filter;input.oninput()
   const selector='#ccQs [data-v="'+key+'"]'
   if(!$(selector)){input.value='';input.oninput()}
   const row=$(selector)?.closest('details')
   if(row){row.open=true;modal.scrollTop=back.offset;row.scrollIntoView({block:'nearest'})}
  }
 },engine)
}

function field(part,f,v){
 if(f.demo)return '<div class="keptDemo">'+I('bolt','sm')+(f.demo==='loop'?'主循环演示':'压缩触发点试算')+' · 保留交互</div>'
 const pic=f.picture?`<img class="revPicture" loading="lazy" alt="原文配图" data-figure="${esc(f.picture)}">`:''
 const inner=f.rich||f.review||f.code?'<div class="revMount"></div>':`<textarea id="edit-${part}" rows="1" maxlength="${f.limit}">${esc(v)}</textarea>`
 return `${pic}<div class="revField" data-part="${part}"><label for="edit-${part}" id="label-${part}">${esc(f.label)}</label>${inner}</div>`
}
// Keep one editor and save lifecycle. The opposite pane and splitter stay interactive.
function dockEditor(host,label,javaPane,opts){
 const task=host.closest('.aTask')
 const locked=[$('#top'),...task.querySelectorAll('.aTaskBar,.aDir,.aShade')].filter(el=>!el.inert)
 const parent=modal.parentNode,next=modal.nextSibling
 const trigger=document.activeElement
 for(const el of locked)el.inert=true
 host.append(modal)
 modal.classList.add('revDock')
 if(javaPane)modal.classList.add('revJava')
 modal.setAttribute('aria-label',label)
 modal.show()
 if(javaPane){
  const narrow=matchMedia('(max-width:760px)')
  narrow.addEventListener('change',()=>{
   if(!narrow.matches)return
   if(modal.classList.contains('revMax'))$('#revFull').click()
   task.querySelector('.aSmallCode').click()
  },opts)
 }else{
  const peek=$('#revPeek')
  peek.onclick=()=>{
   const showing=modal.classList.toggle('revPeeking')
   if(showing&&!modal.querySelector('.javaScroll')){
    const code=task.querySelector('.aCode .javaScroll').cloneNode(true)
    $('#revForm').append(code)
   }
   peek.textContent=showing?'返回题解':'查看代码'
   peek.setAttribute('aria-pressed',String(showing))
  }
 }
 opts.signal.addEventListener('abort',()=>{
  modal.close()
  modal.removeAttribute('aria-label')
  parent.insertBefore(modal,next)
  for(const el of locked)el.inert=false
  trigger?.focus({preventScroll:true})
 })
}
export function openEditor(config,engine){
 attachStyles()
 const {fields,values,key}=config
 const draftKey='jj.draft.1.'+(site?.owner?(config.personal?'admin.':'public.'):'')+key
 let draft={},timer,busy=false,closed=false
 try{
  const raw=JSON.parse(localStorage.getItem(draftKey))
  if(raw?.changes&&confirm((raw.version!=null&&raw.version!==(site?.versions[key]||0)?'网站已有更新，保存草稿前请核对差异。':'')+'有一份未提交的本机草稿（'+new Date(raw.time).toLocaleString()+'）。继续编辑草稿吗？取消将打开已保存的版本。'))draft=raw.changes
 }catch{}
 const touched=new Set(),controls={},life=new AbortController()
 const opts={signal:life.signal}
 const host=/^[zj]\d+$/.test(key)&&$(`.aEditorHost[data-editor="${key}"]`)
 const javaPane=!!host&&key[0]==='j'
 modal.className='revision';modal.dataset.dirty=''
 modal.innerHTML=`<form id="revForm" novalidate>
  <div class="revTop row"><span class="revBadge">${I('pen')}</span><div class="grow"><small>${esc(host?algoLabel(key.slice(1)):config.context)}</small><h2>${esc(config.label)}</h2></div>
  ${host&&!javaPane?'<button type="button" id="revPeek" aria-pressed="false">查看代码</button>':''}
  <button type="button" id="revFull" aria-label="全屏编辑" title="全屏编辑">${I('expand')}</button>
  <button type="button" class="icon" aria-label="关闭并保留草稿" title="关闭并保留草稿" id="revExit">${I('close')}</button></div>
  <div class="revTools" role="toolbar" aria-label="正文格式"></div>
  <div class="revScroll">${config.before||''}${Object.entries(fields).map(([part,f])=>field(part,f,values[part])).join('')}</div>
  <div id="feedback" role="alert" hidden></div>
  <div class="revBottom row">${config.remove?'<button type="button" class="quiet danger" title="删除" aria-label="删除" id="revDelete">'+I('trash','sm')+'</button>':''}
   <div class="grow"><div class="draftLine"><span id="revCount"></span><span id="revState"></span></div><small>${esc(config.notice)}</small></div>
   <button type="button" class="outline" id="revCancel">取消</button><button type="submit" class="primary" title="Ctrl + S">${I('check','sm')}${config.submit}</button></div>
  <div class="revBubble" hidden></div><div class="revMenu" hidden></div>
 </form>`
 if(host)dockEditor(host,config.label,javaPane,opts)
 else if(!modal.open)modal.showModal()
 const form=$('#revForm'),state=$('#revState'),submit=form.querySelector('[type=submit]')
 const manager=engine(form,opts,changed,!!config.personal)
 function count(){
  const len=Object.values(controls).reduce((n,c)=>n+(c.box.hidden?0:c.length()),0)
  $('#revCount').textContent=len+' 字'
 }
 function changed(part){
  if(closed||busy)return
  touched.add(part);modal.dataset.dirty='1';$('#feedback').hidden=true
  state.textContent='编辑中';clearTimeout(timer);timer=setTimeout(writeDraft,650)
 }
 function writeDraft(){
  if(!touched.size||closed)return true
  count()
  try{
   const changes=Object.fromEntries([...touched].map(p=>[p,controls[p].value()]))
   localStorage.setItem(draftKey,JSON.stringify({time:Date.now(),changes,version:site?.versions[key]||0}))
   if(config.draft&&!document.hidden)config.draft(changes)
   state.textContent='草稿已存本机';return true
  }catch{state.textContent='草稿未保存';return false}
 }
 for(const el of form.querySelectorAll('[data-figure]')){
  el.src=cc.fig[el.dataset.figure].url
 }
 for(const box of form.querySelectorAll('[data-part]')){
  const part=box.dataset.part,f=fields[part]
  const recovered=typeof draft[part]==='string'
  const v=recovered?draft[part]:values[part]
  let c
  if(f.rich||f.review||f.code){
   const initial=!config.personal&&!recovered&&!f.code
    ?reading(key,v,part)
    :f.review?reviewHTML(v):v
   const accent=key[0]==='q'&&part==='body'?editorAccent(byId[key.slice(1)],key,v):config.accent
   c=manager.mount(box.querySelector('.revMount'),part,f.code?v:cleanRich(initial,!!config.personal),f,accent)
  }else{
   const el=box.querySelector('textarea')
   el.value=v;el.oninput=()=>changed(part)
   c={value:()=>el.value,length:()=>el.value.length,focus:()=>el.focus(),set:v=>{el.value=v;changed(part)}}
  }
  controls[part]={...c,box}
  if(recovered)touched.add(part)
 }
 config.setup?.(controls,draft,changed,manager)
 if(touched.size){modal.dataset.dirty='1';state.textContent='已载入草稿'}
 count()
 const viewport=javaPane?host.closest('.aPanels'):modal
 const fit=()=>{
  const v=window.visualViewport
  viewport.style.setProperty('--screen',(v?.height||innerHeight)+'px')
  viewport.style.setProperty('--top',(v?.offsetTop||0)+'px')
 }
 fit()
 window.visualViewport?.addEventListener('resize',fit,opts)
 window.visualViewport?.addEventListener('scroll',fit,opts)
 window.addEventListener('pagehide',writeDraft,opts)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)writeDraft()},opts)
 window.addEventListener('beforeunload',e=>{if(!writeDraft()){e.preventDefault();e.returnValue=true}},opts)
 function finish(saved,discard=false){
  closed=true;clearTimeout(timer);life.abort();manager.destroy();modal.dataset.dirty=''
  viewport.style.removeProperty('--screen');viewport.style.removeProperty('--top')
  if(saved||discard)try{localStorage.removeItem(draftKey)}catch{}
  config.finish(saved)
 }
 $('#revFull').onclick=e=>{
  const full=modal.classList.toggle('revMax'),b=e.currentTarget
  b.innerHTML=I(full?'shrink':'expand')
  b.title=full?'退出全屏':'全屏编辑';b.setAttribute('aria-label',b.title)
 }
 $('#revCancel').onclick=()=>{
  if(!busy&&(!touched.size||confirm('放弃这次修改并删除本机草稿？')))finish(false,!!touched.size)
 }
 $('#revExit').onclick=()=>{if(!busy&&(writeDraft()||confirm('草稿未能保存，仍然关闭吗？')))finish(false)}
 if(config.remove)$('#revDelete').onclick=()=>{if(!busy&&config.remove())finish(false,true)}
 const shortcuts=e=>{
  if(e.isComposing)return
  const save=(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'
  if(!save&&e.key!=='Escape')return
  e.preventDefault()
  if(!save)e.stopPropagation()
  if(javaPane&&matchMedia('(max-width:760px)').matches&&!host.closest('.codeOnly'))viewport.querySelector('.aSmallCode').click()
  else if(modal.classList.contains('revPeeking'))$('#revPeek').click()
  else if(!save&&!manager.dismiss?.())$('#revExit').click()
  if(save)form.requestSubmit()
 }
 const keyTarget=host?document:form
 keyTarget.addEventListener('keydown',shortcuts,opts)
 form.onsubmit=async e=>{
  e.preventDefault();if(busy)return
  const data={}
  for(const [part,c] of Object.entries(controls)){
   const f=fields[part]
   if(c.box.hidden)continue
   let v=touched.has(part)?c.value():values[part]
   const rich=f.review||f.rich
   if(!rich&&!f.code)v=v.trim().replace(/[\n\r]+/g,' ')
   const empty=rich?!txt(f.review?reviewHTML(v):v)&&!v.includes('<img'):!v.trim()
   if(empty&&!(f.rich&&['d','s'].includes(key[0]))){c.focus();problem('请填写'+f.label);return}
   if(v.length>(f.limit||150000)){c.focus();problem(f.label+'过长，请精简后保存。');return}
   data[part]=empty?'':v
  }
  if(key[0]==='s'&&!Object.keys(data).some(p=>p[0]==='b'&&fields[p].rich&&data[p])){problem('小节至少要保留一段正文。');return}
  clearTimeout(timer);writeDraft();busy=true;form.inert=true;submit.textContent='保存中…'
  let ok=false
  try{ok=await config.save(data,touched,controls)}
  catch(error){problem(error.message||'保存失败，请重试')}
  finally{busy=false;form.inert=false;submit.textContent=config.submit}
  if(ok)finish(true);else writeDraft()
 }
 if(controls.title&&!matchMedia('(max-width:700px)').matches)controls.title.focus()
 if(host&&matchMedia('(min-width:761px)').matches)(controls.code||controls.body).focus()
 $('.revScroll').scrollTop=0
}
