import {listActive,toggleLines} from './lineLists'
import {isURL, problem} from '../stores/workspace.js'
const paths={
 undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',redo:'M15 5l5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
 bullet:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',ordered:'M10 6h11M10 12h11M10 18h11M3 5l1-1v5m-1 5q3-2 3 1l-3 4h3',
 task:'M10 6h11M10 12h11M10 18h11M2 5l2 2 3-4M2 12l2 2 3-4M2 19l2 2 3-4',
 align:'M3 5h18M3 10h12M3 15h18M3 20h9',quote:'M4 14h6V7H4v7q0 4 5 5M14 14h6V7h-6v7q0 4 5 5',
 code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',table:'M3 4h18v16H3zM3 9h18M3 15h18M9 4v16M15 4v16',
 line:'M3 12h18',clear:'M4 5h14M11 5 7 19M14 13l7 7m0-7-7 7',
 note:'M4 4h16v14H9l-5 3zM12 7v4M12 14h.01',
 highlight:'m5 13 9-10 6 6-10 9zM6 15l-3 4h5l1-2M3 22h18'
}
const titles={undo:'撤销',redo:'重做',block:'段落样式',size:'字号',bold:'加粗',italic:'斜体',underline:'下划线',strike:'删除线',color:'文字颜色',highlight:'背景高亮',clear:'清除格式',align:'段落排版',bullet:'无序列表',ordered:'有序列表',task:'待办列表',quote:'引用',code:'行内代码',pre:'代码块',table:'表格',link:'超链接',line:'分割线',note:'提示框'}
const labels={bold:'<b>B</b>',italic:'<i>I</i>',underline:'<u>U</u>',strike:'<s>S</s>',block:'正文',size:'16',color:'<b>A</b>',pre:'代码块',link:'链接'}
const groups=['undo redo','block size','bold italic underline strike color highlight clear','align bullet ordered task quote','code pre table link line note']
const menus=['block','size','color','highlight','align','pre','table','note']
function buttons(keys){
 return keys.split(' ').map(k=>{
  const image=labels[k]||`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
  return `<button type="button" data-cmd="${k}" title="${titles[k]}" aria-label="${titles[k]}" ${menus.includes(k)?'aria-haspopup="true"':''}>${image}${['table','note'].includes(k)?titles[k]:''}</button>`
 }).join('')
}
const palette=['#333345','#73748a','#9053de','#3767d6','#007d80','#27834c','#b66814','#cd3939','#bb3371','#ffffff']
const fills=['#ffe69e','#ffccba','#ffcbda','#ead8ff','#c8e2ff','#aff0ef','#c2ecd0','#e5eaee','#efdece','#fdeeb3']
const marks={bold:'bold',italic:'italic',underline:'underline',strike:'strike',bullet:'bulletList',ordered:'orderedList',task:'taskList',code:'code',quote:'blockquote',table:'table',link:'link',note:'callout',pre:'codeBlock'}
const commands={undo:'undo',redo:'redo',bold:'toggleBold',italic:'toggleItalic',underline:'toggleUnderline',strike:'toggleStrike',quote:'toggleBlockquote',code:'toggleCode',line:'setHorizontalRule'}
const levels=['正文','一级标题','二级标题','三级标题']
const options=items=>items.map(([v,l])=>`<button type="button" data-option="${v}">${l}</button>`).join('')
const callouts={info:'核心知识点',color2:'面试回答',warning:'易错点',extra:'补充理解'}
function content(k,e){
 if(k==='block')return options(levels.map((label,i)=>[i,label]))
 if(k==='size')return options([['','默认'],...[12,14,16,18,20,24,28,32].map(n=>[n,n+' px'])])
 if(k==='color'||k==='highlight')return `<div class="swatches">${(k==='color'?palette:fills).map(c=>`<button type="button" title="${c}" aria-label="${c}" data-option="${c}" style="background:${c}"></button>`).join('')}</div>${options([['','清除颜色']])}<label>自定义<input type="color" value="${k==='color'?palette[2]:fills[0]}"></label>`
 if(k==='note')return options(Object.entries(callouts).map(([id,n])=>[id,`<i class="spot ${id}"></i>${n}`]).concat([['','取消提示框']]))
 if(k==='pre')return options([['java','Java'],['python','Python'],['javascript','JavaScript'],['sql','SQL'],['json','JSON'],['text','纯文本'],['','转为正文']])
 if(k==='align')return options([['left','左对齐'],['center','居中'],['right','右对齐'],['more','增加缩进'],['less','减少缩进']])+'<small>行间距</small>'+options([1,1.25,1.5,1.8,2,2.5].map(n=>[n,n+' 倍']))
 if(k==='table')return e.isActive('table')?'<small>拖动列分隔线调整宽度</small>'+options([['autoWidth','恢复自动列宽'],['addRowBefore','上方插入行'],['addRowAfter','下方插入行'],['addColumnBefore','左侧插入列'],['addColumnAfter','右侧插入列'],['deleteRow','删除当前行'],['deleteColumn','删除当前列'],['deleteTable','删除表格']]):options([['2','2 行 × 2 列'],['3','3 行 × 3 列'],['4','4 行 × 4 列']])
}
function autoWidth({tr}){
 const {$from}=tr.selection
 for(let d=$from.depth;d>0;d--){
  if($from.node(d).type.name!=='table')continue
  const start=$from.start(d)
  $from.node(d).descendants((node,pos)=>{
   if(node.type.name==='tableRow')return true
   if(node.attrs.colwidth)tr.setNodeMarkup(start+pos,null,{...node.attrs,colwidth:null})
   return false
  })
  return true
 }
 return false
}
function run(e,k,v){
 if(['bullet','ordered','task'].includes(k))return toggleLines(e,k)
 const chain=e.chain().focus()
 if(commands[k])return chain[commands[k]]().run()
 switch(k){
 case 'block':return (+v?chain.setHeading({level:+v}):chain.setParagraph()).run()
 case 'size':return (v?chain.setFontSize(v+'px'):chain.unsetFontSize()).run()
 case 'color':return (v?chain.setColor(v):chain.unsetColor()).run()
 case 'highlight':return (v?chain.unsetBackgroundColor().setHighlight({color:v}):chain.unsetBackgroundColor().unsetHighlight()).run()
 case 'clear':return chain.unsetAllMarks().clearNodes().resetAttributes('paragraph',['indent','spacing','textAlign']).run()
 case 'link':{
  const url=prompt('输入完整网页链接，留空可移除链接',e.getAttributes('link').href||'https://')
  if(url===null)return
  if(!url.trim())return chain.extendMarkRange('link').unsetLink().run()
  if(!isURL(url.trim())){problem('链接需以 https:// 或 http:// 开头');return}
  const attrs={href:url.trim()}
  if(e.state.selection.empty&&!e.isActive('link'))return chain.insertContent({type:'text',text:attrs.href,marks:[{type:'link',attrs}]}).run()
  return chain.extendMarkRange('link').setLink(attrs).run()
 }
 case 'note':{
  if(!v)return chain.lift('callout').run()
  const attrs={tone:v}
  if(e.storage.callout.serial!=null)attrs.pick=++e.storage.callout.serial
  return (e.isActive('callout')?chain.updateAttributes('callout',attrs):chain.wrapIn('callout',attrs)).run()
 }
 case 'align':{
  if(['left','center','right'].includes(v))return chain.setTextAlign(v).run()
  if(['more','less'].includes(v)&&e.isActive('listItem'))return chain[v==='more'?'sinkListItem':'liftListItem']('listItem').run()
  const type=e.isActive('heading')?'heading':'paragraph',indent=e.getAttributes(type).indent||0
  return chain.updateAttributes(type,+v?{spacing:v}:{indent:Math.min(8,Math.max(0,indent+(v==='more'?2:-2)))}).run()
 }
 case 'pre':return (v?chain.setCodeBlock({language:v}):chain.setParagraph()).run()
 case 'table':
  if(v==='autoWidth')return chain.command(autoWidth).run()
  return (+v?chain.insertTable({rows:+v,cols:+v,withHeaderRow:true}):chain[v]()).run()
 }
}
export function toolbar(form,opts){
 const bar=form.querySelector('.revTools'),bubble=form.querySelector('.revBubble'),menu=form.querySelector('.revMenu'),scroller=form.querySelector('.revScroll')
 let ed,frame,anchor,plain=false
 bar.innerHTML=groups.map(g=>'<div>'+buttons(g)+'</div>').join('')
 // Keep the last tool clear when the user reaches the end of the row.
 function hint(){
  bar.classList.toggle('moreTools',bar.scrollWidth>bar.clientWidth+bar.scrollLeft+1)
 }
 const resize=new ResizeObserver(hint)
 resize.observe(bar)
 bar.addEventListener('scroll',hint,{...opts,passive:true})
 opts.signal.addEventListener('abort',()=>resize.disconnect(),{once:true})
 bubble.innerHTML=buttons('bold italic underline strike color highlight code')
 const btns=[...form.querySelectorAll('[data-cmd]')]
 function dismiss(){
  const open=!menu.hidden
  menu.hidden=true;anchor=null
  return open
 }
 function place(el,r,top=false){
  const b=form.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight
  let y=r.bottom+7
  if((top||y+h>b.bottom)&&r.top-h-7>b.top)y=r.top-h-7
  el.style.top=Math.max(3,Math.min(y-b.top,b.height-h-3))+'px'
  el.style.left=Math.max(5,Math.min(r.left-b.left+(r.width-w)/2,b.width-w-5))+'px'
 }
 function draw(){
  if(!ed||ed.isDestroyed)return
  for(const btn of btns){
   const k=btn.dataset.cmd
   if(marks[k])btn.setAttribute('aria-pressed',marks[k].endsWith('List')?listActive(ed,marks[k]):ed.isActive(marks[k]))
   if(k==='block')btn.textContent=ed.isActive('codeBlock')?'代码块':levels[ed.getAttributes('heading').level]||'正文'
   if(k==='size')btn.textContent=parseInt(ed.getAttributes('textStyle').fontSize)||16
   if(k==='color'||k==='highlight')btn.style.setProperty('--swatch',(k==='color'?ed.getAttributes('textStyle').color:ed.getAttributes('highlight').color)||(k==='color'?'#9053de':'#ffcf76'))
   if(k==='undo'||k==='redo')btn.disabled=!ed.can()[k]()
  }
  bubble.hidden=true
  if(!ed.isFocused||ed.state.selection.empty||ed.isActive('codeBlock')||matchMedia('(max-width:700px)').matches||!menu.hidden)return
  const s=window.getSelection()
  if(!s.rangeCount)return
  const r=s.getRangeAt(0).getBoundingClientRect(),area=scroller.getBoundingClientRect()
  if(r.bottom<area.top||r.top>area.bottom)return
  bubble.hidden=false;place(bubble,r,true)
 }
 function refresh(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 for(const el of [bar,menu,bubble]){
  el.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()}
  el.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||!ed)return
   const cmd=b.dataset.cmd
   if(menus.includes(cmd)){
    if(anchor===b){dismiss();return}
    const r=b.getBoundingClientRect()
    anchor=b;menu.innerHTML=content(cmd,ed);menu.hidden=false;bubble.hidden=true;place(menu,r)
    const color=menu.querySelector('input')
    if(color)color.onchange=()=>{dismiss();run(ed,cmd,color.value);refresh()}
    return
   }
   const key=cmd||anchor?.dataset.cmd
   dismiss();if(key)run(ed,key,b.dataset.option);refresh()
  }
 }
 form.addEventListener('pointerdown',e=>{if(!e.target.closest('.revMenu,.revTools,.revBubble')){dismiss();bubble.hidden=true}},opts)
 form.addEventListener('keydown',e=>{plain=(e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='v'},opts)
 form.addEventListener('keyup',()=>plain=false,opts)
 form.addEventListener('focusin',e=>{if(!e.target.closest('.writeArea,.revMenu,.revBubble'))bubble.hidden=true},opts)
 scroller.addEventListener('scroll',()=>{dismiss();refresh()},opts)
 window.addEventListener('resize',()=>{dismiss();refresh()},opts)
 return {active(e){ed=e;refresh()},dismiss,plain:()=>plain,destroy:()=>cancelAnimationFrame(frame)}
}
