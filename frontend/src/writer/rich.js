import { cleanRich, reviewPrefix } from "../services/editor.js";
import { renderNote } from "../features/modules.js";
import { pics } from "../stores/content";
import {Editor,Node,Mark,Extension} from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import {TaskList,TaskItem} from '@tiptap/extension-list'
import {TableKit} from '@tiptap/extension-table'
import {TextStyle,Color,FontSize,BackgroundColor} from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Highlight from '@tiptap/extension-highlight'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import {createLowlight} from 'lowlight'
import java from 'highlight.js/lib/languages/java'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import {edit} from './ui'
import {openNote} from './note'
import {toolbar} from './toolbar'
import {toggleLines} from './lineLists'
const lowlight=createLowlight({java,python,sql,javascript,json})
const callout=Node.create({
 name:'callout',group:'block',content:'block+',defining:true,
 addAttributes(){return {tone:{default:'info',parseHTML:e=>e.className}}},
 parseHTML:()=>[{tag:'aside'}],
 renderHTML:({node})=>['aside',{class:node.attrs.tone},0]
})
const picture=Node.create({
 name:'picture',group:'inline',inline:true,atom:true,draggable:false,
 addAttributes(){return {pic:{default:null,parseHTML:e=>e.dataset.pic},src:{default:null},alt:{default:''}}},
 parseHTML:()=>[{tag:'img'}],
 renderHTML:({node})=>{
  const {pic,src,alt}=node.attrs
  return ['img',pic!=null?{'data-bank-pic':pic,src:pics[pic],alt,draggable:false}:{src,alt,draggable:false}]
 }
})
const layout=Extension.create({
 name:'layout',
 addKeyboardShortcuts(){
  return {
   'Mod-Shift-8':()=>toggleLines(this.editor,'bullet'),
   'Mod-Shift-7':()=>toggleLines(this.editor,'ordered'),
   'Mod-Shift-9':()=>toggleLines(this.editor,'task')
  }
 },
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{
  spacing:{default:null,parseHTML:e=>e.style.lineHeight||null,renderHTML:a=>a.spacing?{style:'line-height:'+a.spacing}:{}},
  indent:{default:0,parseHTML:e=>parseInt(e.style.paddingLeft)||0,renderHTML:a=>a.indent?{style:'padding-left:'+a.indent+'em'}:{}}
 }}]}
})
function extensions(){
 return [StarterKit.configure({codeBlock:false,link:{openOnClick:false,autolink:false,linkOnPaste:false},trailingNode:false}),
  ...['sub','sup'].map(name=>Mark.create({name,parseHTML:()=>[{tag:name}],renderHTML:()=>[name,0]})),
  callout,picture,layout,TaskList,TaskItem.configure({nested:true}),TableKit,TextStyle,Color,FontSize,BackgroundColor,
  Highlight.configure({multicolor:true}),TextAlign.configure({types:['heading','paragraph']}),
  CodeBlockLowlight.configure({lowlight,enableTabIndentation:true,defaultLanguage:'java'})]
}
function highlightCode(html){
 const t=document.createElement('template')
 t.innerHTML=html
 const add=(node,parent)=>{
  if(node.type==='text'){parent.append(node.value);return}
  const span=document.createElement('span')
  span.className=node.properties?.className?.[0]||''
  node.children.forEach(x=>add(x,span));parent.append(span)
 }
 for(const code of t.content.querySelectorAll('pre code')){
  const lang=code.className.replace('language-',''),v=code.textContent
  if(!lowlight.registered(lang)||v.length>30000)continue
  const tree=lowlight.highlight(lang,v)
  code.replaceChildren();tree.children.forEach(x=>add(x,code))
 }
 return t.innerHTML
}
function engine(form,opts,changed,personal){
 const ui=toolbar(form,opts)
 const editors=[]
 return {
  mount(el,part,content,field){
   const editor=new Editor({
    element:el,extensions:extensions(),content,injectCSS:false,
    editorProps:{
     attributes:{class:'writeArea prose',id:'edit-'+part,'aria-labelledby':'label-'+part,role:'textbox','aria-multiline':'true',spellcheck:'false'},
     transformPastedHTML:html=>cleanRich(html,personal),
     handleDrop:(_v,_e,_s,moved)=>!moved,
     handlePaste(view,e){
      const d=e.clipboardData,text=d?.getData('text/plain')
      if(!text||view.state.selection.$from.parent.type.spec.code||d.getData('text/html'))return false
      if(ui.plain())return false
      if(/^(?:#{1,6} |[-*+] |\d+\. |> |```|\|.+\|)|\*\*.+?\*\*|\[.+?\]\(https?:/m.test(text)){
       editor.commands.insertContent(cleanRich(renderNote(text),personal));return true
      }
      return false
     }
    },
    onFocus:({editor:e})=>ui.active(e),
    onSelectionUpdate:({editor:e})=>ui.active(e),
    onUpdate:({editor:e})=>{changed(part);ui.active(e)}
   })
   if(!editors.length)ui.active(editor)
   editors.push(editor)
   return {
    value:()=>{const html=cleanRich(highlightCode(editor.getHTML()),personal);return field.review?reviewPrefix+html:html},
    set:v=>editor.commands.setContent(cleanRich(v,personal)),
    length:()=>editor.state.doc.textContent.length,focus:()=>editor.commands.focus()
   }
  },
  dismiss:ui.dismiss,destroy:()=>{ui.destroy();editors.forEach(e=>e.destroy())}
 }
}
export default {edit:key=>edit(key,engine),note:item=>openNote(item,engine)}
