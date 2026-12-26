import { cleanRich, minColumnWidth, reviewPrefix } from "../services/richText.js";
import {calloutColors} from '../services/reading'
import { renderNote } from "../features/modules.js";
import { pics } from "../stores/content";
import {Editor,Node,Mark,Extension} from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import {TaskList,TaskItem} from '@tiptap/extension-list'
import {TableKit} from '@tiptap/extension-table'
import {TableView} from '@tiptap/pm/tables'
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
import {edit,openEditor} from './ui'
import {openNote} from './note'
import {toolbar} from './toolbar'
import {toggleLines} from './lineLists'
const lowlight=createLowlight({java,python,sql,javascript,json})
const callout=accent=>Node.create({
 name:'callout',group:'block',content:'block+',defining:true,
 addStorage(){return {serial:accent?.serial}},
 addAttributes(){return {
  tone:{default:'info',parseHTML:e=>e.className},
  pick:{default:null,parseHTML:e=>accent?Number(e.dataset.pick??accent.legacy(e.className)):null}
 }},
 parseHTML:()=>[{tag:'aside'}],
 renderHTML:({node})=>['aside',{class:node.attrs.tone,'data-pick':node.attrs.pick},0]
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
function extensions(accent){
 return [StarterKit.configure({codeBlock:false,link:{openOnClick:false,autolink:false,linkOnPaste:false},trailingNode:false}),
  ...['sub','sup'].map(name=>Mark.create({name,parseHTML:()=>[{tag:name}],renderHTML:()=>[name,0]})),
  callout(accent),picture,layout,TaskList,TaskItem.configure({nested:true}),
  // Use ProseMirror's view so undo also clears inline widths on formerly sized columns.
  TableKit.configure({table:{resizable:true,cellMinWidth:minColumnWidth,handleWidth:6,View:TableView}}),
  TextStyle,Color,FontSize,BackgroundColor,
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
// The table plugin handles mouse events. Translate only touches on a column edge,
// leaving text selection and normal scrolling in the rest of the cell alone.
function touchColumns(form,opts){
 let drag
 const mouse=(target,type,x,y)=>target.dispatchEvent(new MouseEvent(type,{
  bubbles:true,cancelable:true,clientX:x,clientY:y,buttons:type==='mouseup'?0:1,view:window
 }))
 function finish(event){
  if(!drag)return
  const {area,x,y}=drag
  drag=null
  mouse(window,'mouseup',event.type==='touchend'?Math.round(event.changedTouches[0].clientX):x,y)
  mouse(area,'mouseleave',x,y)
 }
 form.addEventListener('touchstart',event=>{
  if(drag||event.touches.length!==1||!event.cancelable)return
  const cell=event.target.closest('.writeArea th,.writeArea td')
  if(!cell)return
  const x=Math.round(event.touches[0].clientX),y=event.touches[0].clientY
  const {left,right}=cell.getBoundingClientRect(),area=cell.closest('.writeArea')
  if(Math.min(x-left,right-x)>10)return
  mouse(cell,'mousemove',x-left<right-x?left+2:right-2,y)
  if(!area.classList.contains('resize-cursor'))return
  event.preventDefault()
  drag={area,x,y}
  mouse(cell,'mousedown',x,y)
 },{...opts,passive:false})
 form.addEventListener('touchmove',event=>{
  if(drag)mouse(window,'mousemove',event.touches[0].clientX,drag.y)
 },opts)
 form.addEventListener('touchend',finish,opts)
 form.addEventListener('touchcancel',finish,opts)
}
function engine(form,opts,changed,personal){
 const ui=toolbar(form,opts)
 touchColumns(form,opts)
 const editors=[]
 return {
  mount(el,part,content,field,accent){
   function preview(e){
    if(!accent)return
    let color=accent.color,serial=accent.serial
    for(const box of el.querySelectorAll('aside[data-pick]')){
     const pick=Number(box.dataset.pick)
     if(pick>serial){serial=pick;color=calloutColors[box.className]}
    }
    e.storage.callout.serial=Math.max(serial,e.storage.callout.serial)
    if(color)el.dataset.accent=color
    else delete el.dataset.accent
   }
   const editor=new Editor({
    element:el,extensions:extensions(accent),content,injectCSS:false,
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
    onUpdate:({editor:e})=>{preview(e);changed(part);ui.active(e)}
   })
   preview(editor)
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
export default {edit:key=>edit(key,engine),note:item=>openNote(item,engine),create:config=>openEditor(config,engine)}
