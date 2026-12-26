import {ref,nextTick} from 'vue'
import type {Question} from '../types/content'
import {s, save, gradeOf, starred, setMark} from '../stores/study.js'
import {toast} from '../utils/dom.js'
import {docs} from '../stores/content'
import {waitForPart} from '../services/loader'
import {nav} from '../router/navigation'
import {outlineTop,refreshOutline} from './outline'

export function useQuestion(current:()=>Question,initial:boolean){
 const opened=ref(initial)
 const key=current().id
 function favorite(){
  const q=current()
  setMark(q,'stars',!starred(q))
  save()
  toast(starred(q)?'已加入我的收藏':'已取消收藏')
 }
 function show(){
  const q=current()
  if(waitForPart('bank-'+q.i,docs[q.i].name,show))return
  opened.value=true
  if(nav.page==='quiz'){nav.revealed.add(key);nav.viewed.add(key)}
  s.seen[key]=true
  save()
  nextTick(refreshOutline)
 }
 function hide(){
  opened.value=false
  nav.revealed.delete(key)
  nextTick(()=>{
   const el=document.getElementById('q'+key)
   if(el&&el.getBoundingClientRect().top<outlineTop())el.scrollIntoView()
   refreshOutline()
  })
 }
 function grade(n:number){
  const q=current()
  setMark(q,'grades',gradeOf(q)===n?0:n)
  s.seen[key]=true
  save()
  toast(!gradeOf(q)?'已取消标记':n===3?'已标记为掌握':'已加入待复习')
 }
 return {opened,favorite,show,hide,grade}
}
