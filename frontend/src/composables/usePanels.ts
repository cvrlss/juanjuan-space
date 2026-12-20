import {ref,onMounted,onUnmounted,nextTick} from 'vue'
const width=ref(44)
const sideHidden=ref(false)
export function usePanels(initial:string,refreshDirectory:()=>void){
 const showSide=ref(false)
 const expanded=ref(false)
 const tab=ref(initial==='code'&&innerWidth>760?'desc':initial)
 const body=ref<HTMLElement>()
 const panels=ref<HTMLElement>()
 const scroll:Record<string,number>={}
 function select(value:string){
  if(tab.value!=='code'&&body.value)scroll[tab.value]=body.value.scrollTop
  tab.value=value
  nextTick(()=>{if(body.value)body.value.scrollTop=scroll[value]||0})
 }
 function toggleSide(){
  if(innerWidth<=1120)showSide.value=!showSide.value
  else sideHidden.value=!sideHidden.value
  nextTick(refreshDirectory)
 }
 function setWidth(x:number){width.value=Math.min(65,Math.max(33,x))}
 function start(e:PointerEvent){
  if(e.button!==0)return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  e.preventDefault()
 }
 function drag(e:PointerEvent){
  if(!(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId))return
  const box=panels.value!.getBoundingClientRect()
  if(box.width)setWidth(100*(e.clientX-box.left)/box.width)
 }
 function resize(){
  if(innerWidth>1120)showSide.value=false
  if(innerWidth>760&&tab.value==='code')select('desc')
  if(innerWidth<=760&&expanded.value){expanded.value=false;select('code')}
 }
 function key(e:KeyboardEvent){
  if(document.querySelector('dialog[open]')||e.isComposing)return
  if(e.key==='Escape'){
   if(expanded.value)expanded.value=false
   else showSide.value=false
  }
  if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)&&!(e.target as Element)?.closest?.('input,textarea,[contenteditable]')){
   e.preventDefault()
   const step=e.key==='ArrowLeft'?-1:1
   document.querySelector<HTMLButtonElement>('.aPaging [data-v="'+step+'"]')?.click()
  }
 }
 onMounted(()=>{window.addEventListener('resize',resize);window.addEventListener('keydown',key)})
 onUnmounted(()=>{window.removeEventListener('resize',resize);window.removeEventListener('keydown',key)})
 return {tab,body,panels,select,width,setWidth,start,drag,showSide,sideHidden,toggleSide,expanded}
}
