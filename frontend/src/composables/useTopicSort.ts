import {computed,nextTick,onBeforeUnmount,ref,shallowReactive} from 'vue'
import {orderVersion,setOrder,topicsIn} from '../stores/topicOrder'
import {site} from '../services/publish'
import {siteRequest} from '../api/client'
import {toast} from '../utils/dom.js'

const pending=shallowReactive(new Set<string>())

export function useTopicSort(category:string){
 const grid=ref<HTMLElement>()
 const saving=computed(()=>pending.has(category))
 const from=ref(-1),to=ref(-1)
 let cancel:(()=>void)|undefined
 onBeforeUnmount(()=>cancel?.())

 async function move(start:number,end:number){
  const ids=topicsIn(category).map(d=>d.i)
  if(!site.owner||saving.value||start===end||end<0||end>=ids.length)return
  const version=orderVersion(category),next=ids.slice()
  next.splice(end,0,...next.splice(start,1))
  pending.add(category)
  setOrder([category,version,next])
  try{
   const {rev}=await siteRequest<{rev:number}>('topic-order',{category,version,ids:next},'PUT')
   setOrder([category,rev,next])
   toast(category+'专题顺序已保存')
  }catch(error){
   setOrder([category,version,ids])
   toast((error as {status?:number}).status===409?'其他设备已修改排序，请刷新后再试':'排序未保存，请刷新后重试')
  }finally{pending.delete(category)}
 }
 function keydown(e:KeyboardEvent,i:number){
  if(cancel||e.altKey||e.ctrlKey||e.metaKey)return
  const last=topicsIn(category).length-1
  const targets:Record<string,number>={ArrowUp:i-1,ArrowLeft:i-1,ArrowDown:i+1,ArrowRight:i+1,Home:0,End:last}
  if(!Object.hasOwn(targets,e.key))return
  e.preventDefault()
  const button=e.currentTarget as HTMLElement
  void move(i,targets[e.key])
  nextTick(()=>{button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'})})
 }
 function start(e:PointerEvent,index:number){
  const list=grid.value
  if(!list||!site.owner||saving.value||cancel||e.button!==0||!e.isPrimary)return
  e.preventDefault()
  const items=Array.from(list.children) as HTMLElement[]
  const item=items[index]
  const slots=items.map(el=>{
   const r=el.getBoundingClientRect()
   return {x:r.left+scrollX+r.width/2,y:r.top+scrollY+r.height/2}
  })
  const x0=e.pageX,y0=e.pageY
  let x=e.clientX,y=e.clientY,frame=0
  const life=new AbortController(),opts={signal:life.signal}
  list.setPointerCapture(e.pointerId)
  function paint(){
   const dx=x+scrollX-x0,dy=y+scrollY-y0
   if(from.value<0&&Math.hypot(dx,dy)<4)return
   from.value=index
   item.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
   // Track the original slots even when the page scrolls under the pointer.
   let distance=Infinity
   slots.forEach((slot,i)=>{
    const d=Math.hypot(slots[index].x+dx-slot.x,slots[index].y+dy-slot.y)
    if(d<distance){distance=d;to.value=i}
   })
  }
  function tick(){
   frame=0
   if(from.value<0)return
   const speed=y<90?y-90:Math.max(0,y-innerHeight+70)
   if(!speed)return
   const before=scrollY
   window.scrollBy(0,Math.sign(speed)*Math.min(18,Math.ceil(Math.abs(speed)/4)))
   if(scrollY!==before){paint();frame=requestAnimationFrame(tick)}
  }
  function finish(drop=false){
   life.abort()
   cancelAnimationFrame(frame)
   if(list?.hasPointerCapture(e.pointerId))list.releasePointerCapture(e.pointerId)
   item.style.removeProperty('transform')
   const target=to.value
   from.value=to.value=-1
   cancel=undefined
   if(drop&&target>=0)void move(index,target)
  }
  cancel=()=>finish()
  list.addEventListener('pointermove',event=>{
   if(event.pointerId!==e.pointerId)return
   x=event.clientX;y=event.clientY;paint()
   if(!frame)frame=requestAnimationFrame(tick)
  },opts)
  list.addEventListener('pointerup',event=>{
   if(event.pointerId!==e.pointerId)return
   x=event.clientX;y=event.clientY;paint();finish(true)
  },opts)
  list.addEventListener('lostpointercapture',event=>{if(event.pointerId===e.pointerId)finish()},opts)
  list.addEventListener('pointercancel',cancel,opts)
  window.addEventListener('blur',cancel,opts)
  window.addEventListener('resize',cancel,opts)
  window.addEventListener('keydown',event=>{if(event.key==='Escape')finish()},opts)
 }
 return {grid,from,to,saving,start,keydown}
}
