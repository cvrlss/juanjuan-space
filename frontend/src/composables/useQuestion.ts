import {ref,nextTick} from 'vue'
import type {Question} from '../types/content'
import {s, save} from '../stores/study.js'
import {toast} from '../utils/dom.js'
import {docs} from '../stores/content'
import {waitForPart} from '../services/loader'
import {nav} from '../router/navigation'
import {outlineTop,refreshOutline} from './outline'

export function useQuestion(q:Question,initial:boolean){
 const opened=ref(initial)
 const key=q.id
 function favorite(){
  if(s.stars[key])delete s.stars[key]
  else s.stars[key]=true
  save()
  toast(s.stars[key]?'已加入我的收藏':'已取消收藏')
 }
 function show(){
  if(waitForPart('bank-'+q.i,docs[q.i].name,show))return
  opened.value=true
  if(nav.page==='quiz')nav.revealed.add(key)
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
  if(s.grades[key]===n)delete s.grades[key]
  else s.grades[key]=n
  s.seen[key]=true
  save()
  toast(!s.grades[key]?'已取消标记':n===3?'已标记为掌握':'已加入待复习')
 }
 return {opened,favorite,show,hide,grade}
}
