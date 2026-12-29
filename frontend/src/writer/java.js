
import {EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,drawSelection} from '@codemirror/view'
import {EditorState} from '@codemirror/state'
import {javaLanguage} from '@codemirror/lang-java'
import {syntaxHighlighting,HighlightStyle,bracketMatching,indentUnit} from '@codemirror/language'
import {styleTags,tags} from '@lezer/highlight'
import {history,historyKeymap,defaultKeymap,indentWithTab,undo,redo} from '@codemirror/commands'
import {edit} from './ui'
// Java uses the same Definition node for classes, methods and local variables.
// Qualify declarations so they match the corresponding types and calls.
const language=javaLanguage.configure({props:[styleTags({
 'ClassDeclaration/Definition InterfaceDeclaration/Definition EnumDeclaration/Definition RecordDeclaration/Definition TypeParameter/Definition':tags.className,
 'MethodDeclaration/Definition ConstructorDeclaration/Definition CompactConstructorDeclaration/Definition':tags.function(tags.variableName),
 'record sealed permits':tags.definitionKeyword
})]})

// VS Code Dark+ with slightly brighter keywords and comments on the active line.
const colors=HighlightStyle.define([
 {tag:[tags.keyword,tags.modifier,tags.standard(tags.typeName),tags.self,tags.bool,tags.null],color:'#62acf0'},
 {tag:tags.controlKeyword,color:'#d398d5'},
 {tag:[tags.className,tags.typeName,tags.annotation],color:'#4ec9b0'},
 {tag:tags.function(tags.variableName),color:'#dcdcaa'},
 {tag:tags.variableName,color:'#9cdcfe'},
 {tag:[tags.string,tags.character],color:'#e09b7d'},
 {tag:tags.number,color:'#b5cea8'},
 {tag:tags.comment,color:'#80b36b'},
 {tag:tags.brace,color:'#ffd700'},
 {tag:tags.squareBracket,color:'#da8aff'}
])
const selectionBlue='#264f78'
const editorTheme=EditorView.theme({
 '&':{backgroundColor:'#1e1e1e',color:'#d4d4d4',colorScheme:'dark'},
 '.cm-gutters':{backgroundColor:'#1e1e1e',color:'#939393',border:'none'},
 '@media (min-width: 761px)':{'.cm-lineNumbers .cm-gutterElement':{padding:'0 12px 0 10px'}},
 '.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'#ffffff0e'},
 '.cm-activeLineGutter':{color:'#fff',boxShadow:'inset 2px 0 #3794ff'},
 '.cm-content':{caretColor:'#fff'},
 '.cm-cursor,.cm-dropCursor':{borderLeftColor:'#fff',borderLeftWidth:'2px'},
 '.cm-selectionBackground':{backgroundColor:'#3a3d41'},
 '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground':{backgroundColor:selectionBlue},
 // CodeMirror draws the background separately except on iOS. Override the
 // page's selection text color on both plain lines and nested syntax spans.
 '.cm-content::selection,.cm-content ::selection':{color:'#fff',backgroundColor:selectionBlue},
 '&.cm-focused .cm-matchingBracket':{backgroundColor:'#31506b',outline:'1px solid #83bdf2'},
 '&.cm-focused .cm-nonmatchingBracket':{backgroundColor:'#622b30',outline:'1px solid #ff7676'}
},{dark:true})
function engine(form,opts,change){
 let view
 const bar=form.querySelector('.revTools')
 bar.innerHTML='<b>Java</b><button type="button" title="撤销">↶</button><button type="button" title="重做">↷</button><small>Tab 缩进 · Shift + Tab 减少缩进</small>'
 bar.children[1].onclick=()=>{undo(view);view.focus()}
 bar.children[2].onclick=()=>{redo(view);view.focus()}
 return {
  mount(parent,part,doc){
   view=new EditorView({parent,doc,extensions:[
    language,lineNumbers(),drawSelection(),highlightActiveLine(),highlightActiveLineGutter(),history(),bracketMatching(),
    editorTheme,syntaxHighlighting(colors),EditorState.tabSize.of(4),indentUnit.of('    '),
    keymap.of([indentWithTab,...defaultKeymap,...historyKeymap]),
    EditorView.contentAttributes.of({id:'edit-code','aria-label':'Java 源码',spellcheck:'false'}),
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
