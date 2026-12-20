import { $, I, btn, colors, esc, favs, icon, main, modal, ok, ratio, row, s, save, toast, track, wrapTitle } from "./app.js";
import { go, popup } from "./actions.js";
import { feature } from "./services/feature";
import { calendar, changeMonth, commit, dayKey, download, findItem, historyBlock, home, hub, isURL, kinds, modIcons, newId, parentOf, pathBar, pending, planView, problem, record, resumeBank, visit } from "./space.js";
import { nav } from "./services/navigation";
import { applyEdits } from "./editor.js";
import { toggleMotion } from "./decor.js";
import { markdown, waitForPart, writers } from "./services/loader";
import { algoFavorites, algoRecord } from "./algo.js";
import { ccMarked, courseFavorites } from "./course.js";
import { alg } from "./services/model";

const renderNote=body=>{
 const tmp=document.createElement('template');tmp.innerHTML=markdown.render(body);
 tmp.content.querySelectorAll('a').forEach(a=>{if(!isURL(a.getAttribute('href')))a.removeAttribute('href');else{a.target='_blank';a.rel='noopener noreferrer'}});
 tmp.content.querySelectorAll('img').forEach(img=>{if(!/^data:image\/(?:gif|png|webp|jpe?g);base64,/i.test(img.getAttribute('src')))img.replaceWith(document.createTextNode('〔外部图片 · '+(img.alt||'离线不可用')+'〕'))});
 return tmp.innerHTML
};
let modId='',entryId='',which='',deck=[],turn=0;
const activeMod=()=>hub.mods.find(m=>m.id===modId);
function moduleCard(m){
 const amount=kind=>m.items.filter(t=>t.kind===kind).length;
 const sub=Object.keys(kinds).filter(k=>amount(k)).map(k=>amount(k)+' '+kinds[k][0]).join(' · ');
 return btn('openMod',`<span class="wash" style="--tint:${colors[m.color]}">${I(m.icon)}</span><div class="spread"><span class="tile" style="--color:${colors[m.color]}">${I(m.icon)}</span>${I('ne','muted')}</div><h3>${esc(m.name)}</h3><small>${sub||'还没有内容'}</small>`,'modulecard custom',m.id)
}
const itemStar=item=>icon('itemStar','star',item.star?'取消收藏':'收藏',item.id,item.star?'fav':'');
function itemRow(item){
 const m=parentOf(item.id);
 return `<div class="entryrow row">${btn('openItem',`<span class="tile" style="--color:${colors[m.color]}">${I(kinds[item.kind][1])}</span><div class="grow"><small>${esc(m.name)}　·　${kinds[item.kind][0]}</small><b>${esc(item.title)}</b></div>`,'grow',item.id)}${itemStar(item)}${icon('editItem','pen','编辑内容',item.id)}</div>`
}
function openMod(id){modId=id;which='';go('module')}
function openItem(id){modId=parentOf(id).id;entryId=id;go('entry')}
function moduleView(){
 const m=activeMod(),items=m.items.filter(it=>!which||which===it.kind);
 main.innerHTML=`<div class="reader">${pathBar(m.name,m.id)}
 <div class="dochead"><span class="tile" style="--color:${colors[m.color]}">${I(m.icon)}</span><div class="grow"><h1>${esc(m.name)}</h1></div>
 <div class="tools">${icon('editMod','pen','编辑模块',m.id)}${m.items.some(t=>t.kind==='card')?btn('drill',I('shuffle')+'抽卡练习','outline'):''}${btn('newItem',I('plus')+'添加内容','primary')}</div></div>
 <div class="tabs spaced">${['',...Object.keys(kinds)].map(k=>btn('kind',(k?kinds[k][0]:'全部')+' <em>'+m.items.filter(t=>!k||t.kind===k).length+'</em>',which===k?'on':'',k)).join('')}</div>
 <div class="box">${items.length?items.map(itemRow).join(''):`<div class="empty">${I(which?kinds[which][1]:m.icon)}<h3>${which?'暂无'+kinds[which][0]:'添加第一条学习内容'}</h3><p>可以直接写笔记、导入 Markdown、制作问答卡或保存链接。</p>${btn('newItem',I('plus')+'添加内容','outline')}</div>`}</div></div>`
}
function displayBody(item,quizMode=false){
 if(item.kind==='link')return `<a class="webrow" target="_blank" rel="noreferrer noopener" href="${esc(item.body)}">${I('ne')}${esc(item.body)}</a>`;
 const html=`<div class="prose personal">${item.richHTML||renderNote(item.body)}</div>`;
 if(item.kind==='card')return `<details class="flip"><summary>${I('eye')}<span>查看答案</span><span>收起答案</span></summary>${html}</details>`;
 return html
}
function entryView(){
 const m=activeMod(),item=findItem(entryId);
 main.innerHTML=`<div class="reader">${pathBar(m.name,m.id)}<div class="box">
 <div class="spread"><small>${kinds[item.kind][0]}　·　${dayKey(new Date(item.updated))}</small><div class="row">${itemStar(item)}${item.kind==='note'?icon('noteFile','save','导出 Markdown',item.id):''}${icon('editItem','pen','编辑内容',item.id)}</div></div>
 <h1 class="entrytitle">${esc(item.title)}</h1>${displayBody(item)}</div></div>`;
 record(item.id)
}
function drillView(){
 const m=activeMod(),item=findItem(deck[turn]);
 main.innerHTML=`<div class="reader">${pathBar(m.name,m.id)}${wrapTitle('抽卡练习',esc(m.name),btn('openMod','结束练习','outline',m.id))}<div class="row spaced">${track(ratio(turn+1,deck.length))}<small>${turn+1} / ${deck.length}</small></div><div class="box"><div class="qhead"><h2>${esc(item.title)}</h2>${itemStar(item)}</div>${displayBody(item)}</div><div class="spread">${turn?btn('backCard','上一张','outline'):'<span></span>'}${turn+1===deck.length?btn('openMod','完成练习','primary',m.id):btn('nextCard','下一张'+I('arr'),'primary')}</div></div>`;
 record(item.id)
}
function collection(){
 const items=hub.mods.flatMap(m=>m.items).filter(it=>it.star),qs=favs(),ccfav=ccMarked("star"),afav=alg.rows.filter(p=>algoRecord(p.id).star);
 main.innerHTML=`<div class="reader favoritePage">${wrapTitle('我的收藏','共 '+(items.length+qs.length+ccfav.length+afav.length)+' 条收藏')}
 ${courseFavorites(ccfav)}${algoFavorites(afav)}
 ${items.length?'<div class="box">'+items.map(itemRow).join('')+'</div>':''}
 ${qs.length?`<div class="spread spaced"><h3>八股题库</h3>${btn('random',I('shuffle')+'收藏抽题','outline','star')}</div><div class="box results">${qs.map(q=>row(q).replace('data-v=""','data-v="'+q.id+'"')).join('')}</div>`:''}
 ${!items.length&&!qs.length&&!ccfav.length&&!afav.length?`<div class="box empty">${I('star')}<h3>还没有收藏</h3><p>给喜欢的题目、笔记、问答卡和链接点亮星标。</p>${btn('home','回到首页','outline')}</div>`:''}</div>`
}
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
  if(commit(h=>h.title=t)){modal.close();if(nav.page==='home')home();toast('首页标题已更新')}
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
 case 'resume':if(/^d\d+$/.test(hub.log[0]?.id)&&s.last)resumeBank();else visit(hub.log[0]?.id);break;
 case 'visit':visit(v);break;
 case 'rename':rename();break;
 case 'newMod':editModule();break;
 case 'editMod':editModule(activeMod());break;
 case 'openMod':openMod(v);break;
 case 'openItem':openItem(v);break;
 case 'newItem':editItem();break;
 case 'editItem':editItem(findItem(v));break;
 case 'noteFile':{const item=findItem(v);download(item.title.replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+'.md',item.body,'text/markdown');break}
 case 'itemStar':
  if(commit(h=>{const t=h.mods.flatMap(m=>m.items).find(x=>x.id===v);t.star=!t.star})){
   if(nav.page==='star')collection();else el.outerHTML=itemStar(findItem(v));toast(findItem(v).star?'已收藏':'已取消收藏')
  }break;
 case 'kind':which=v;moduleView();break;
 case 'drill':
  deck=activeMod().items.filter(it=>it.kind==='card').map(it=>it.id);
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  turn=0;go('drill');break;
 case 'nextCard':turn++;go('drill');break;
 case 'backCard':turn--;go('drill');break;
 case 'scene':if(commit(h=>h.lake=v==='lake')){modal.close();if(nav.page==='home')home();else toast('已更新首页插画')}break;
 case 'motion':toggleMotion();break;
 case 'compact':if(commit(h=>h.compact=!!+v))home();break;
 case 'month':changeMonth(v);calendar();break;
 case 'day':popup(v,historyBlock(v));break;
 case 'dropTask':if(commit(h=>h.plans=h.plans.filter(x=>x.id!==v)))planView();break;
 case 'done':if(commit(h=>{const p=h.plans.find(x=>x.id===v);p.done=!p.done}))planView();break;
 case 'confirm':
  if(pending.hub){
    const keys=new Set([...Object.keys(hub.edits||{}),...Object.keys(pending.hub.edits||{})]);
    if(!commit(h=>{delete h.cc;delete h.edits;delete h.algo;delete h.algoView;Object.assign(h,pending.hub)}))return;
    applyEdits(hub.edits,keys)
   }
  nav.ready=false;Object.assign(s,pending.data);save();feature.algo?.resetAlgoState();go('home');toast(ok?'已恢复备份':'当前浏览器无法保存学习进度');break
 }
}


export { activeMod, collection, dismiss, drillView, entryId, entryView, form, moduleCard, moduleView, openItem, openMod, renderNote, spaceAction, which };
