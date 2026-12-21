import {AllSelection,TextSelection} from '@tiptap/pm/state'
import {canSplit} from '@tiptap/pm/transform'
import {closeHistory} from '@tiptap/pm/history'

const lists={bullet:'toggleBulletList',ordered:'toggleOrderedList',task:'toggleTaskList'}
const isBreak=node=>node?.type.name==='hardBreak'
const isItem=node=>['listItem','taskItem'].includes(node?.type.name)

// A selection ending at the start of the next line excludes that line.
// Preserve the direction of a backwards drag.
function lineSelection(tr){
 const s=tr.selection
 if(s instanceof AllSelection)return TextSelection.between(s.$from,s.$to)
 if(!(s instanceof TextSelection)||s.empty)return s
 const {$from,$to}=s
 let {from,to}=s
 if(isBreak($to.nodeBefore))to--
 else if(!$to.parentOffset&&!$from.sameParent($to))
  to=TextSelection.findFrom(tr.doc.resolve(to-1),-1,true)?.from??to
 if(isBreak($from.nodeAfter)&&from+1<=to)from++
 else if($from.parentOffset===$from.parent.content.size&&$from.parentOffset&&from<to)
  from=TextSelection.findFrom(tr.doc.resolve(from+1),1,true)?.from??from
 if(from>to)return s
 return s.anchor>s.head?TextSelection.create(tr.doc,to,from):TextSelection.create(tr.doc,from,to)
}

// A <br> is an inline node. Split only at boundaries touching selected
// lines. Leave unselected lines, marks, callouts and table cells intact.
function boundaries(doc,{from,to}){
 const cuts=[]
 doc.nodesBetween(from,to,(block,pos,parent,index)=>{
  if(!block.isTextblock)return
  if(block.type.spec.code)return false
  const item=isItem(parent)
  let previous,following
  const inside=[]
  block.forEach((node,offset)=>{
   if(!isBreak(node))return
   const at=pos+1+offset
   if(at<from)previous=at
   else if(at<to)inside.push(at)
   else following??=at
  })
  // A second paragraph within one list item also has no marker of its own.
  if(item&&index>0&&previous==null)cuts.push({at:pos,depth:1,item})
  if(previous!=null)inside.unshift(previous)
  if(!item&&following!=null)inside.push(following)
  for(const at of inside)cuts.push({at,depth:item?2:1,item,br:true})
  return false
 })
 return cuts
}

export function listActive(editor,type){
 if(!editor.isActive(type))return false
 const {empty,$from}=editor.state.selection
 if(!empty||!isItem($from.node(-1)))return true
 if($from.index(-1)>0)return false
 for(let i=0;i<$from.index();i++)if(isBreak($from.parent.child(i)))return false
 return true
}

export function toggleLines(editor,key){
 return editor.chain().focus().command(({tr,chain})=>{
  const selection=lineSelection(tr)
  const toggle=()=>chain()[lists[key]]().run()
  if(!(selection instanceof TextSelection))return toggle()
  if(!selection.eq(tr.selection))tr.setSelection(selection)
  const cuts=boundaries(tr.doc,selection)
  if(!cuts.length)return toggle()
  closeHistory(tr)
  // Work backwards so earlier positions remain valid. Splitting before
  // deleting the break lets ProseMirror keep the caret on its original side.
  for(const {at,depth,br} of cuts.reverse()){
   const split=br?at+1:at
   if(!canSplit(tr.doc,split,depth)){
    tr.setMeta('preventDispatch',true)
    return false
   }
   tr.split(split,depth)
   if(br)tr.delete(at,at+1)
  }
  // Splitting a continuation already gave it a bullet. Toggling again
  // would lift the item and remove the marker we just created.
  if(cuts.every(c=>c.item)&&editor.isActive(key+'List'))return true
  const ok=toggle()
  if(!ok)tr.setMeta('preventDispatch',true)
  return ok
 }).run()
}
