<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch,nextTick} from 'vue'
import {commit,newId,workspace} from '../stores/workspace'
import {calendarDate,dayKey,refreshDay,today} from '../stores/day'
import {planTitle,questionFor} from '../stores/activities'
import {algoLog} from '../stores/algorithm'
import {courseLog} from '../stores/course'
import type {Workspace,StudyTask} from '../types/content'
import Icon from './Icon.vue'
import StudyCalendar from './StudyCalendar.vue'

const selected=ref(calendarDate.value)
const dateKey=computed(()=>dayKey(selected.value))
const isToday=computed(()=>dateKey.value===today.value)
const label=computed(()=>isToday.value?'今日计划':selected.value.getDate()+' 日计划')
const expanded=ref(false)
const dates=ref<HTMLElement>()
const toggle=ref<HTMLButtonElement>()
const studied=computed(()=>new Set(workspace.value.log.map(x=>dayKey(new Date(x.time)))))
const planned=computed(()=>new Set(workspace.value.plans.map(x=>x.day)))
const week=computed(()=>{
 const monday=new Date(selected.value)
 monday.setDate(monday.getDate()-(monday.getDay()+6)%7)
 return Array.from('一二三四五六日',(weekday,i)=>{
  const date=new Date(monday)
  date.setDate(date.getDate()+i)
  const key=dayKey(date),learned=studied.value.has(key),plan=planned.value.has(key)
  return {date,weekday,key,marked:learned||plan,tip:key+' 周'+weekday+(learned?' 有学习记录':'')+(plan?' 有计划':'')}
 })
})
watch(today,(_,previous)=>{
 if(dateKey.value===previous)selected.value=calendarDate.value
},{flush:'sync'})
function hide(){
 expanded.value=false
 toggle.value?.focus({preventScroll:true})
}
function pick(date:Date){
 selected.value=date
 if(expanded.value)hide()
}
function outside(e:Event){
 if(!dates.value?.contains(e.target as Node))expanded.value=false
}
function show(){
 expanded.value=!expanded.value
 if(expanded.value)nextTick(()=>dates.value?.querySelector<HTMLButtonElement>('.picked')?.focus({preventScroll:true}))
}
onMounted(()=>{
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
})
onBeforeUnmount(()=>{
 clearTimeout(undoTimer)
 document.removeEventListener('pointerdown',outside)
 document.removeEventListener('focusin',outside)
})
const list=computed(()=>workspace.value.plans.filter(x=>x.day===dateKey.value))
const completed=computed(()=>list.value.filter(x=>x.done).length)
const title=ref('')
const input=ref<HTMLInputElement>()
function add(){
 refreshDay()
 const name=title.value.trim(),day=dateKey.value
 if(name&&commit((draft:Workspace)=>draft.plans.push({title:name,id:newId(),day,done:false}))){
  title.value=''
  input.value?.focus()
 }
}
function linked(task:StudyTask){
 const id=task.read
 return id&&(algoLog(id)||courseLog(id)||questionFor(id))
}
const removed=ref<{task:StudyTask;index:number}>()
let undoTimer=0
function undo(){
 const prev=removed.value
 if(!prev)return
 if(commit((draft:Workspace)=>{
  if(!draft.plans.some(p=>p.id===prev.task.id))draft.plans.splice(prev.index,0,{...prev.task})
 }))removed.value=undefined
}
function update(id:string,remove=false){
 refreshDay()
 const day=dateKey.value
 const index=workspace.value.plans.findIndex(x=>x.id===id&&x.day===day)
 if(index<0)return
 const task={...workspace.value.plans[index]}
 const saved=commit((draft:Workspace)=>{
  if(remove)draft.plans.splice(index,1)
  else draft.plans[index].done=!task.done
 })
 if(saved&&remove){
  removed.value={task,index}
  clearTimeout(undoTimer)
  undoTimer=window.setTimeout(()=>{removed.value=undefined},5500)
 }
}
</script>
<template>
 <section class="panel" id="plan">
  <div ref="dates" @keydown.esc="hide">
   <div class="miniHead">
    <h2>{{label}}</h2><span v-if="list.length" class="planCount" aria-live="polite">{{completed}} / {{list.length}}</span>
    <button ref="toggle" type="button" class="planDate quiet" aria-label="查看学习日历" data-act="calendar"
     :aria-expanded="expanded" aria-controls="calendar" @click.stop="show"><Icon name="cal" size="sm"/>{{selected.getMonth()+1}} 月 {{selected.getDate()}} 日<Icon name="down" size="sm"/></button>
   </div>
   <div class="miniWeek" role="group" aria-label="按日期查看计划">
    <button v-for="day in week" :key="day.key" :title="day.tip" :aria-label="day.tip" :aria-pressed="day.key===dateKey"
      :class="{todayDate:day.key===today,picked:day.key===dateKey,marked:day.marked,future:day.key>today}" @click="pick(day.date)">
      <small>{{day.weekday}}</small>{{day.date.getDate()}}
    </button>
   </div>
   <StudyCalendar v-if="expanded" :selected="selected" :studied="studied" :planned="planned" @pick="pick" @close="hide"/>
  </div>
  <div v-if="!list.length" class="planHint">{{isToday?'今天':'这一天'}}还没有计划</div>
  <div class="tasks">
   <div class="task row" v-for="task in list" :key="task.id">
    <button :class="[{done:task.done},linked(task)?'taskTick':'grow']" data-act="done" :data-v="task.id" :aria-pressed="task.done"
     :aria-label="(task.done?'取消完成':'标记完成')+' · '+planTitle(task)" @click.stop="update(task.id)">
     <span class="tick"><Icon v-if="task.done" name="check" size="sm"/></span><span v-if="!linked(task)">{{planTitle(task)}}</span>
    </button>
    <button v-if="linked(task)" data-act="visit" :data-v="task.read" class="grow taskOpen" :class="{done:task.done}" :aria-label="'打开'+planTitle(task)">
     <span>{{planTitle(task)}}</span><Icon name="right" size="sm"/>
    </button>
    <button class="icon" data-act="dropTask" :data-v="task.id" aria-label="移除计划" @click.stop="update(task.id,true)"><Icon name="close"/></button>
   </div>
  </div>
  <div v-if="removed" class="planUndo" role="status">已移除计划<button class="quiet blue" @click="undo">撤销</button></div>
  <div v-if="!isToday||studied.has(dateKey)" class="dayLinks">
   <button v-if="studied.has(dateKey)" data-act="day" :data-v="dateKey">{{isToday?'今日':'当日'}}足迹<Icon name="right" size="sm"/></button>
   <button v-if="!isToday" @click="pick(calendarDate)">回到今天</button>
  </div>
  <form id="taskform" class="row" @submit.prevent="add">
   <Icon name="plus" size="sm"/>
   <input id="tasktitle" v-model="title" ref="input" autocomplete="off" :placeholder="isToday?'添加今日计划':'添加所选日期的计划'" :aria-label="label" maxlength="100" required/>
   <button type="submit" class="blue">添加</button>
  </form>
 </section>
</template>
