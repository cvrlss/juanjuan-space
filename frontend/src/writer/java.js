
import {EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,drawSelection} from '@codemirror/view'
import {EditorState} from '@codemirror/state'
import {java} from '@codemirror/lang-java'
import {syntaxHighlighting,HighlightStyle,bracketMatching,indentUnit} from '@codemirror/language'
import {tags} from '@lezer/highlight'
import {history,historyKeymap,defaultKeymap,indentWithTab,undo,redo} from '@codemirror/commands'
import {edit} from './ui'
const colors=HighlightStyle.define([
 {tag:[tags.keyword,tags.modifier],color:'#d4afff'},{tag:[tags.className,tags.typeName],color:'#91d6ff'},
 {tag:tags.string,color:'#acf3cc'},{tag:[tags.number,tags.bool,tags.null],color:'#ffc891'},
 {tag:tags.comment,color:'#9ca8c6',fontStyle:'italic'},{tag:tags.function(tags.variableName),color:'#ffdc9c'}
])
function engine(form,opts,change){
 let view
 const bar=form.querySelector('.revTools')
 bar.innerHTML='<b>Java</b><button type="button" title="撤销">↶</button><button type="button" title="重做">↷</button><small>Tab 缩进 · Shift + Tab 减少缩进</small>'
 bar.children[1].onclick=()=>{undo(view);view.focus()}
 bar.children[2].onclick=()=>{redo(view);view.focus()}
 return {
  mount(parent,part,doc){
   view=new EditorView({parent,doc,extensions:[
    java(),lineNumbers(),drawSelection(),highlightActiveLine(),highlightActiveLineGutter(),history(),bracketMatching(),
    syntaxHighlighting(colors),EditorState.tabSize.of(4),indentUnit.of('    '),
    keymap.of([indentWithTab,...defaultKeymap,...historyKeymap]),
    EditorView.contentAttributes.of({id:'edit-code','aria-label':'Java 源码',spellcheck:'false'}),
    EditorView.theme({'&':{backgroundColor:'#1c1d2b',color:'#ebedf6'},'.cm-gutters':{backgroundColor:'#232536',color:'#a6a8bb',border:0},'.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'#ffffff0c'},'.cm-content':{caretColor:'#fff'},'.cm-cursor':{borderLeftColor:'#fff'}},{dark:true}),
    EditorView.updateListener.of(e=>{
     if(e.docChanged){change(part);form.dispatchEvent(new Event('java-change',{bubbles:true}))}
    })
   ]})
   if(form.closest('.aCode')){
    const result=document.createElement('div')
    result.style.display='contents'
    form.querySelector('.revScroll').after(result)
    form.dispatchEvent(new CustomEvent('java-editor',{bubbles:true,
     detail:{bar,result,signal:opts.signal,read:()=>view.state.doc.toString()}}))
   }
   // Match the first visible source line even when the two panes use different line heights.
   const reader=form.closest('.aCode')?.querySelector('.javaScroll')
   if(reader?.scrollTop>0){
    const first=reader.querySelector('[data-row]')
    const line=1+Math.floor((reader.scrollTop-first.offsetTop)/first.getBoundingClientRect().height)
    if(line>1){
     const anchor=view.state.doc.line(Math.min(line,view.state.doc.lines)).from
     view.dispatch({selection:{anchor},effects:EditorView.scrollIntoView(anchor,{y:'start',yMargin:0})})
    }
   }
   return {value:()=>view.state.doc.toString(),length:()=>view.state.doc.length,focus:()=>view.focus()}
  },
  destroy:()=>view.destroy()
 }
}
export default {edit:key=>edit(key,engine)}
