<script setup lang="ts">
import {computed,ref} from 'vue'
import {commit,dayKey,newId,workspace} from '../stores/workspace'
import {planTitle} from '../features/space'
import {algoLog} from '../stores/algorithm'
import {courseLog} from '../stores/course'
import type {Workspace} from '../types/content'
import Icon from './Icon.vue'
const today=computed(()=>workspace.value.plans.filter(x=>x.day===dayKey()))
const title=ref('')
const input=ref<HTMLInputElement>()
function add(){
 const name=title.value.trim()
 if(name&&commit((draft:Workspace)=>draft.plans.push({title:name,id:newId(),day:dayKey(),done:false}))){
  title.value=''
  input.value?.focus()
 }
}
function update(id:string,remove=false){
 commit((draft:Workspace)=>{
  if(remove)draft.plans=draft.plans.filter(x=>x.id!==id)
  else{
   const task=draft.plans.find(x=>x.id===id)
   if(task)task.done=!task.done
  }
 })
}
</script>
<template>
 <section class="panel" id="plan">
  <div class="spread"><h2>今日计划</h2><small>已完成 {{today.filter(t=>t.done).length}} / {{today.length}}</small></div>
  <div class="tasks">
   <div class="task row" v-for="task in today" :key="task.id">
    <button class="grow" :class="{done:task.done}" data-act="done" :data-v="task.id" @click.stop="update(task.id)">
     <span class="tick"><Icon v-if="task.done" name="check" size="sm"/></span><span>{{planTitle(task)}}</span>
    </button>
    <button v-if="algoLog(task.read)||courseLog(task.read)" data-act="visit" :data-v="task.read" class="quiet blue">{{algoLog(task.read)?'刷题':'阅读'}}</button>
    <button class="icon" data-act="dropTask" :data-v="task.id" aria-label="移除计划" @click.stop="update(task.id,true)"><Icon name="close"/></button>
   </div>
  </div>
  <form id="taskform" class="row" @submit.prevent="add">
   <Icon name="plus" size="sm"/>
   <input id="tasktitle" v-model="title" ref="input" autocomplete="off" placeholder="添加今天想完成的学习计划" aria-label="今日计划" maxlength="100" required/>
   <button type="submit" class="blue">添加</button>
  </form>
 </section>
</template>
