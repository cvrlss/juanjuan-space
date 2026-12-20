import { feature, waitForFeature } from "./services/feature";
import { btn, esc, ico, icon } from "./app.js";
import { bookFields, cleanRich } from "./editor.js";
import { alg } from "./services/model";
import { hub } from "./space.js";
Object.assign(ico,{
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 copy:'M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H10a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1Zm6-3V3H3v12h2',
 expand:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M4 4l6 6m10 10-6-6',
 shrink:'M4 9h5V4m11 11h-5v5M9 9 3 3m12 12 6 6',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 sort:'M6 3v18m-3-3 3 3 3-3M12 6h9m-9 6h6m-6 6h3',
 bars:'M4 20v-6h3v6zm7 0V9h3v11zm7 0V4h3v16z'
});
const algoBy=Object.fromEntries(alg.rows.map(p=>[p.id,p]));
const hotRows=alg.rows.filter(p=>!p.onlyTop);
const algoLog=id=>typeof id==='string'&&/^alg:\d+$/.test(id)&&Object.hasOwn(algoBy,id.slice(4));
const algoRecord=id=>hub.algo?.[id]||{},algoLabel=id=>id+'. '+algoBy[id].title;
const isAlgoEdit=key=>/^[azj]\d+$/.test(key)&&Object.hasOwn(algoBy,key.slice(1));
const hotDone=arr=>arr.filter(p=>algoRecord(p.id).grade===3).length;
function validateAlgo(space,check,ingest){
 if(space.algo!=null){
  check(typeof space.algo==='object'&&!Array.isArray(space.algo));
  for(const [id,r] of Object.entries(space.algo)){
   check(Object.hasOwn(algoBy,id)&&r&&typeof r==='object'&&!Array.isArray(r));
   if(r.grade!=null)check([0,1,2,3].includes(r.grade));
   if(r.star!=null)check(typeof r.star==='boolean');
   if(r.privateSolution!=null)check(typeof r.privateSolution==='boolean');
   if(r.note!=null){check(typeof r.note==='string'&&r.note.length<=100000);if(ingest)r.note=cleanRich(r.note)}
  }
 }
 if(space.algoView!=null)check(typeof space.algoView==='object'&&!Array.isArray(space.algoView))
}
// Older backups stored a private note separately. Show it once, in the same
// editable text. Keep its original for reset and never export a merged revision.
function algoSolution(p){
 const r=algoRecord(p.id);
 return r.note&&!r.privateSolution?p.explain+'<div>'+r.note+'</div>':p.explain
}
const revisedSolution=id=>!!(hub.edits?.['z'+id]||algoRecord(id).note);
function registerAlgoFields(){
 for(const p of alg.rows){
  const name=p.id+' · '+p.topic;
  const rich=(label,text)=>({label,text,rich:true});
  const add=(prefix,label,fields,write)=>bookFields.set(prefix+p.id,{label,fields,write,context:()=>name+' · '+label.slice(2)});
  add('a','编辑题目',{title:{label:'题目',text:p.title,limit:150},body:rich('题目描述与示例',p.statement)},v=>{p.title=v.title;p.statement=v.body});
  add('z','编辑题解',{body:{...rich('解题思路',p.explain),limit:260000}},v=>p.explain=v.body);
  add('j','编辑代码',{code:{label:'Java',text:p.code,limit:150000,code:true,long:true}},v=>p.code=v.code)
 }
}
function algoStar(id){
 const on=algoRecord(id).star;
 return icon('ahStar','star',on?'取消收藏':'收藏题目',id,'algoStar '+(on?'fav':''))
}
function algoFavorites(items){
 return items.length?`<section class="box"><h3>算法</h3>${items.map(p=>`<div class="entryrow row">${btn('ahExternal','<div class="grow"><small>'+esc(p.topic)+'</small><b>'+esc(algoLabel(p.id))+'</b></div>','grow',p.id)}${algoStar(p.id)}</div>`).join('')}</section>`:''
}

function openAlgorithm(...args){
 if(waitForFeature('algo',()=>openAlgorithm(...args)))return
 feature.algo.openAlgo(...args)
}
function readChapter(...args){
 if(waitForFeature('course',()=>readChapter(...args)))return
 feature.course.readCourse(...args)
}

export { algoBy, algoFavorites, algoLabel, algoLog, algoRecord, algoSolution, algoStar, hotDone, hotRows, isAlgoEdit, openAlgorithm, readChapter, registerAlgoFields, revisedSolution, validateAlgo };
