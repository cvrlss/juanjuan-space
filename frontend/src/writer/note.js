import {profile} from '../stores/profile.js'
import { activeMod, openItem, openMod, renderNote, which } from "../features/modules.js";
import { go } from "../router/actions.js";
import { nav } from "../router/navigation";
import {$, I, esc, modal, txt} from '../utils/dom.js'
import {commit, isURL, kinds, newId, parentOf, problem} from '../stores/workspace.js'
import {openEditor} from './ui'
import Turndown from 'turndown'
import {gfm} from 'turndown-plugin-gfm'
function toMarkdown(html){
 const output=new Turndown({headingStyle:'atx',codeBlockStyle:'fenced',bulletListMarker:'-'})
 output.use(gfm)
 output.addRule('tasks',{filter:n=>n.dataset?.type==='taskItem',replacement:(v,n)=>'- ['+(n.dataset.checked==='true'?'x':' ')+'] '+v.trim()+'\n'})
 output.addRule('callout',{filter:'aside',replacement:v=>'\n\n'+v.trim().split('\n').map(s=>'> '+s).join('\n')+'\n\n'})
 return output.turndown(html)
}
export function openNote(item,engine){
 const mod=item?parentOf(item.id):activeMod(),initial=item?.kind||which||'note'
 let kind=initial,removed=false
 const values={title:item?.title||'',body:item&&kind!=='link'?item.richHTML||renderNote(item.body):'',url:kind==='link'?item?.body||'':''}
 openEditor({
  label:item?'编辑内容':'添加内容',context:mod.name,personal:true,key:'note-'+(item?.id||'new-'+mod.id),
  notice:profile.save?'个人内容 · 仅同步到站长账号':'个人内容 · 仅保存在此浏览器',submit:'保存',values,
  fields:{title:{label:'标题',limit:300},body:{label:'内容',rich:true,limit:4e6},url:{label:'网址',limit:4096}},
  before:`<div class="noteType">${Object.entries(kinds).map(([k,v])=>`<button type="button" data-kind="${k}">${I(v[1],'sm')}${v[0]}</button>`).join('')}<label id="pick">${I('upload','sm')} 导入 Markdown<input type="file" accept=".md,.markdown,.txt" hidden></label></div>`,
  setup(controls,draft,change){
   if(Object.hasOwn(kinds,draft.kind))kind=draft.kind
   controls.kind={box:{hidden:true},value:()=>kind}
   const choose=()=>{
    modal.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('on',b.dataset.kind===kind))
    $('#label-title').textContent=kind==='card'?'问题':'标题'
    $('#label-body').textContent=kind==='card'?'答案':'内容'
    controls.url.box.hidden=kind!=='link';controls.body.box.hidden=kind==='link'
    $('.revTools').hidden=kind==='link';$('#pick').hidden=kind!=='note'
   }
   choose()
   modal.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
    const old=kind
    kind=b.dataset.kind;choose();change('kind')
    if(kind==='link'&&!controls.url.value())controls.url.set(txt(controls.body.value()))
    if(old==='link'&&kind!=='link'&&!controls.body.length())controls.body.set(esc(controls.url.value()))
   })
   $('#pick input').onchange=async e=>{
    const file=e.target.files[0];if(!file)return
    if(controls.body.length()&&!confirm('用导入的文件替换当前编辑区里的文字？'))return
    if(file.size>8e6)return problem('文件过大，请拆分后导入')
    try{
     const text=await file.text()
     if(!controls.body.box.isConnected)return
     controls.body.set(renderNote(text))
     if(!controls.title.value())controls.title.set(file.name.replace(/\.[^.]+$/,'').slice(0,300))
    }catch{problem('无法导入，请使用 UTF-8 文本')}
   }
  },
  save(data,touched){
   const row={id:item?.id||newId(),star:item?.star||false,title:data.title,kind,updated:Date.now()}
   if(kind==='link'){
    if(!isURL(data.url)){problem('请输入完整的 http 或 https 网址。');return false}
    row.body=data.url
   }else if(item&&initial!=='link'&&!touched.has('body')){
    row.body=item.body;if(item.richHTML)row.richHTML=item.richHTML
   }else{
    row.richHTML=data.body;row.body=toMarkdown(data.body)||txt(data.body)||'---'
   }
   return commit(h=>{const g=h.mods.find(x=>x.id===mod.id);g.items=[row,...g.items.filter(t=>t.id!==row.id)]})
  },
  remove:item?()=>{
   if(!confirm('删除这条内容及其学习记录？此操作无法撤销。'))return false
   removed=commit(h=>{const g=h.mods.find(m=>m.id===mod.id);g.items=g.items.filter(t=>t.id!==item.id);h.log=h.log.filter(x=>x.id!==item.id)})
   return removed
  }:null,
  finish(saved){
   modal.close()
   if(saved||removed){
    if(!removed&&nav.page==='entry')openItem(item.id)
    else if(nav.page==='star')go('star')
    else openMod(mod.id)
   }
  }
 },engine)
}
