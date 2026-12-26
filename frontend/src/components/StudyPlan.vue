<script setup lang="ts">
import {computed,ref} from 'vue'
import {commit,newId,workspace} from '../stores/workspace'
import {calendarDate,refreshDay,today} from '../stores/day'
import {planTitle,questionFor} from '../stores/activities'
import {algoLog} from '../stores/algorithm'
import {courseLog} from '../stores/course'
import type {Workspace} from '../types/content'
import Icon from './Icon.vue'
const list=computed(()=>workspace.value.plans.filter(x=>x.day===today.value))
const completed=computed(()=>list.value.filter(x=>x.done).length)
const title=ref('')
const input=ref<HTMLInputElement>()
function add(){
 const name=title.value.trim(),day=refreshDay()
 if(name&&commit((draft:Workspace)=>draft.plans.push({title:name,id:newId(),day,done:false}))){
  title.value=''
  input.value?.focus()
 }
}
function update(id:string,remove=false){
 const day=refreshDay()
 if(!list.value.some(x=>x.id===id))return
 commit((draft:Workspace)=>{
  const task=draft.plans.find(x=>x.id===id&&x.day===day)
  if(!task)return
  if(remove)draft.plans=draft.plans.filter(x=>x.id!==id)
  else task.done=!task.done
 })
}
</script>
<template>
 <section class="panel" id="plan">
  <div class="spread"><h2>今日计划</h2><button type="button" class="planDate quiet" aria-label="查看学习日历" data-act="calendar"><Icon name="cal" size="sm"/>{{calendarDate.getMonth()+1}} 月 {{calendarDate.getDate()}} 日 · 周{{'日一二三四五六'[calendarDate.getDay()]}}</button></div>
  <div v-if="list.length" class="planTrack row"><small aria-live="polite"><b>{{completed}}</b> / {{list.length}} 已完成</small><div class="track"><i :style="{width:(100*completed/list.length)+'%'}"/></div></div>
  <div v-else class="planHint">今天还没有计划。可以直接写在下面，也可以从题目旁的「＋」加入。</div>
  <div class="tasks">
   <div class="task row" v-for="task in list" :key="task.id">
    <button class="grow" :class="{done:task.done}" data-act="done" :data-v="task.id" :aria-pressed="task.done" @click.stop="update(task.id)">
     <span class="tick"><Icon v-if="task.done" name="check" size="sm"/></span><span>{{planTitle(task)}}</span>
    </button>
    <button v-if="algoLog(task.read)||courseLog(task.read)||questionFor(task.read)" data-act="visit" :data-v="task.read" class="quiet blue">{{algoLog(task.read)?'刷题':questionFor(task.read)?'看题':'阅读'}}</button>
    <button class="icon" data-act="dropTask" :data-v="task.id" aria-label="移除计划" @click.stop="update(task.id,true)"><Icon name="close"/></button>
   </div>
  </div>
  <form id="taskform" class="row" @submit.prevent="add">
   <Icon name="plus" size="sm"/>
   <input id="tasktitle" v-model="title" ref="input" autocomplete="off" placeholder="添加今日计划" aria-label="今日计划" maxlength="100" required/>
   <button type="submit" class="blue">添加</button>
  </form>
 </section>
</template>
