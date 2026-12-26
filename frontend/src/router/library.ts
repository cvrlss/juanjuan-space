import {accountLine,accountForm} from '../features/account.js'
import {editPart,available} from '../services/parts'
import {refreshRevision} from '../services/editor.js'
import {observeLibrary,refreshLibrary,resumeLibrary} from '../services/publish'
import {go} from './actions.js'
import {feature} from './feature'
import {nav} from './navigation'
import {modal,toast} from '../utils/dom.js'

function current(){
 if(nav.page==='doc')return 'bank-'+nav.idx
 if(nav.page==='chapter')return 'course-'+nav.ccIndex
 if(nav.page==='algoTask')return 'algo-'+feature.algo?.algoCurrent
}
function refresh(keys:string[]){
 const part=current()
 if(!part||!available.has(part))return
 const key=keys.find(k=>editPart(k)===part)
 if(key)refreshRevision(key)
}
export function installLibraryView(){
 let timer=0
 function wake(){
  if(document.hidden)return
  clearTimeout(timer)
  timer=window.setTimeout(()=>{void refreshLibrary(true)},130)
 }
 window.addEventListener('focus',wake)
 window.addEventListener('online',wake)
 window.addEventListener('pageshow',e=>{if(e.persisted)wake()})
 document.addEventListener('visibilitychange',wake)
 modal.addEventListener('close',resumeLibrary)
 observeLibrary({
  current:()=>{const part=current();return part&&available.has(part)?part:undefined},
  editing:()=>modal.open&&!!modal.querySelector('form,[data-bank]'),
  updated:refresh,
  indexed({owner,connected,layouts,titles,revised}){
   document.documentElement.classList.toggle('canEdit',owner)
   if(nav.page==='doc'&&layouts.some(([i])=>i===nav.idx))refreshRevision('d'+nav.idx)
   else refresh(titles)
   if(modal.open&&(revised||layouts.length)){
    const query=document.querySelector<HTMLInputElement>('#modal .find:not(.ccFind)')
    if(query?.value)query.dispatchEvent(new Event('input'))
   }
   if(connected){
    // Start only after the existing public index confirms the session.
    // The public reader never waits for the private request.
    void import('../services/learning.js').then(({connect})=>connect()).catch(()=>toast('个人同步未能启动，请刷新重试'))
   }
   if(!owner&&location.hash.startsWith('#join-')&&!modal.open){
    void import('../services/initialMerge.js').then(async ({invited})=>{
     if(await invited()&&!modal.open){
      accountForm()
     }
    })
   }
   const line=document.getElementById('accountLine')
   if(line)line.outerHTML=accountLine()
   if(!modal.open&&(titles.length||layouts.length)&&!document.activeElement?.matches('input,textarea,select')){
    if(['course','algo','star','journal','clock','stats'].includes(nav.page)){
     const y=scrollY;go(nav.page);scrollTo(0,y)
    }
   }
  }
 })
}
