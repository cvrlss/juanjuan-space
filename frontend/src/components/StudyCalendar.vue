<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {dayKey,workspace} from '../stores/workspace'
import {today,calendarDate} from '../stores/day'
import Icon from './Icon.vue'
const month=ref(new Date())
watch(today,(_,previous)=>{
 if(dayKey(month.value).slice(0,7)===previous.slice(0,7))month.value=new Date(calendarDate.value)
})
const studied=computed(()=>new Set(workspace.value.log.map(x=>dayKey(new Date(x.time)))))
const total=computed(()=>Array.from(studied.value).filter(d=>d.slice(0,7)===dayKey(month.value).slice(0,7)).length)
const streak=computed(()=>{
 const date=new Date(calendarDate.value)
 let n=0
 if(!studied.value.has(dayKey(date)))date.setDate(date.getDate()-1)
 while(studied.value.has(dayKey(date))){n++;date.setDate(date.getDate()-1)}
 return n
})
const days=computed(()=>{
 const year=month.value.getFullYear(),m=month.value.getMonth()
 const offset=(new Date(year,m,1).getDay()+6)%7
 const length=new Date(year,m+1,0).getDate()
 const plans=new Set(workspace.value.plans.map(task=>task.day))
 return Array.from({length:Math.ceil((offset+length)/7)*7},(_,i)=>{
  const date=new Date(year,m,i+1-offset)
  const key=dayKey(date),learned=studied.value.has(key)
  return {key,number:date.getDate(),classes:{outside:date.getMonth()!==m,today:key===today.value,learned,planned:!learned&&plans.has(key)}}
 })
})
function move(delta:number){
 month.value=delta?new Date(month.value.getFullYear(),month.value.getMonth()+delta,1):new Date()
}
</script>
<template>
 <section class="panel calendar" id="calendar">
  <div class="spread">
   <h2>学习日历</h2><button data-act="month" data-v="0" class="todaybtn" title="回到本月" @click.stop="move(0)">今天</button>
  </div>
  <div class="spread month">
   <button class="icon" data-act="month" data-v="-1" aria-label="上个月" @click.stop="move(-1)"><Icon name="left"/></button>
   <b>{{month.getFullYear()}} 年 {{month.getMonth()+1}} 月</b>
   <button class="icon" data-act="month" data-v="1" aria-label="下个月" @click.stop="move(1)"><Icon name="right"/></button>
  </div>
  <div class="calgrid">
   <small v-for="day in '一二三四五六日'" :key="day">{{day}}</small>
   <button v-for="date in days" :key="date.key" data-act="day" :data-v="date.key" :class="date.classes"
    :title="date.key+(date.classes.learned?' 有学习记录':'')" :aria-label="date.key+(date.classes.learned?' 有学习记录':'')"><span>{{date.number}}</span></button>
  </div>
  <div class="totals">
   <div><Icon name="book" size="sm"/><span>本月学习</span><b>{{total}}</b> 天</div>
   <span class="divider"/>
   <div><Icon name="bolt" size="sm"/><span>连续学习</span><b>{{streak}}</b> 天</div>
  </div>
 </section>
</template>
