import {cc,docs,originals} from '../stores/content'
import {registerAlgoFields} from '../stores/algorithm.js'
import {ccTitle} from '../stores/course.js'
import {installPlan} from '../stores/study.js'
import {setOrder} from '../stores/topicOrder'
import {hub,two} from '../stores/workspace.js'
import {$,esc,txt} from '../utils/dom.js'
import {bankImages} from './richText.js'
import {bookFields,edition,applyEdits,verifyEdits} from './fields.js'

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
 Object.assign(edition,JSON.parse($('#edition').textContent));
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

export {initEditor,loadEdits,reviewText,sectionKey}
