import {nextTick} from 'vue'
import { go, popup, remember } from "../router/actions.js";
import { cc, docs, offline, originals } from "../stores/content";
import { algoLabel, algoRecord, isAlgoEdit, readChapter, registerAlgoFields } from "../stores/algorithm.js";
import { feature, waitForFeature } from "../router/feature";
import {s,installPlan,plans} from '../stores/study.js'
import {setOrder,topicOrders} from '../stores/topicOrder'
import {$, I, all, btn, esc, toast, txt} from '../utils/dom.js'
import {hub, isURL, two} from '../stores/workspace.js'
import { editPart, waitForPart, writers } from "./loader";
import { mountOutline, outline, refreshOutline } from "../composables/outline.js";
import { nav } from "../router/navigation";

import { allPublished, site, waitForRevision } from "./publish";
import { exportEdition } from "./export";
import { ccTitle } from "../stores/course.js";
// Each entry keeps its original content. Only changed fields reside in the personal backup.
const bookFields=new Map(),bankImages=new Map();
const sectionKey=(n,j)=>'s'+n+'-'+cc.units[n].sections[j].uid;
function bookIndex(){
 bookFields.clear();registerAlgoFields();
 const title=(label,text,limit=300)=>({label,text,limit}),rich=(label,text)=>({label,text,rich:true}),long=(label,text)=>({label,text,review:true,long:true,limit:150000});
 function add(key,label,fields,write,context){
  bookFields.set(key,{label,fields,write,context})
 }
 docs.forEach((d,i)=>{
  const name=d.name;
  add('d'+i,'编辑专题',{title:title('专题名称',d.title,100),body:rich('章节导语',d.intro)},v=>{
   d.title=v.title;d.name=v.title===bookFields.get('d'+i).fields.title.text?name:v.title.replace(/^[^\p{L}\p{N}]+/u,'')||v.title;
   d.intro=v.body;d.text=txt(v.body)
  },()=>d.cat+' · 八股题库');
  for(const q of d.qs.flatMap(card=>card.parts||[card])){
   const toc=q.toc,base=esc(q.t),number=q.t.match(/^\d+[.、]\s*/)?.[0]||'',label=q.t.slice(number.length);
   add('q'+q.id,'编辑题目',{title:title('题目',label,500),body:rich('答案',q.a)},v=>{
    // Some saved titles already start with the auto-number. Keep the stored text intact.
    const display=number&&v.title.startsWith(number)?v.title.slice(number.length):v.title
    q.t=number+display;
    if(toc)q.toc=v.title===label?toc:undefined;
    q.h=v.title===label?(q.heading||base):'<span style="color:#2058a8">'+esc(number.trim())+'</span> <span style="color:#1c304b">'+esc(display)+'</span>';
    q.a=v.body;q.body=txt(v.body)
   },()=>d.name+' · 第 '+(q.j+1)+' 题')
  }
 });
 cc.units.forEach((u,n)=>{
  add('u'+n,'编辑篇名',{title:title('篇名',u.title,80)},v=>u.title=v.title,()=>ccTitle+' · 第 '+(n+1)+' 篇');
  u.sections.forEach((sec,j)=>{
   const fields={title:title('小节标题',sec.title)};
   sec.blocks.forEach((b,k)=>{
    if(b.html!=null)fields[b.key]=rich('正文',b.html);
    if(b.img)fields[b.key]={...title('图注',b.cap,800),picture:b.img};
    if(b.demo)fields[b.key]={demo:b.demo}
   });
   add(sectionKey(n,j),'编辑小节',fields,v=>{
    sec.title=v.title;delete sec.body;
    sec.blocks.forEach((b,k)=>{
     if(b.html!=null)b.html=v[b.key];
     if(b.img)b.cap=v[b.key]
    })
   },()=>u.title+' · 第 '+(j+1)+' 节')
  })
 });
 cc.q.forEach(q=>{
  const base=q.answer.slice();
  add('r'+q.id,'编辑复习题',{
   title:title('题目',q.title),body:long('参考答案',reviewText(q)),
   ask:long('想一想',q.answer[2]),why:long('追问解答',q.explanation||'')
  },v=>{
   q.title=v.title;q.answer=[base[0],base[1],v.ask];q.response=v.body;q.explanation=v.why
  },()=>cc.units[q.topic].title+' · Q'+two(q.id))
 })
}
function reviewText(q){return q.response??q.answer.slice(0,2).flatMap(t=>t.split('~')).join('\n')}
function initEditor(){
 for(const [key,tag] of Object.entries(originals))bankImages.set(key,tag)
 bookIndex()
}
// Rebuild allowed markup in an inert tree. Do not transfer arbitrary attributes or CSS.
const richTags=new Set('P DIV BR HR UL OL LI H1 H2 H3 H4 H5 H6 STRONG B I EM U S DEL MARK SUB SUP CODE PRE ASIDE BLOCKQUOTE A SPAN TABLE THEAD TBODY TFOOT TR TH TD'.split(' '));
const reviewPrefix='<!--jj-rich-v1-->';
export const minColumnWidth=64;
// The cell attributes are the source of truth. Never copy table/col CSS from pasted HTML.
function sizeTable(table){
 const row=table.rows[0]
 if(!row||![...row.cells].some(c=>c.hasAttribute('colwidth')))return
 const cols=document.createElement('colgroup'),wrap=document.createElement('div')
 let total=0,fixed=true
 for(const cell of row.cells){
  const widths=(cell.getAttribute('colwidth')||'').split(',').map(Number)
  for(let i=0;i<cell.colSpan;i++){
   const col=document.createElement('col')
   if(widths[i])col.style.width=widths[i]+'px'
   else fixed=false
   total+=widths[i]||minColumnWidth
   cols.append(col)
  }
 }
 table.style[fixed?'width':'minWidth']=total+'px'
 table.prepend(cols)
 wrap.className='tableWrapper'
 table.replaceWith(wrap)
 wrap.append(table)
}
const reviewHTML=v=>v.startsWith(reviewPrefix)?v.slice(reviewPrefix.length):v.split('\n').map(t=>'<p>'+esc(t)+'</p>').join('');
function cleanRich(input,personal=false){
 const src=document.createElement('template'),out=document.createElement('template');
 src.innerHTML=input;
 const color=v=>/^(?:#[\da-f]{3,8}|rgb\(\d{1,3}, \d{1,3}, \d{1,3}\))$/i.test(v)?v:'';
 function walk(node,parent,level){
  if(node.nodeType===3){parent.append(document.createTextNode(node.data));return}
  if(node.nodeType!==1||level>70||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
  let tag=node.tagName;
  if(tag==='IMG'){
   const markup=bankImages.get(node.dataset.bankPic??node.dataset.pic);
   if(markup){const tpl=document.createElement('template');tpl.innerHTML=markup;parent.append(tpl.content)}
   else if(personal&&/^data:image\/(?:gif|png|webp|jpe?g);base64,[\w+/=]+$/i.test(node.getAttribute('src'))){
    const img=document.createElement('img');img.src=node.getAttribute('src');img.alt=node.alt;parent.append(img)
   }else if(node.alt)parent.append(document.createTextNode('〔图片 · '+node.alt+'〕'));
   return
  }
  if(['STYLE','SCRIPT','OBJECT','IFRAME','TEMPLATE','NOSCRIPT','FORM','INPUT','TEXTAREA','LABEL','META'].includes(tag))return;
  let child=parent;
  const st=node.style;
  if(tag==='DEL'||tag==='STRIKE')tag='S';
  if(tag==='SPAN'&&node.classList.contains('bookMark'))tag='MARK';
  if(richTags.has(tag)){
   child=document.createElement(tag.toLowerCase());
   if(tag==='A'){
    const url=node.getAttribute('href')||'';
    if(isURL(url)){child.setAttribute('href',url);child.target='_blank';child.rel='noopener noreferrer'}
   }
   if(tag==='OL'&&/^\d{1,6}$/.test(node.getAttribute('start')))child.start=node.start;
   if(tag==='UL'&&node.dataset.type==='taskList')child.dataset.type='taskList';
   if(tag==='LI'&&node.dataset.type==='taskItem'){
    child.dataset.type='taskItem';child.dataset.checked=String(node.dataset.checked==='true')
   }
   if(tag==='CODE'&&/^language-[a-z0-9_-]+$/i.test(node.className))child.className=node.className;
   if(tag==='ASIDE'){
    child.className=['info','color2','warning','extra'].includes(node.className)?node.className:'info';
    if(/^\d{1,12}$/.test(node.dataset.pick))child.dataset.pick=node.dataset.pick
   }
   if(tag==='MARK')child.style.backgroundColor=color(st.backgroundColor)||'#ffe1a0';
   if(tag==='SPAN'){
    if(color(st.color))child.style.color=st.color;
    else if(st.color==='var(--ink, var(--primary))'||st.color.startsWith('var(--ink,'))child.style.color='#7350bd';
    if(color(st.backgroundColor))child.style.backgroundColor=st.backgroundColor;
    if(/^(12|14|16|18|20|24|28|32)px$/.test(st.fontSize))child.style.fontSize=st.fontSize;
    if(/^(bold|[6-9]00)$/.test(st.fontWeight))child.style.fontWeight='bold';
    if(st.fontStyle==='italic')child.style.fontStyle='italic';
    if(['underline','line-through'].includes(st.textDecorationLine))child.style.textDecoration=st.textDecorationLine;
    if(/^hljs-[\w-]+$/.test(node.className)&&parent.closest('pre'))child.className=node.className
   }
   if(/^(P|DIV|H[1-6]|TD|TH|LI)$/.test(tag)){
    if(['left','center','right'].includes(st.textAlign))child.style.textAlign=st.textAlign;
    if(/^(1|1\.25|1\.5|1\.8|2|2\.5)$/.test(st.lineHeight))child.style.lineHeight=st.lineHeight;
    if(/^[2468]em$/.test(st.paddingLeft))child.style.paddingLeft=st.paddingLeft;
    if(['TD','TH'].includes(tag))for(const key of ['colspan','rowspan']){
     const n=Number(node.getAttribute(key));if(Number.isInteger(n)&&n>1&&n<=50)child.setAttribute(key,n)
    }
   }
   if((tag==='TD'||tag==='TH')&&node.hasAttribute('colwidth')){
    const widths=node.getAttribute('colwidth').split(',');
    if(widths.length===child.colSpan&&widths.every(w=>/^\d{1,4}$/.test(w)&&+w<=4096)&&widths.some(Number))
     child.setAttribute('colwidth',widths.map(w=>+w?Math.max(minColumnWidth,+w):0).join(','))
   }
   if((tag==='SPAN'&&!child.attributes.length)||(tag==='DIV'&&node.classList.contains('tableWrapper')))child=parent;
   else parent.append(child)
  }
  for(const n of node.childNodes)walk(n,child,level+1)
  if(tag==='TABLE')sizeTable(child)
 }
 for(const n of src.content.childNodes)walk(n,out.content,0);
 return out.innerHTML
}
function verifyEdits(edits,ingest=false){
 if(edits===undefined)return;
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 if(!obj(edits))throw Error('edits');
 for(const [key,entry] of Object.entries(edits)){
  const item=bookFields.get(key);
  if(!item||!obj(entry))throw Error('entry');
  for(const [part,value] of Object.entries(entry)){
   const f=item.fields[part];
   if(!Object.hasOwn(item.fields,part)||f.demo||typeof value!=='string'||value.length>(f.limit||150000))throw Error('field');
   if(!f.rich&&(!value.trim()||!f.long&&/[\n\r]/.test(value)))throw Error('text');
   if(ingest&&f.rich)entry[part]=cleanRich(value);
   if(ingest&&f.review&&value.startsWith(reviewPrefix))entry[part]=reviewPrefix+cleanRich(reviewHTML(value))
  }
 }
}
// Each public revision is a complete diff against the built-in entry. An omitted
// field can mean the owner deliberately returned it to the built-in value.
function hasPublicRevision(key){
 return !offline&&Object.hasOwn(site.versions,key)
}
function activeChanges(key,edits=hub.edits){
 if(hasPublicRevision(key))return site.published[key]||{}
 return edits?.[key]||{}
}
function revisionValues(key,edits=hub.edits){
 const values={},changes=activeChanges(key,edits);
 for(const [part,f] of Object.entries(bookFields.get(key).fields))if(!f.demo)values[part]=changes[part]??f.text;
 return values
}
function applyEdits(edits,keys=Object.keys(edits||{})){
 for(const key of keys)bookFields.get(key).write(revisionValues(key,edits||{}))
}
/** @type {import('../stores/content').Edits} */
let edition={};
export function registerPlan(i,rev,plan){
 for(const q of installPlan(i,rev,plan)){
  const fields={title:{label:'题目',text:'',limit:500},body:{label:'答案',text:'',rich:true}}
  bookFields.set('q'+q.id,{label:'编辑题目',fields,write(v){
   q.t=v.title;q.a=v.body;q.body=txt(v.body)
  },context:()=>docs[i].name+' · 第 '+(q.j+1)+' 题'})
 }
 // Use the former group heading as the default only. Saved titles, answers
 // and drafts continue to belong to the surviving question, even after export.
 for(const card of docs[i].qs){
  if(!card.groupTitle)continue
  const main=card.parts[0],key='q'+main.id
  if(main.custom)continue
  bookFields.get(key).fields.title.text=edition[key]?.title??card.groupTitle
  applyEdits(hub.edits,[key])
 }
}
function loadEdits(){
 edition=JSON.parse($('#edition').textContent);
 if(edition._orders){
  JSON.parse(edition._orders.data).forEach(setOrder)
  delete edition._orders
 }
 const layouts=edition._layouts
 delete edition._layouts
 const custom={}
 if(layouts)for(const key of Object.keys(edition)){
  if(!bookFields.has(key)){custom[key]=edition[key];delete edition[key]}
 }
 verifyEdits(edition,true);
 if(Object.keys(edition).length){applyEdits(edition);bookIndex()}
 if(layouts){
  for(const row of JSON.parse(layouts.data))registerPlan(...row)
  verifyEdits(custom,true)
  Object.assign(edition,custom)
  applyEdits(custom)
  for(const [key,v] of Object.entries(custom)){
   const item=bookFields.get(key)
   for(const [k,value] of Object.entries(v))item.fields[k].text=value
  }
 }
 applyEdits(hub.edits)
}
function editButton(key,text='编辑',compact=false){
 const item=bookFields.get(key),changed=!!hub.edits?.[key]&&!hasPublicRevision(key);
 return btn('revise',I('pen','sm')+(compact?'':'<span>'+text+'</span>'),'quiet bookEdit'+(changed?' changed':'')+(compact?' compactEdit':''),key,item.label+(changed?'，已修改':''))
}
// Keep reading, full-text search and the exported edition on the same revision.
function visibleEdits(forExport=false){
 const data={};
 const published=offline?edition:site.published
 for(const key of new Set([...Object.keys(published),...Object.keys(hub.edits||{})])){
  if(forExport&&key[0]==='z'&&algoRecord(key.slice(1)).privateSolution){
   if(published[key])data[key]=published[key];
   continue
  }
  data[key]={...published[key],...activeChanges(key)}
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
  nextTick(()=>{
   if(outline!==current)return
   mountOutline()
   scrollTo(0,y)
   if(!outline)return
   outline.pin=current.pin&&current.targets[current.pin.index]===outline.targets[current.pin.index]?current.pin:null
   refreshOutline()
   remember()
  })
 }
}

function localEditKeys(){
 return Object.keys(hub.edits||{}).filter(key=>!hasPublicRevision(key))
}
function editCountButton(){
 const n=localEditKeys().length;
 return n?btn('editList','已修改 '+n+' 项'+I('right','sm'),'quiet blue','','查看已修改的内容'):'<h3>内容修改</h3>'
}
function showEdits(){
 const rows=localEditKeys().reverse().map(key=>{
  const entry=bookFields.get(key);
  return btn('reopen',`<div class="grow"><small>${esc(entry.context())}</small><b class="cut">${esc(isAlgoEdit(key)?algoLabel(+key.slice(1)):revisionValues(key).title)}</b></div>${I('pen','sm')}`,'',key)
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


export { visibleEdits, applyEdits, bookFields, bookIndex, cleanRich, editButton, editContent, editCountButton, edition, editionFile, initEditor, introMarkup, loadEdits, openReview, refreshRevision, reopenEdit, reviewHTML, reviewPrefix, reviewText, revisionValues, sectionKey, sectionMarkup, setupBlocks, showEdits, verifyEdits };
