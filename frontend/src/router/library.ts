import {accountLine,accountForm} from '../features/account.js'
import {editPart,available} from '../services/parts'
import {refreshRevision} from '../services/editor.js'
import {observeLibrary} from '../services/publish'
import {go} from './actions.js'
import {feature} from './feature'
import {nav} from './navigation'
import {modal,toast} from '../utils/dom.js'

function refresh(key:string){
 if(modal.open)return
 const group=editPart(key)
 if(!available.has(group))return
 if((nav.page==='doc'&&group==='bank-'+nav.idx)||
    (nav.page==='chapter'&&group==='course-'+nav.ccIndex)||
    (nav.page==='algoTask'&&group==='algo-'+feature.algo?.algoCurrent)){
  refreshRevision(key)
 }
}

export function installLibraryView(){
 observeLibrary({
  updated(keys){for(const key of keys)refresh(key)},
  indexed({owner,connected,layouts,titles}){
   document.documentElement.classList.toggle('canEdit',owner)
   if(nav.page==='doc'&&layouts.some(([i])=>i===nav.idx))refreshRevision('d'+nav.idx)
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
    if(['bank','course','algo','star','journal','clock','stats'].includes(nav.page)){
     const y=scrollY;go(nav.page);scrollTo(0,y)
    }
   }
  }
 })
}
