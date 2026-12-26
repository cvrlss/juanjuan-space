import {profile} from '../stores/profile.js'
import {ok, s, save} from '../stores/study.js'
import {$, I, btn, colors, esc, icon, modal, toast} from '../utils/dom.js'
import { go, popup } from "../router/actions.js";
import { feature } from "../router/feature";
import {download, historyBlock, pending, visit} from './space.js'
import {commit, findItem, hub, isURL, modIcons, newId, parentOf, problem, record} from '../stores/workspace.js'
import { nav } from "../router/navigation";
import { discardSuperseded } from "../services/publish";
import { applyEdits } from "../services/fields.js";
import { toggleMotion } from "../utils/decor.js";
import { markdown, waitForPart, writers } from "../services/loader";
import {mountView} from '../router/mount'

const renderNote=body=>{
 const tmp=document.createElement('template');tmp.innerHTML=markdown.render(body);
 tmp.content.querySelectorAll('a').forEach(a=>{if(!isURL(a.getAttribute('href')))a.removeAttribute('href');else{a.target='_blank';a.rel='noopener noreferrer'}});
 tmp.content.querySelectorAll('img').forEach(img=>{if(!/^data:image\/(?:gif|png|webp|jpe?g);base64,/i.test(img.getAttribute('src')))img.replaceWith(document.createTextNode('〔外部图片 · '+(img.alt||'离线不可用')+'〕'))});
 return tmp.innerHTML
};
let modId='',entryId='',which='',deck=[],turn=0;
const activeMod=()=>hub.mods.find(m=>m.id===modId);
function openMod(id){modId=id;which='';go('module')}
function openItem(id){modId=parentOf(id).id;entryId=id;go('entry')}
function moduleView(){
 mountView(feature.personal.ModuleView,{group:activeMod(),filter:which})
}
function entryView(){
 const item=findItem(entryId)
 mountView(feature.personal.EntryView,{group:activeMod(),item})
 record(item.id)
}
function drillView(){
 const item=findItem(deck[turn])
 mountView(feature.personal.DrillView,{group:activeMod(),item,turn,total:deck.length})
 record(item.id)
}
function collection(){mountView(feature.personal.Favorites)}
function journal(){mountView(feature.personal.Journal)}
function dismiss(){
 if($('#revCancel')){$('#revCancel').click();return}
 if(modal.dataset.dirty==='1'&&!confirm('放弃尚未保存的修改？'))return;
 modal.close()
}
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
modal.addEventListener('close',()=>{modal.dataset.dirty='';if(!modal.open)modal.innerHTML=''});
function form(title,body,submit,action,remove=''){
 popup(title,`<form id="editor">${body}<div id="feedback" hidden role="alert"></div>
 <div class="row controls">${remove?'<button type="button" id="remove" class="quiet danger">'+I('trash','sm')+'删除</button>':''}<div class="grow"></div><button type="button" id="cancel" class="outline">取消</button><button class="primary" type="submit">${submit}</button></div></form>`);
 modal.dataset.dirty='';
 const f=$('#editor');f.oninput=()=>modal.dataset.dirty='1';f.onsubmit=e=>{e.preventDefault();action(new FormData(f))};$('#cancel').onclick=dismiss;if(remove)$('#remove').onclick=remove
}
function rename(){
 form('自定义首页标题',`<label>空间名称<input name="title" maxlength="18" required value="${esc(hub.title)}" autofocus></label>`,'保存',fd=>{
  const t=fd.get('title').trim();if(!t)return problem('请填写标题。');
  if(commit(h=>h.title=t)){modal.close();toast('首页标题已更新')}
 });$('#editor input').select()
}
function editModule(m){
 const cur=m||{id:newId(),name:'',items:[],icon:'book',color:(hub.mods.length+1)%colors.length};
 const list=(name,values,checked)=>`<div class="choices">${values.map((v,i)=>`<label><input name="${name}" type="radio" value="${i}" ${checked===i?'checked':''}><span title="${name==='icon'?'图标 '+(i+1):'配色 '+(i+1)}">${name==='icon'?I(v):'<i style="background:'+v+'"></i>'}</span></label>`).join('')}</div>`;
 form(m?'编辑模块':'新建学习模块',`<label>模块名称<input name="name" placeholder="例如，英语学习、项目实践" maxlength="30" required autofocus value="${esc(cur.name)}"></label><p>图标</p>${list('icon',modIcons,modIcons.indexOf(cur.icon))}<p>配色</p>${list('color',colors,cur.color)}`,m?'保存':'创建模块',fd=>{
  const name=fd.get('name').trim();if(!name)return problem('请填写模块名称。');
  if(name==='Claude Code 源码解析'||name==='八股题库'||hub.mods.some(x=>x.id!==cur.id&&x.name===name))return problem('这个名称已在使用，请换一个。');
  const next={...cur,name,icon:modIcons[+fd.get('icon')],color:+fd.get('color')};
  if(commit(h=>{if(m)h.mods[h.mods.findIndex(x=>x.id===cur.id)]=next;else h.mods.push(next)}))openMod(cur.id)
 },m?()=>{
  if(!confirm('删除「'+m.name+'」及其中的 '+m.items.length+' 条内容？此操作无法撤销。'))return;
  if(commit(h=>{h.mods=h.mods.filter(x=>x.id!==m.id);h.log=h.log.filter(l=>!m.items.some(it=>it.id===l.id))}))go('home')
 }:null)
}
function editItem(item){
 if(waitForPart('rich','打开编辑器',()=>editItem(item)))return;

 writers.rich.note(item)
}
function spaceAction(a,v,el){
 switch(a){
 case 'resume':visit(v||hub.log[0]?.id);break;
 case 'visit':visit(v);break;
 case 'rename':rename();break;
 case 'newMod':editModule();break;
 case 'editMod':editModule(activeMod());break;
 case 'openMod':openMod(v);break;
 case 'openItem':openItem(v);break;
 case 'newItem':editItem();break;
 case 'editItem':editItem(findItem(v));break;
 case 'noteFile':{const item=findItem(v);download(item.title.replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+'.md',item.body,'text/markdown');break}
 case 'kind':which=v;moduleView();break;
 case 'drill':
  deck=activeMod().items.filter(it=>it.kind==='card').map(it=>it.id);
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  turn=0;go('drill');break;
 case 'nextCard':turn++;go('drill');break;
 case 'backCard':turn--;go('drill');break;
 case 'scene':if(commit(h=>h.lake=v==='lake')){modal.close();if(nav.page!=='home')toast('已更新首页插画')}break;
 case 'motion':toggleMotion();break;
 case 'compact':commit(h=>h.compact=!!+v);break;
 case 'day':popup(v,historyBlock(v));break;
 case 'calendar':$('#calendar').scrollIntoView({block:'center'});$('#calendar .todaybtn').focus({preventScroll:true});break;
 case 'confirm':{
  const keys=new Set([...Object.keys(hub.edits||{}),...Object.keys(pending.hub?.edits||{})])
  if(profile.restore){
   // Publish both halves of a backup as one patch. Never replace just the
   // notes if the combined record would exceed the server limit.
   try{profile.restore(pending.data,pending.hub||hub)}
   catch(e){problem(e.status===413?e.message:'无法恢复。请确认已同步并检查本机可用空间。');return}
  }else{
   if(pending.hub&&!commit(h=>{delete h.cc;delete h.edits;delete h.algo;delete h.algoView;Object.assign(h,pending.hub)}))return
   Object.assign(s,pending.data)
   save(true)
  }
  if(pending.hub){discardSuperseded(keys);applyEdits(hub.edits,keys)}
  nav.ready=false;feature.algo?.resetAlgoState();go('home')
  toast(ok?'已恢复备份':'当前浏览器无法保存学习进度')
  break
 }
 }
}


export { activeMod, collection, journal, dismiss, drillView, entryId, entryView, form, moduleView, openItem, openMod, renderNote, spaceAction, which };
