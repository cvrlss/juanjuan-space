import {h,render} from 'vue'
import History from './History.vue'
export function showHistory(entry:string){
 const dialog=document.createElement('dialog')
 dialog.className='historyDialog'
 dialog.setAttribute('aria-label','编辑历史')
 document.body.appendChild(dialog)
 render(h(History,{entry,onClose:()=>dialog.close()}),dialog)
 dialog.addEventListener('close',()=>{render(null,dialog);dialog.remove()},{once:true})
 dialog.showModal()
}