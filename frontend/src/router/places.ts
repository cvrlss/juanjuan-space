import type {TopicPlace} from '../types/content'
import {s,byId} from '../stores/study'
import {toast} from '../utils/dom'

const blocks='.answer p,.answer li,.answer pre,.answer table,.answer h2,.answer h3,.partHeading'
function paragraphs(box:Element){
 return Array.from(box.querySelectorAll<HTMLElement>(blocks)).filter(p=>!p.closest('td,th')&&p.offsetHeight>0)
}
export function savePlace(topic:number,box:HTMLElement,top:number){
 const offset=scrollY<10?0:Math.round(top-box.getBoundingClientRect().top)
 const id=box.dataset.id!
 const place:TopicPlace={id,offset,width:box.clientWidth}
 if(offset>0){
  const rows=paragraphs(box)
  let index=rows.length-1
  while(index>=0&&rows[index].getBoundingClientRect().top>top)index--
  if(index>=0){
   const row=rows[index].getBoundingClientRect()
   place.paragraph=index
   place.fraction=Math.round(Math.min(1,(top-row.top)/row.height)*100)/100
  }
 }
 s.last=id;s.offset=offset;s.positions[topic]=place
}
export function restoreOffset(box:HTMLElement,place:TopicPlace|number){
 if(typeof place==='number')return place
 const height=box.offsetHeight
 if(!place.width||Math.abs(place.width-box.clientWidth)<24){
  return place.offset<height?place.offset:0
 }
 // The same text may occupy many more lines on another device.
 const row=place.paragraph==null?null:paragraphs(box)[place.paragraph]
 if(!row)return 0
 const rect=row.getBoundingClientRect()
 return Math.round(rect.top-box.getBoundingClientRect().top+rect.height*(place.fraction||0))
}
export function topicPlace(index:number){
 const place=s.positions[index]
 if(!place)return
 const q=byId[place.id]
 if(q?.i!==index){
  toast('原题已调整，已回到专题开头')
  return
 }
 return {id:q.j===0&&place.offset===0?'':q.id,place}
}
