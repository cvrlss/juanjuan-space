<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {dayKey,today,calendarDate} from '../stores/day'
import Icon from './Icon.vue'
const props=defineProps<{selected:Date;studied:Set<string>;planned:Set<string>}>()
const emit=defineEmits<{pick:[date:Date];close:[]}>()
const month=ref(new Date(props.selected))
watch(today,(_,previous)=>{
 if(dayKey(month.value).slice(0,7)===previous.slice(0,7))month.value=new Date(calendarDate.value)
})
const total=computed(()=>Array.from(props.studied).filter(d=>d.slice(0,7)===dayKey(month.value).slice(0,7)).length)
const streak=computed(()=>{
 const date=new Date(calendarDate.value)
 let n=0
 if(!props.studied.has(dayKey(date)))date.setDate(date.getDate()-1)
 while(props.studied.has(dayKey(date))){n++;date.setDate(date.getDate()-1)}
 return n
})
const days=computed(()=>{
 const year=month.value.getFullYear(),m=month.value.getMonth()
 const offset=(new Date(year,m,1).getDay()+6)%7
 const length=new Date(year,m+1,0).getDate()
 return Array.from({length:Math.ceil((offset+length)/7)*7},(_,i)=>{
  const date=new Date(year,m,i+1-offset)
  const key=dayKey(date),learned=props.studied.has(key)
  return {key,date,classes:{outside:date.getMonth()!==m,todayDate:key===today.value,picked:key===dayKey(props.selected),
    marked:learned||props.planned.has(key),future:key>today.value}}
 })
})
function move(delta:number){
 month.value=new Date(month.value.getFullYear(),month.value.getMonth()+delta,1)
}
</script>
<template>
 <section class="calendar" id="calendar" aria-label="学习日历">
  <div class="month">
   <button data-act="month" data-v="-1" aria-label="上个月" @click.stop="move(-1)"><Icon name="left"/></button>
   <b>{{month.getFullYear()}} 年 {{month.getMonth()+1}} 月</b>
   <button data-act="month" data-v="1" aria-label="下个月" @click.stop="move(1)"><Icon name="right"/></button>
   <button aria-label="关闭日历" @click="emit('close')"><Icon name="close" size="sm"/></button>
  </div>
  <div class="smallGrid">
   <small v-for="day in '一二三四五六日'" :key="day">{{day}}</small>
   <button v-for="day in days" :key="day.key" :class="day.classes" :data-date="day.key"
    :aria-pressed="day.classes.picked" :aria-label="day.key+(studied.has(day.key)?' 有学习记录':'')+(planned.has(day.key)?' 有计划':'')"
    @click="emit('pick',day.date)">{{day.date.getDate()}}</button>
  </div>
  <div class="calStats">
   <span>本月 <b>{{total}}</b> 天　连续 <b>{{streak}}</b> 天</span>
   <button data-act="month" data-v="0" @click.stop="emit('pick',calendarDate)">今天</button>
  </div>
 </section>
</template>
